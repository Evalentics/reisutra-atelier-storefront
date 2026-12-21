#!/usr/bin/env node
// Builds uniform product content from docs/product-content.json.
//
//   node tools/build-product-content.js review <export.csv> [review.md]
//     Writes a review document: title, SEO title and description (with lengths),
//     tags, description, and image alt text for every product in the content file.
//
//   node tools/build-product-content.js apply <export.csv> <base.csv> <output.csv>
//     Writes an import file. Products in <base.csv> (for example the Size import) keep its
//     variant rows; content products missing from it are copied from <export.csv>. On each
//     content product the Title, Body (HTML), Tags, SEO Title, SEO Description, and every
//     Image Alt Text are replaced. Nothing else changes.
'use strict';

const fs = require('fs');
const path = require('path');

const content = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'product-content.json'), 'utf8'));
const D = content.defaults;

// ---------- CSV ----------
function parseCsv(text) {
  const rows = []; let row = []; let f = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}
const toCsv = (rows) => rows.map((r) => r.map((v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';
const loadCsv = (p) => parseCsv(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));

// ---------- Content builders ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pick = (p, key, fallback) => (Object.prototype.hasOwnProperty.call(p, key) ? p[key] : fallback);

function highlights(p) {
  return [
    [p.embroideryLabel || 'Embroidery', p.embroidery],
    ['Fabric', pick(p, 'fabric', D.fabric)],
    ['Fit', pick(p, 'fit', D.fit[p.type])],
    [p.finishLabel || 'Finish', pick(p, 'finish', D.finish)],
  ].filter(([, v]) => v);
}

function bodyHtml(p) {
  const parts = [`<p>${esc(p.intro)}</p>`];
  if (p.meaning) parts.push(`<h3>The meaning</h3>`, `<p>${esc(p.meaning)}</p>`);
  if (p.madeForYou) parts.push(`<h3>Made for you</h3>`, `<p>${esc(p.madeForYou)}</p>`);
  parts.push('<h3>Highlights</h3>', '<ul>' + highlights(p).map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('') + '</ul>');
  parts.push('<h3>Style it</h3>', `<p>${esc(p.style)}</p>`);
  return parts.join('\n');
}

function seoTitle(p) {
  if (p.seoTitle) return p.seoTitle;
  const candidates = [
    `${p.title} | Reisutra`,
    `${p.title.replace(/ Embroidered Oversized T-Shirt$/, ' Embroidered Tee').replace(/ Oversized T-Shirt$/, ' Tee')} | Reisutra`,
    p.title,
  ];
  return candidates.find((t) => t.length <= 60) || p.title.slice(0, 60);
}

function seoDescription(p) {
  const fabric = pick(p, 'seoFabric', D.seoFabric);
  const lead = p.seoLead.charAt(0).toUpperCase() + p.seoLead.slice(1);
  const full = [fabric ? `${lead} ${fabric}` : `${lead}.`, p.seoHook, D.seoClosing].join(' ');
  return full.length <= 160 ? full : [fabric ? `${lead} ${fabric}` : `${lead}.`, p.seoHook].join(' ');
}

function tags(p) {
  if (p.tags) return p.tags;
  // Wearer tags (Men, Women, Kids) drive the shop-by-wearer collections.
  const wearer = p.wearer || [];
  const garment = { OVT: 'Oversized T-Shirt', HST: 'Half-Sleeve T-Shirt', KDT: 'Kids T-Shirt' }[p.type];
  const technique = p.technique === 'Cross-Stitch' ? ['Embroidered', 'Cross-Stitch'] : [p.technique];
  const fabric = p.kids ? (pick(p, 'fabric', null) ? '180 GSM Cotton' : null) : '240 GSM French Terry Cotton';
  // The category tag and "Fresh Off the Loom" drive the automated collections.
  return [...new Set([p.category, p.freshOffTheLoom ? 'Fresh Off the Loom' : null, garment, ...technique, fabric, p.kids ? 'Kids' : 'Unisex', ...wearer, p.personalised ? 'Personalised' : null].filter(Boolean))];
}

const colourName = (v) => String(v).split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

// Alt text: colour photos name the colour; the first photo uses the title; others are numbered views.
function altTexts(p, rows, H) {
  const g = (r, k) => r[H.indexOf(k)];
  const byImage = new Map();
  for (const r of rows) {
    const img = g(r, 'Variant Image');
    if (img && !byImage.has(img)) byImage.set(img, g(r, 'Option1 Value'));
  }
  const images = rows.filter((r) => g(r, 'Image Src')).sort((a, b) => Number(g(a, 'Image Position')) - Number(g(b, 'Image Position')));
  const optionName = g(rows[0], 'Option1 Name');
  const result = new Map();
  images.forEach((r, i) => {
    const src = g(r, 'Image Src');
    const value = byImage.get(src);
    const written = p.alt && p.alt[g(r, 'Image Position')];
    let alt;
    if (written) alt = written;
    else if (value && /colou?r/i.test(optionName)) alt = `${p.title} in ${colourName(value)}`;
    else if (value) alt = `${p.title}, ${value} design`;
    else if (i === 0) alt = p.title;
    else alt = `${p.title}, view ${i + 1}`;
    result.set(src + '|' + g(r, 'Image Position'), alt);
  });
  return result;
}

// Rows for a product that doesn't exist yet: one variant row plus one row per extra image.
// Shared fields (vendor, shipping, tax) are copied from an existing product in the export.
function newProductRows(p, H, reference) {
  const C = Object.fromEntries(H.map((h, i) => [h, i]));
  const blank = () => H.map(() => '');
  const first = blank();
  const set = (r, k, v) => { if (C[k] !== undefined) r[C[k]] = v; };
  set(first, 'Handle', p.handle);
  for (const k of ['Vendor', 'Variant Fulfillment Service', 'Variant Requires Shipping', 'Variant Weight Unit', 'Gift Card']) set(first, k, reference[C[k]]);
  // Charge tax like the shop's other products (most active variants are taxable).
  set(first, 'Variant Taxable', p.taxable === false ? 'false' : 'true');
  set(first, 'Product Category', p.productCategory || reference[C['Product Category']]);
  set(first, 'Type', p.productType || '');
  set(first, 'Published', 'true');
  set(first, 'Status', 'active');
  set(first, 'Option1 Name', 'Title');
  set(first, 'Option1 Value', 'Default Title');
  set(first, 'Variant SKU', p.sku || '');
  set(first, 'Variant Grams', '0.0');
  set(first, 'Variant Inventory Tracker', '');
  set(first, 'Variant Inventory Policy', 'deny');
  set(first, 'Variant Price', p.price);
  const rows = [first];
  (p.images || []).forEach((src, i) => {
    const r = i === 0 ? first : blank();
    if (i > 0) set(r, 'Handle', p.handle);
    set(r, 'Image Src', src);
    set(r, 'Image Position', String(i + 1));
    if (i > 0) rows.push(r);
  });
  return rows;
}
const referenceRow = (rows, H) => rows.slice(1).find((r) => r[H.indexOf('Vendor')]);

function groupRows(rows, H) {
  const m = new Map();
  for (const r of rows.slice(1)) {
    const h = r[H.indexOf('Handle')];
    if (!m.has(h)) m.set(h, []);
    m.get(h).push(r);
  }
  return m;
}

// ---------- Commands ----------
const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'review') {
  const [exportFile, outFile = path.join(__dirname, '..', 'docs', 'product-content-review.md')] = args;
  const rows = loadCsv(exportFile);
  const H = rows[0];
  const g = (r, k) => r[H.indexOf(k)];
  const byHandle = groupRows(rows, H);
  const out = ['# Product content for review', '', `Generated from \`docs/product-content.json\`. ${content.products.length} products.`, ''];
  const problems = [];
  out.push('## Categories', '', '| Category | Products |', '|---|---|');
  const cats = {};
  for (const p of content.products) (cats[p.category] = cats[p.category] || []).push(p.title);
  for (const [c, list] of Object.entries(cats)) out.push(`| ${c} | ${list.join('<br>')} |`);
  out.push('');
  for (const p of content.products) {
    const pr = p.new ? newProductRows(p, H, referenceRow(rows, H)) : byHandle.get(p.handle);
    if (!pr) { problems.push(`${p.handle}: not in export`); continue; }
    const st = seoTitle(p), sd = seoDescription(p);
    if (sd.length > 160) problems.push(`${p.handle}: SEO description ${sd.length} chars`);
    const words = bodyHtml(p).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    out.push(`---`, '', `## ${p.title}`, '');
    out.push(`- **Was:** ${p.new ? '(new product)' : g(pr[0], 'Title')}`);
    if (p.new) out.push(`- **Price:** ₹${Number(p.price)} (shown as "Starting from") | **SKU:** ${p.sku} | **Theme template:** set to "custom" after import`);
    out.push(`- **URL (unchanged):** /products/${p.handle}`);
    out.push(`- **Category:** ${p.category}`);
    out.push(`- **SEO title** (${st.length} chars): ${st}`);
    out.push(`- **SEO description** (${sd.length} chars): ${sd}`);
    out.push(`- **Tags:** ${tags(p).join(', ')}`);
    out.push(`- **Description:** ${words} words`, '');
    // Same structure as bodyHtml(), written as Markdown for reading.
    const md = [p.intro, ''];
    if (p.meaning) md.push('**The meaning**', p.meaning, '');
    if (p.madeForYou) md.push('**Made for you**', p.madeForYou, '');
    md.push('**Highlights**', ...highlights(p).map(([k, v]) => `- **${k}:** ${v}`), '', '**Style it**', p.style);
    out.push(...md.map((l) => (l ? `> ${l}` : '>')), '');
    const alts = [...altTexts(p, pr, H).values()];
    out.push(`**Image alt text** (${alts.length} images):`, '', ...alts.map((a) => `- ${a}`), '');
  }
  for (const [h, note] of Object.entries(content.unchanged || {})) out.push('---', '', `## Not changed: ${h}`, '', note, '');
  fs.writeFileSync(outFile, out.join('\n') + '\n');
  console.log(`Wrote ${outFile}`);
  console.log(problems.length ? `Problems:\n  ${problems.join('\n  ')}` : 'No problems found.');
} else if (cmd === 'apply') {
  const [exportFile, baseFile, outFile] = args;
  const exp = loadCsv(exportFile);
  const base = loadCsv(baseFile);
  const H = exp[0];
  if (JSON.stringify(H) !== JSON.stringify(base[0])) throw new Error('Export and base files have different columns.');
  const C = Object.fromEntries(H.map((h, i) => [h, i]));
  const expBy = groupRows(exp, H);
  const baseBy = groupRows(base, H);
  const out = [H];
  const done = [];
  for (const p of content.products) {
    if (p.new && expBy.has(p.handle)) throw new Error(`${p.handle} is marked new but already exists in the export`);
    const source = p.new ? newProductRows(p, H, referenceRow(exp, H)) : baseBy.get(p.handle) || expBy.get(p.handle) || [];
    const rows = source.map((r) => [...r]);
    if (!rows.length) throw new Error(`${p.handle} not found`);
    rows[0][C.Title] = p.title;
    rows[0][C['Body (HTML)']] = bodyHtml(p);
    rows[0][C.Tags] = tags(p).join(', ');
    rows[0][C['SEO Title']] = seoTitle(p);
    rows[0][C['SEO Description']] = seoDescription(p);
    const alts = altTexts(p, rows, H);
    for (const r of rows) if (r[C['Image Src']]) r[C['Image Alt Text']] = alts.get(r[C['Image Src']] + '|' + r[C['Image Position']]);
    out.push(...rows);
    done.push(`${p.handle} (${p.new ? 'new product' : baseBy.has(p.handle) ? 'with sizes' : 'from export'})`);
  }
  fs.writeFileSync(outFile, toCsv(out));
  console.log(`Wrote ${outFile}: ${done.length} products\n  ${done.join('\n  ')}`);
} else {
  console.error('Usage: build-product-content.js review <export.csv> [review.md] | apply <export.csv> <base.csv> <output.csv>');
  process.exit(1);
}
