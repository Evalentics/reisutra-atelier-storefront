#!/usr/bin/env node
// Set a product's theme template (template suffix). Goes live immediately.
//   node tools/set-product-template.js <handle> <suffix|default>          dry run
//   node tools/set-product-template.js <handle> <suffix|default> --apply  apply
// Undo: run again with the previous suffix (printed below), or "default".
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const [handle, suffixArg] = process.argv.slice(2);
const APPLY = process.argv.includes('--apply');
if (!handle || !suffixArg) { console.error('Usage: set-product-template.js <handle> <suffix|default> [--apply]'); process.exit(2); }
const suffix = suffixArg === 'default' ? '' : suffixArg;
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 400));
  return body.data;
}
(async () => {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) throw new Error('Set SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in the environment.');
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })).json();
  TOKEN = t.access_token;
  const p = (await gql('query($h:String!){ productByHandle(handle:$h){ id handle templateSuffix } }', { h: handle })).productByHandle;
  if (!p) throw new Error(`No product ${handle}`);
  console.log(`${p.handle}: template now "${p.templateSuffix || 'default'}" -> "${suffix || 'default'}"`);
  if (!APPLY) { console.log('Dry run. Nothing changed.'); return; }
  const r = (await gql('mutation($p:ProductUpdateInput!){ productUpdate(product:$p){ product{ templateSuffix } userErrors{ field message } } }', { p: { id: p.id, templateSuffix: suffix } })).productUpdate;
  if (r.userErrors.length) throw new Error(r.userErrors.map((e) => e.message).join('; '));
  console.log(`Saved. Template is now "${r.product.templateSuffix || 'default'}".`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
