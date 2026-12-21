// Tests tools/add-size-variants.js on a synthetic Shopify export.
// Usage: node tools/test-add-size-variants.js
const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');

const header = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Type', 'Tags', 'Published', 'Option1 Name', 'Option1 Value', 'Option1 Linked To', 'Option2 Name', 'Option2 Value', 'Option2 Linked To', 'Option3 Name', 'Option3 Value', 'Variant SKU', 'Variant Grams', 'Variant Inventory Tracker', 'Variant Inventory Qty', 'Variant Inventory Policy', 'Variant Price', 'Variant Compare At Price', 'Variant Barcode', 'Image Src', 'Image Position', 'Image Alt Text', 'Variant Image', 'Cost per item', 'Status'];
const blank = () => header.map(() => '');
const row = (o) => { const r = blank(); for (const [k, v] of Object.entries(o)) r[header.indexOf(k)] = v; return r; };
const q = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const rows = [
  header,
  row({ Handle: 'naruto', Title: 'Naruto Tee', 'Body (HTML)': '<p>Soft, "heavy" cotton.\nLine two, with comma</p>', Vendor: 'Reisutra', Type: 'T-Shirt', Tags: 'Anime, Otaku', Published: 'true', 'Option1 Name': 'Color', 'Option1 Value': 'Black', 'Variant SKU': 'NAR-BLK', 'Variant Grams': '250', 'Variant Inventory Tracker': 'shopify', 'Variant Inventory Qty': '10', 'Variant Inventory Policy': 'deny', 'Variant Price': '999', 'Variant Barcode': '123', 'Image Src': 'https://cdn/x1.jpg', 'Image Position': '1', 'Variant Image': 'https://cdn/x1.jpg', Status: 'active' }),
  row({ Handle: 'naruto', 'Option1 Value': 'Rust', 'Variant SKU': 'NAR-RST', 'Variant Grams': '250', 'Variant Inventory Tracker': 'shopify', 'Variant Inventory Qty': '5', 'Variant Inventory Policy': 'deny', 'Variant Price': '999', 'Image Src': 'https://cdn/x2.jpg', 'Image Position': '2', 'Variant Image': 'https://cdn/x2.jpg' }),
  row({ Handle: 'naruto', 'Image Src': 'https://cdn/x3.jpg', 'Image Position': '3' }),
  row({ Handle: 'kids', Title: "Kids' Tee", Type: "Kid's Clothing", 'Option1 Name': 'Design', 'Option1 Value': 'Dog', 'Option2 Name': 'Size', 'Option2 Value': '2-3 years', 'Variant Price': '599' }),
];
const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'sizes-'));
const inFile = path.join(dir, 'in.csv');
const outFile = path.join(dir, 'out.csv');
fs.writeFileSync(inFile, '\uFEFF' + rows.map((r) => r.map(q).join(',')).join('\r\n') + '\r\n');

console.log(execFileSync('node', [path.join(__dirname, 'add-size-variants.js'), inFile, outFile], { encoding: 'utf8' }));
const text = fs.readFileSync(outFile, 'utf8');

