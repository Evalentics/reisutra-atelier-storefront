#!/usr/bin/env node
// Read-only: download every product photo at full resolution into
// reisutra-media/used-photos/<handle>/NN-<file>, and write manifest.json with the media ID,
// product, position, alt text, size, and linked variants for each photo, so edited photos can be
// put back in place (and originals restored) later.
//   node tools/download-product-photos.js [--only <handle>]
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const OUT = path.join(__dirname, '..', '..', 'reisutra-media', 'used-photos');
const onlyIdx = process.argv.indexOf('--only');
const ONLY = onlyIdx > 0 ? process.argv[onlyIdx + 1] : null;
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
}
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  const products = [];
  let after = null;
  for (;;) {
    const d = (await gql(`query($after:String){ products(first:50, after:$after){ pageInfo{ hasNextPage endCursor }
      nodes{ id handle title status
        media(first:100){ nodes{ id mediaContentType alt ... on MediaImage{ image{ url width height } } } }
        variants(first:100){ nodes{ id title media(first:5){ nodes{ id } } } } } } }`, { after })).products;
    products.push(...d.nodes);
    if (!d.pageInfo.hasNextPage) break;
    after = d.pageInfo.endCursor;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const manifestFile = path.join(OUT, 'manifest.json');
  const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : { photos: [] };
  const known = new Map(manifest.photos.map((p) => [p.mediaId, p]));
  let downloaded = 0;
  let skipped = 0;
  for (const p of products) {
    if (ONLY && p.handle !== ONLY) continue;
    const imgs = p.media.nodes.filter((m) => m.mediaContentType === 'IMAGE' && m.image);
    const dir = path.join(OUT, p.handle);
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, m] of imgs.entries()) {
      const url = m.image.url.split('?')[0];
      const name = `${String(i + 1).padStart(2, '0')}-${decodeURIComponent(url.split('/').pop())}`;
      const file = path.join(dir, name);
      const variants = p.variants.nodes.filter((v) => v.media.nodes.some((x) => x.id === m.id)).map((v) => v.title);
      const entry = {
        mediaId: m.id, product: p.handle, productTitle: p.title, status: p.status, position: i + 1,
        file: path.relative(OUT, file).replace(/\\/g, '/'), url, alt: m.alt || '', width: m.image.width, height: m.image.height,
        variantCount: variants.length, variantsExample: variants.slice(0, 3),
      };
      if (fs.existsSync(file) && fs.statSync(file).size > 0) skipped++;
      else {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Download failed ${res.status}: ${url}`);
        fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
        downloaded++;
      }
      known.set(m.id, { ...(known.get(m.id) || {}), ...entry });
    }
  }
  manifest.generated = new Date().toISOString();
  manifest.photos = [...known.values()].sort((a, b) => a.product.localeCompare(b.product) || a.position - b.position);
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  const bytes = manifest.photos.reduce((n, p) => n + (fs.existsSync(path.join(OUT, p.file)) ? fs.statSync(path.join(OUT, p.file)).size : 0), 0);
  console.log(`Downloaded ${downloaded}, already present ${skipped}. Manifest: ${manifest.photos.length} photos, ${Math.round(bytes / 1048576)} MB in ${OUT}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
