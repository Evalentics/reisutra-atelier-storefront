#!/usr/bin/env node
// Read-only: list each product's handle, status, and template suffix.
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
(async () => {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })).json();
  const r = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token },
    body: JSON.stringify({ query: '{ products(first:100){ nodes{ handle status templateSuffix } } }' }),
  })).json();
  for (const p of r.data.products.nodes) if (p.templateSuffix || p.status === 'ACTIVE') console.log(`${p.handle} [${p.status}] template=${p.templateSuffix || 'default'}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