// Re-parse the output with the tool's own rules by loading it as a module-free check.
const parse = (t) => { const out = []; let r = [], f = '', qd = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (qd) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else qd = false; } else f += c; } else if (c === '"') qd = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); out.push(r); r = []; f = ''; } else f += c; } return out; };
const out = parse(text);
const H = out[0];
const g = (r, k) => r[H.indexOf(k)];
const body = out.slice(1);
const variants = body.filter((r) => g(r, 'Option1 Value'));
const assert = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) process.exitCode = 1; };
assert(body.every((r) => g(r, 'Handle') === 'naruto'), 'only the changed product is in the output');
assert(variants.length === 10, `10 variants (2 colours x 5 sizes), got ${variants.length}`);
assert(g(body[0], 'Option2 Name') === 'Size' && body.filter((r) => g(r, 'Option2 Name')).length === 1, 'Option2 Name "Size" set once, on the first row');
assert(variants.map((r) => `${g(r, 'Option1 Value')}/${g(r, 'Option2 Value')}`).join(',') === 'Black/S,Black/M,Black/L,Black/XL,Black/XXL,Rust/S,Rust/M,Rust/L,Rust/XL,Rust/XXL', 'colour x size combinations in order');
assert(g(body[0], 'Body (HTML)') === '<p>Soft, "heavy" cotton.\nLine two, with comma</p>', 'HTML body with quotes, commas, and newlines preserved');
assert(body.filter((r) => g(r, 'Title')).length === 1, 'product title only on the first row');
assert(body.filter((r) => g(r, 'Image Src')).length === 3, 'each image appears once (3 images)');
assert(variants.every((r) => g(r, 'Variant Price') === '999'), 'prices copied to every size');
assert(g(variants[6], 'Variant SKU') === 'NAR-RST-M', 'SKU gets a size suffix');
assert(variants.every((r) => g(r, 'Variant Inventory Tracker') === '' && g(r, 'Variant Barcode') === ''), 'default: inventory untracked, barcodes cleared');
assert(g(variants[7], 'Variant Image') === 'https://cdn/x2.jpg', 'variant image copied to each size of that colour');
// Second run: XS-XXL, XXL sold out, generated SKUs.
const codesFile = path.join(dir, 'codes.json');
fs.writeFileSync(codesFile, JSON.stringify({ prefix: 'RS', colours: { black: 'BLK', rust: 'RST' }, sizes: {}, products: { naruto: { type: 'OVT', design: 'NARUTO' } } }));
const outFile2 = path.join(dir, 'out2.csv');
execFileSync('node', [path.join(__dirname, 'add-size-variants.js'), inFile, outFile2, '--sizes', 'XS,S,M,L,XL,XXL', '--out-of-stock', 'XXL', '--sku-codes', codesFile], { encoding: 'utf8' });
const out2 = parse(fs.readFileSync(outFile2, 'utf8'));
const v2 = out2.slice(1).filter((r) => g(r, 'Option1 Value'));
assert(v2.length === 12, `12 variants (2 colours x 6 sizes), got ${v2.length}`);
const xxl = v2.filter((r) => g(r, 'Option2 Value') === 'XXL');
assert(xxl.length === 2 && xxl.every((r) => g(r, 'Variant Inventory Tracker') === 'shopify' && g(r, 'Variant Inventory Qty') === '0' && g(r, 'Variant Inventory Policy') === 'deny'), 'XXL is tracked with quantity 0 and policy deny (sold out)');
assert(v2.filter((r) => g(r, 'Option2 Value') !== 'XXL').every((r) => g(r, 'Variant Inventory Tracker') === ''), 'other sizes stay untracked (always available)');
assert(g(v2[0], 'Variant SKU') === 'RS-OVT-NARUTO-BLK-XS' && g(v2[11], 'Variant SKU') === 'RS-OVT-NARUTO-RST-XXL', 'SKUs follow PREFIX-TYPE-DESIGN-COLOUR-SIZE');
assert(new Set(v2.map((r) => g(r, 'Variant SKU'))).size === 12, 'every SKU is unique');
let missingCodeStops = false;
try {
  fs.writeFileSync(codesFile, JSON.stringify({ prefix: 'RS', colours: { black: 'BLK' }, products: { naruto: { type: 'OVT', design: 'NARUTO' } } }));
  execFileSync('node', [path.join(__dirname, 'add-size-variants.js'), inFile, outFile2, '--sku-codes', codesFile], { encoding: 'utf8', stdio: 'pipe' });
} catch { missingCodeStops = true; }
assert(missingCodeStops, 'stops with an error when a colour has no SKU code (rust)');

fs.rmSync(dir, { recursive: true, force: true });
