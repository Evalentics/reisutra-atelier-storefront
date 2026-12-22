#!/usr/bin/env node
// Read-only: report each product's Size option and how XS and XXL variants are set up.
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 400));
  return body.data;
}
(async () => {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })).json();
  TOKEN = t.access_token;
  console.log('scopes:', t.scope);
  const d = await gql(`{ products(first:100){ nodes{ handle status options{ name position optionValues{ name } }
    variants(first:100){ nodes{ title availableForSale sku price compareAtPrice inventoryPolicy inventoryQuantity
      selectedOptions{ name value } inventoryItem{ tracked } } } } } }`);
  for (const p of d.products.nodes) {
    const size = p.options.find((o) => /^size$/i.test(o.name));
    if (!size) continue;
    console.log(`\n${p.handle} [${p.status}] options: ${p.options.map((o) => `${o.position}.${o.name}(${o.optionValues.map((v) => v.name).join('/')})`).join(' ')} variants=${p.variants.nodes.length}`);
    for (const v of p.variants.nodes) {
      const s = v.selectedOptions.find((o) => /^size$/i.test(o.name)).value;
      if (!['XS', 'XXL', '2XS', '2XL'].includes(s)) continue;
      console.log(`   ${v.title} | sku ${v.sku} | ${v.price}${v.compareAtPrice ? ` (was ${v.compareAtPrice})` : ''} | tracked ${v.inventoryItem.tracked} qty ${v.inventoryQuantity} | ${v.inventoryPolicy} | for sale ${v.availableForSale}`);
    }
  }
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
