#!/usr/bin/env node
// Read-only: for products with uploaded edited photos, check image count and order match the
// manifest, that edited media now serve a "-bg" file, and that variant links are unchanged.
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const M = path.join(__dirname, '..', '..', 'reisutra-media');
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  const manifest = JSON.parse(fs.readFileSync(path.join(M, 'used-photos', 'manifest.json'), 'utf8')).photos;
  const results = JSON.parse(fs.readFileSync(path.join(M, 'used-photos-edited', 'results.json'), 'utf8')).filter((r) => r.ok);
  const products = [...new Set(results.map((r) => r.product))].filter((h) => manifest.find((p) => p.product === h).status === 'ACTIVE');
  let problems = 0;
  let edited = 0;
  for (const h of products) {
    const r = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token },
      body: JSON.stringify({ query: 'query($h:String!){ productByHandle(handle:$h){ media(first:100){ nodes{ id status alt ... on MediaImage{ image{ url } } } } variants(first:100){ nodes{ title media(first:5){ nodes{ id } } } } } }', variables: { h } }),
    })).json();
    const p = r.data.productByHandle;
    const live = p.media.nodes.map((m) => m.id);
    const expected = manifest.filter((x) => x.product === h).sort((a, b) => a.position - b.position).map((x) => x.mediaId);
    const issues = [];
    if (live.join() !== expected.join()) issues.push('order or count changed');
    for (const res of results.filter((x) => x.product === h)) {
      const node = p.media.nodes.find((m) => m.id === res.mediaId);
      if (!node || node.status !== 'READY') issues.push(`media not ready: ${res.file}`);
      else if (!/-bg\.[a-z]+$/i.test(node.image.url.split('?')[0])) issues.push(`old file still served: ${res.file}`);
      else edited++;
    }
    for (const e of manifest.filter((x) => x.product === h)) {
      const linked = p.variants.nodes.filter((v) => v.media.nodes.some((m) => m.id === e.mediaId)).length;
      if (linked !== e.variantCount) issues.push(`variant links changed for ${e.file} (${e.variantCount} -> ${linked})`);
    }
    if (issues.length) { problems++; console.log(`PROBLEM ${h}: ${issues.join('; ')}`); }
  }
  console.log(`${products.length} products checked, ${edited} edited photos live, ${problems} with problems`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
