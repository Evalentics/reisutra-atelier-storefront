#!/usr/bin/env node
// Audits the live catalog through the public storefront JSON (read-only) and writes a
// Markdown report of cleanup items for the admin.
//
// Usage: node tools/catalog-audit.js [store-url] [output-file]
// Defaults: https://reisutra.com  docs/catalog-cleanup.md
'use strict';

const fs = require('fs');
const path = require('path');

const store = (process.argv[2] || 'https://reisutra.com').replace(/\/$/, '');
const outFile = process.argv[3] || path.join(__dirname, '..', 'docs', 'catalog-cleanup.md');

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return res.json();
}

async function getAllProducts(urlBase) {
  const all = [];
  for (let page = 1; page < 20; page++) {
    const { products } = await getJson(`${urlBase}/products.json?limit=250&page=${page}`);
    all.push(...products);
    if (products.length < 250) break;
  }
  return all;
}

const rupees = (n) => `\u20b9${Number(n).toLocaleString('en-IN')}`;
// Escape characters that break Markdown table cells.
const cell = (s) => String(s).replace(/\|/g, '\\|');
const stripHtml = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// Nearest price ending in 99 (e.g. 1267 -> 1299, 1432 -> 1399).
function suggestPrice(price) {
  const p = Math.round(Number(price));
  const down = Math.floor(p / 100) * 100 - 1;
  const up = down + 100;
  return p - down <= up - p ? down : up;
}
const looksRounded = (price) => {
  const p = Math.round(Number(price));
  return p % 100 === 99 || p % 100 === 0 || p % 100 === 49;
};

