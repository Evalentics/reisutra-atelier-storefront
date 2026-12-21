#!/usr/bin/env node
// Adds a Size option to products in a Shopify product CSV export.
//
// Each existing variant (for example Color: Black) becomes one variant per size
// (Black / S, Black / M, ...). Prices, compare-at prices, weights, and variant images are
// copied from the original variant. Image rows and product fields are kept as exported.
//
// Only products whose first option is not already Size/Age, that have no second option,
// and that are not kids products are changed. The output contains only changed products,
// so importing it leaves every other product alone.
//
// Usage:
//   node tools/add-size-variants.js <export.csv> <output.csv> [options]
// Options:
//   --sizes S,M,L,XL,XXL       Sizes to add (default S,M,L,XL,XXL)
//   --inventory untracked      untracked (default): sizes are always available, good for made-to-order
//              copy            keep the original tracking and quantity on every size
//              <number>        track inventory and set this quantity on every size
//   --only handle1,handle2     Change only these products
//   --exclude handle1,handle2  Skip these products
//   --status active            Change only products with these statuses (comma-separated)
//   --out-of-stock XXL         Sizes to mark sold out: inventory tracked, quantity 0, stop selling
//   --sku-codes file.json      Generate SKUs as PREFIX-TYPE-DESIGN-COLOUR-SIZE from a code file
//                              (see docs/sku-codes.json). Every changed product and colour must
//                              have a code; the tool stops if one is missing or a SKU repeats.
//
// Import: Shopify admin > Products > Import > choose the output file and tick
// "Overwrite products with matching handles". Test with --only <one handle> first.
'use strict';

const fs = require('fs');

