#!/usr/bin/env node
// Read-only: for every active product, show which of Men / Women / Kids tags it has,
// and which collections it is in.
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  const r = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token },
    body: JSON.stringify({ query: '{ products(first:100, query:"status:active"){ nodes{ handle productType tags collections(first:20){ nodes{ handle } } } } }' }),
  })).json();
  for (const p of r.data.products.nodes) {
    const w = ['Men', 'Women', 'Kids'].filter((x) => p.tags.includes(x));
    console.log(`${w.length ? w.join('+').padEnd(14) : 'NONE'.padEnd(14)} ${p.handle} [${p.productType}] in: ${p.collections.nodes.map((c) => c.handle).join(', ')}`);
  }
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