// Title key for duplicate detection: drop version markers and generic garment words.
const titleKey = (title) =>
  title
    .toLowerCase()
    .replace(/\bv\d+\b/g, '')
    .replace(/[|â€“â€”\-:()]/g, ' ')
    .replace(/\b(embroidered|embroidery|oversized|oversize|t-?shirt|tee|premium|half sleeve)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const ageStart = (v) => {
  const m = String(v).match(/(\d+)/);
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
};

(async () => {
  const products = await getAllProducts(store);
  const { collections } = await getJson(`${store}/collections.json?limit=250`);
  const membership = new Map(products.map((p) => [p.handle, []]));
  for (const c of collections) {
    const items = await getAllProducts(`${store}/collections/${c.handle}`);
    for (const p of items) if (membership.has(p.handle)) membership.get(p.handle).push(c.title);
  }

  const lines = [];
  const add = (s = '') => lines.push(s);
  add('# Catalog cleanup report');
  add();
  add(`Generated ${new Date().toISOString().slice(0, 10)} from ${store} (public data, read-only). Re-run with \`node tools/catalog-audit.js\`.`);
  add();
  add(`Products: ${products.length}. Collections: ${collections.length}.`);
  add();

  // 1. Missing Size option
  const isKids = (p) => /kid/i.test(p.product_type) || /kid/i.test(p.title);
  const noSize = products.filter((p) => !p.options.some((o) => /size|age/i.test(o.name)));
  add('## 1. Products without a Size option');
  add();
  add('Customers can\'t choose a size on these. Add S, M, L, XL, XXL (see `tools/add-size-variants.js`).');
  add();
  for (const p of noSize) add(`- ${p.title}${isKids(p) ? ' (kids: use ages instead)' : ''} \u2014 options: ${p.options.map((o) => `${o.name} (${o.values.join(', ')})`).join('; ')}`);
  add();

  // 2. Duplicates
  const groups = new Map();
  for (const p of products) {
    const k = titleKey(p.title);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  const dups = [...groups.values()].filter((g) => g.length > 1);
  add('## 2. Possible duplicate products');
  add();
  if (!dups.length) add('None found.');
  for (const g of dups) {
    add(`- ${g.map((p) => `**${p.title}** (from ${rupees(Math.min(...p.variants.map((v) => v.price)))}, ${p.images.length} images, /products/${p.handle})`).join(' vs ')}`);
    add('  - Keep one, move the best photos to it, and delete or draft the other. Add a URL redirect from the removed handle (Online Store > Navigation > URL redirects).');
  }
  add();

  // 3. Prices
  add('## 3. Prices that look unplanned');
  add();
  add('Prices ending in 99 or 00 look deliberate. Suggested values are the nearest price ending in 99.');
  add();
  add('| Product | Current | Suggested | Compare-at |');
  add('|---|---|---|---|');
  let priceRows = 0;
  for (const p of products) {
    const prices = [...new Set(p.variants.map((v) => Number(v.price)))];
    const odd = prices.filter((x) => !looksRounded(x));
    if (!odd.length) continue;
    const compare = [...new Set(p.variants.map((v) => v.compare_at_price).filter(Boolean))];
    add(`| ${cell(p.title)} | ${odd.map(rupees).join(', ')} | ${odd.map((x) => rupees(suggestPrice(x))).join(', ')} | ${compare.length ? compare.map(rupees).join(', ') : '-'} |`);
    priceRows++;
  }
  if (!priceRows) add('| None | | | |');
  add();

  // 4. Titles
  add('## 4. Title issues');
  add();
  for (const p of products) {
    const issues = [];
    if (/\boversize\b/i.test(p.title)) issues.push('"Oversize" should be "Oversized"');
    if (p.title.length > 70) issues.push(`long title (${p.title.length} characters; Google shows about 60)`);
    if (/\|/.test(p.title)) issues.push('uses "|" separator; other titles use plain names');
    if (issues.length) add(`- **${p.title}**: ${issues.join('; ')}`);
  }
  add();

  // 5. Tags
  add('## 5. Tag issues');
  add();
  const tagIssues = [];
  for (const p of products) {
    for (const t of p.tags) {
      if (t.length > 40) tagIssues.push(`- **${p.title}**: one tag holds several phrases ("${t.slice(0, 60)}\u2026"). Split it into separate comma-separated tags.`);
      if (/personlized/i.test(t)) tagIssues.push(`- **${p.title}**: typo "${t}" (Personalized).`);
    }
  }
  add(tagIssues.length ? tagIssues.join('\n') : 'None found.');
  add();

  // 6. Option order
  add('## 6. Size options out of order');
  add();
  let orderRows = 0;
  for (const p of products) {
    for (const o of p.options) {
      if (!/size|age/i.test(o.name)) continue;
      const sorted = [...o.values].sort((a, b) => ageStart(a) - ageStart(b));
      if (o.values.some((v) => /\d/.test(v)) && sorted.join('|') !== o.values.join('|')) {
        add(`- **${p.title}** (${o.name}): currently ${o.values.join(', ')}. Drag into this order in the product's variant editor: ${sorted.join(', ')}.`);
        orderRows++;
      }
      const cases = new Set(o.values.map((v) => (/years/.test(v) ? 'years' : /Years/.test(v) ? 'Years' : '')));
      if (cases.size > 1) add(`  - Mixed spelling ("Years" and "years"). Use one style, e.g. "2-3 years".`);
    }
  }
  if (!orderRows) add('None found.');
  add();

  // 7. Images and descriptions
  add('## 7. Images and descriptions');
  add();
  add('| Product | Images | Missing alt text | Description length |');
  add('|---|---|---|---|');
  for (const p of products) {
    const missingAlt = p.images.filter((i) => !i.alt).length;
    const desc = stripHtml(p.body_html).length;
    if (missingAlt || desc < 400 || p.images.length < 3) add(`| ${cell(p.title)} | ${p.images.length} | ${missingAlt} | ${desc} chars${desc < 400 ? ' (short)' : ''} |`);
  }
  add();
  add('Alt text describes the photo for screen readers and image search, e.g. "Black oversized tee with gold Naruto ramen embroidery on the chest".');
  add();

  // 8. Collections
  add('## 8. Collections');
  add();
  add('| Collection | Handle | Products | Notes |');
  add('|---|---|---|---|');
  for (const c of collections) {
    const notes = [];
    if (/fresh of the loom/i.test(c.title)) notes.push('rename to "Fresh Off the Loom"; keep the handle so links keep working');
    if (c.products_count <= 1) notes.push('only 1 product; add more or hide it from menus');
    if (!c.image) notes.push('no collection image (used by the homepage collection tiles)');
    if (!stripHtml(c.description)) notes.push('no description');
    if (titleKey(c.title) !== titleKey(c.handle.replace(/-/g, ' ')) && !/^(t-shirts|hoodies)$/.test(c.handle)) notes.push(`title and handle differ ("${c.handle}")`);
    add(`| ${cell(c.title)} | ${c.handle} | ${c.products_count} | ${notes.join('; ') || '-'} |`);
  }
  add();
  const orphans = products.filter((p) => membership.get(p.handle).filter((t) => !/t-shirts|all/i.test(t)).length === 0);
  add('### Products only in "T-Shirts" (no themed collection)');
  add();
  add(orphans.length ? orphans.map((p) => `- ${p.title}`).join('\n') : 'None.');
  add();

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, lines.join('\n') + '\n');
  console.log(`Wrote ${outFile}: ${products.length} products, ${noSize.length} without size, ${dups.length} duplicate groups, ${priceRows} odd prices.`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