// ---------- CSV (RFC 4180) ----------
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}
const toCsv = (rows) =>
  rows.map((r) => r.map((v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';

// ---------- Arguments ----------
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const [input, output] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (!input || !output) {
  console.error('Usage: node tools/add-size-variants.js <export.csv> <output.csv> [--sizes S,M,L,XL,XXL] [--inventory untracked|copy|<n>] [--only h1,h2] [--exclude h1,h2]');
  process.exit(1);
}
const sizes = flag('sizes', 'S,M,L,XL,XXL').split(',').map((s) => s.trim()).filter(Boolean);
const inventory = flag('inventory', 'untracked');
const only = new Set((flag('only', '') || '').split(',').filter(Boolean));
const exclude = new Set((flag('exclude', '') || '').split(',').filter(Boolean));
const statuses = new Set((flag('status', '') || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
const outOfStock = new Set((flag('out-of-stock', '') || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean));
const skuCodesFile = flag('sku-codes', '');
const skuCodes = skuCodesFile ? JSON.parse(fs.readFileSync(skuCodesFile, 'utf8')) : null;
for (const s of outOfStock) if (!sizes.map((x) => x.toUpperCase()).includes(s)) throw new Error(`--out-of-stock size "${s}" is not in --sizes`);

// SKU from the code file: PREFIX-TYPE-DESIGN-COLOUR-SIZE, e.g. RS-OVT-NARUTO-BLK-M.
function buildSku(handle, colour, size) {
  const product = skuCodes.products[handle];
  if (!product) throw new Error(`No SKU code for product "${handle}" in ${skuCodesFile}`);
  const colourCode = skuCodes.colours[String(colour).toLowerCase()];
  if (!colourCode) throw new Error(`No SKU code for colour "${colour}" (product ${handle}) in ${skuCodesFile}`);
  const sizeCode = (skuCodes.sizes && skuCodes.sizes[size]) || size.toUpperCase();
  return [skuCodes.prefix, product.type, product.design, colourCode, sizeCode].join('-');
}
const usedSkus = new Map();

// ---------- Transform ----------
const rows = parseCsv(fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
const header = rows[0];
const col = (name) => header.indexOf(name);
const need = ['Handle', 'Option1 Name', 'Option1 Value', 'Option2 Name', 'Option2 Value', 'Variant Price'];
for (const n of need) if (col(n) === -1) throw new Error(`Column "${n}" not found. Is this a Shopify product export?`);

const C = Object.fromEntries(header.map((h, i) => [h, i]));
// Columns that belong to a variant; everything else is product or image data.
const isVariantColumn = (h) =>
  /^Variant /.test(h) || /^Option\d Value$/.test(h) || /^Option\d Linked To$/.test(h) || h === 'Cost per item' ||
  /^(Price|Compare-at price|Unit price)/i.test(h) || /^Included \/ /.test(h) || /^(Price|Compare At Price) \/ /.test(h);

const byHandle = new Map();
for (const r of rows.slice(1)) {
  const h = r[C.Handle];
  if (!byHandle.has(h)) byHandle.set(h, []);
  byHandle.get(h).push(r);
}

const out = [header];
const summary = { changed: [], skipped: [] };
for (const [handle, productRows] of byHandle) {
  const first = productRows[0];
  const opt1 = first[C['Option1 Name']];
  const opt2 = first[C['Option2 Name']];
  const type = C.Type !== undefined ? first[C.Type] : '';
  const title = C.Title !== undefined ? first[C.Title] : handle;
  const reason =
    (only.size && !only.has(handle) && 'not in --only') ||
    (exclude.has(handle) && 'excluded') ||
    (statuses.size && C.Status !== undefined && !statuses.has(String(first[C.Status]).toLowerCase()) && `status is ${first[C.Status] || 'blank'}`) ||
    (/size|age/i.test(opt1) && 'already has a size option') ||
    (opt2 && `already has a second option (${opt2})`) ||
    ((/kid/i.test(type) || /kid/i.test(title)) && 'kids product (needs age sizes, add by hand)') ||
    (opt1 === 'Title' && 'no options (single variant); add Color/Size by hand') ||
    '';
  if (reason) { summary.skipped.push(`${handle}: ${reason}`); continue; }

  let variantCount = 0;
  productRows.forEach((r, index) => {
    const isVariant = r[C['Option1 Value']] !== '' || r[C['Variant Price']] !== '';
    if (!isVariant) { out.push(r); return; }
    sizes.forEach((size, s) => {
      const copy = s === 0 ? [...r] : header.map((h, i) => (h === 'Handle' || isVariantColumn(h) ? r[i] : ''));
      if (index === 0 && s === 0) copy[C['Option2 Name']] = 'Size';
      copy[C['Option2 Value']] = size;
      if (C['Variant SKU'] !== undefined) {
        if (skuCodes) {
          const sku = buildSku(handle, r[C['Option1 Value']], size);
          if (usedSkus.has(sku)) throw new Error(`SKU ${sku} would be used twice (${usedSkus.get(sku)} and ${handle})`);
          usedSkus.set(sku, handle);
          copy[C['Variant SKU']] = sku;
        } else if (r[C['Variant SKU']]) {
          copy[C['Variant SKU']] = `${r[C['Variant SKU']]}-${size}`;
        }
      }
      // Barcodes must be unique per variant, so new sizes start without one.
      for (const barcodeColumn of ['Variant Barcode', 'Variant Barcodes']) if (C[barcodeColumn] !== undefined) copy[C[barcodeColumn]] = '';
      const setInventory = (tracker, qty, policy) => {
        if (C['Variant Inventory Tracker'] !== undefined) copy[C['Variant Inventory Tracker']] = tracker;
        if (C['Variant Inventory Qty'] !== undefined) copy[C['Variant Inventory Qty']] = qty;
        if (policy && C['Variant Inventory Policy'] !== undefined) copy[C['Variant Inventory Policy']] = policy;
      };
      if (outOfStock.has(size.toUpperCase())) {
        // Sold out: tracked with zero stock, and checkout stops when stock runs out.
        setInventory('shopify', '0', 'deny');
      } else if (inventory === 'untracked') {
        setInventory('', '');
      } else if (inventory !== 'copy' && /^\d+$/.test(inventory)) {
        setInventory('shopify', inventory);
      }
      out.push(copy);
      variantCount++;
    });
  });
  if (variantCount > 100) throw new Error(`${handle} would have ${variantCount} variants; Shopify's limit may be lower on your plan.`);
  summary.changed.push(`${handle}: ${variantCount} variants`);
}

fs.writeFileSync(output, toCsv(out));
console.log(`Wrote ${output}`);
console.log(`Changed ${summary.changed.length} products:\n  ${summary.changed.join('\n  ') || '-'}`);
console.log(`Skipped ${summary.skipped.length}:\n  ${summary.skipped.join('\n  ') || '-'}`);
