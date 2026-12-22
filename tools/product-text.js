#!/usr/bin/env node
// Read-only: print a product's description (as text) and SEO fields.
// Usage: node tools/product-text.js <handle>
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const handle = process.argv[2];
(async () => {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })).json();
  const r = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token },
    body: JSON.stringify({ query: 'query($h:String!){ productByHandle(handle:$h){ id descriptionHtml seo{ title description } tags } }', variables: { h: handle } }),
  })).json();
  const p = r.data.productByHandle;
  if (!p) throw new Error(`No product ${handle}`);
  console.log(p.descriptionHtml);
  console.log('SEO:', JSON.stringify(p.seo));
  console.log('Tags:', p.tags.join(', '));
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
