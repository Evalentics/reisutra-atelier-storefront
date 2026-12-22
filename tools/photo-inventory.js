#!/usr/bin/env node
// Read-only photo inventory. Lists every product's images, every image in Content > Files, and
// whether each file is used by a product, by the theme (shopify://shop_images/ in theme JSON),
// or by nothing. Writes docs/photo-inventory.md and prints a summary.
//   node tools/photo-inventory.js
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const root = path.join(__dirname, '..');
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
}
async function all(query, key) {
  const out = [];
  let after = null;
  for (;;) {
    const d = (await gql(query, { after }))[key];
    out.push(...d.nodes);
    if (!d.pageInfo.hasNextPage) return out;
    after = d.pageInfo.endCursor;
  }
}
const fileName = (url) => decodeURIComponent((url || '').split('?')[0].split('/').pop());
const stem = (name) => name.replace(/_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\.)/i, '');
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;

  const products = await all(`query($after:String){ products(first:50, after:$after, sortKey:TITLE){ pageInfo{ hasNextPage endCursor }
    nodes{ handle title status media(first:100){ nodes{ id mediaContentType alt ... on MediaImage{ image{ url width height } } } } } } }`, 'products');
  const files = await all(`query($after:String){ files(first:250, after:$after){ pageInfo{ hasNextPage endCursor }
    nodes{ id alt createdAt fileStatus ... on MediaImage{ image{ url width height } } ... on GenericFile{ url } } } }`, 'files');

  // Theme references (the repo matches the live theme).
  const themeRefs = new Map();
  for (const dir of ['templates', 'sections', 'config']) {
    for (const f of fs.readdirSync(path.join(root, dir)).filter((x) => x.endsWith('.json'))) {
      const s = fs.readFileSync(path.join(root, dir, f), 'utf8');
      for (const m of s.matchAll(/shopify:\/\/shop_images\/([^"\\]+)/g)) {
        const list = themeRefs.get(m[1]) || new Set();
        list.add(`${dir}/${f}`);
        themeRefs.set(m[1], list);
      }
    }
  }

  const byMediaId = new Map();
  const lines = ['# Photo inventory', '', `Generated ${new Date().toISOString().slice(0, 10)} by \`tools/photo-inventory.js\` (read-only).`, ''];
  lines.push('## Product photos', '');
  let productImages = 0;
  for (const p of products) {
    const imgs = p.media.nodes.filter((m) => m.mediaContentType === 'IMAGE');
    productImages += imgs.length;
    lines.push(`### ${p.title} (${p.status.toLowerCase()})`, `\`${p.handle}\`, ${imgs.length} photos`, '');
    imgs.forEach((m, i) => {
      byMediaId.set(m.id, p);
      const name = fileName(m.image && m.image.url);
      lines.push(`${i + 1}. ${name} (${m.image ? `${m.image.width}x${m.image.height}` : 'processing'})${m.alt ? `: ${m.alt}` : ' **(no alt text)**'}`);
    });
    lines.push('');
  }

  // Files: product media share IDs with Files (MediaImage), so match by ID first, then by name.
  const productNames = new Set(products.flatMap((p) => p.media.nodes.map((m) => stem(fileName(m.image && m.image.url)))));
  const rows = files.filter((f) => f.image || f.url).map((f) => {
    const name = fileName((f.image && f.image.url) || f.url);
    const product = byMediaId.get(f.id) || (productNames.has(stem(name)) ? { title: '(product, matched by name)' } : null);
    const theme = themeRefs.get(name) || themeRefs.get(stem(name));
    const use = [product ? `product: ${product.title}` : null, theme ? `theme: ${[...theme].join(', ')}` : null].filter(Boolean);
    return { name, created: f.createdAt.slice(0, 10), use, alt: f.alt };
  });
  const unused = rows.filter((r) => !r.use.length);
  lines.push('## Content > Files', '', `${rows.length} files. ${rows.length - unused.length} in use, ${unused.length} not used by any product or theme setting.`, '');
  lines.push('| File | Added | Used by |', '|---|---|---|');
  for (const r of rows.sort((a, b) => a.use.length - b.use.length || a.name.localeCompare(b.name))) {
    lines.push(`| ${r.name} | ${r.created} | ${r.use.join('; ') || '**not used**'} |`);
  }
  const missingAlt = products.flatMap((p) => p.media.nodes.filter((m) => m.mediaContentType === 'IMAGE' && !m.alt).map(() => p.handle));
  fs.writeFileSync(path.join(root, 'docs', 'photo-inventory.md'), lines.join('\n') + '\n', 'utf8');

  const count = (s) => products.filter((p) => p.status === s).length;
  console.log(`Products: ${products.length} (${count('ACTIVE')} active, ${count('DRAFT')} draft, ${count('ARCHIVED')} archived, ${products.length - count('ACTIVE') - count('DRAFT') - count('ARCHIVED')} other)`);
  console.log(`Product photos: ${productImages}; without alt text: ${missingAlt.length}${missingAlt.length ? ` (${[...new Set(missingAlt)].join(', ')})` : ''}`);
  console.log(`Files: ${rows.length}; in use ${rows.length - unused.length}; not used ${unused.length}`);
  console.log(`Theme uses ${themeRefs.size} shop images`);
  console.log('Written: docs/photo-inventory.md');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
