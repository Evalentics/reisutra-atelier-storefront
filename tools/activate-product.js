#!/usr/bin/env node
// Set a product ACTIVE and publish it to the same sales channels as a reference product.
//   node tools/activate-product.js <handle> [referenceHandle=naruto-ramen-embroidered-oversized-t-shirt]
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const [handle, refHandle = 'naruto-ramen-embroidered-oversized-t-shirt'] = process.argv.slice(2);
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
}
const check = (name, r) => { if (r.userErrors && r.userErrors.length) throw new Error(`${name}: ${r.userErrors.map((e) => e.message).join('; ')}`); return r; };
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  const q = 'query($h:String!){ productByHandle(handle:$h){ id status resourcePublications(first:20){ nodes{ isPublished publication{ id name } } } } }';
  const p = (await gql(q, { h: handle })).productByHandle;
  const ref = (await gql(q, { h: refHandle })).productByHandle;
  if (!p || !ref) throw new Error('Product or reference not found');
  const pubs = ref.resourcePublications.nodes.filter((n) => n.isPublished).map((n) => n.publication);
  if (p.status !== 'ACTIVE') check('productUpdate', (await gql('mutation($p:ProductUpdateInput!){ productUpdate(product:$p){ userErrors{ message } } }', { p: { id: p.id, status: 'ACTIVE' } })).productUpdate);
  check('publishablePublish', (await gql('mutation($id:ID!,$i:[PublicationInput!]!){ publishablePublish(id:$id, input:$i){ userErrors{ message } } }', { id: p.id, i: pubs.map((x) => ({ publicationId: x.id })) })).publishablePublish);
  console.log(`${handle}: ACTIVE, published to ${pubs.map((x) => x.name).join(', ')}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
