#!/usr/bin/env node
// Creates the footer menus footer-shop, footer-collections, and footer-help through the Admin API.
// Existing menus with these handles are left unchanged. New menus are not used by the live theme
// until a theme that references them is published.
//
//   node tools/footer-menus-2.1.js            dry run
//   node tools/footer-menus-2.1.js --apply    create missing menus
//
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET (Dev Dashboard app) from the environment.
// Needs read/write_online_store_navigation and read_products. Secrets and tokens are never printed.
'use strict';

const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');

const MENUS = [
  { handle: 'footer-shop', title: 'Footer: Shop', items: [
    ['Men', 'collection', 'men'], ['Women', 'collection', 'women'], ['Kids', 'collection', 'kids'],
    ['Custom Orders', 'product', 'custom-embroidery'], ['New arrivals', 'collection', 'fresh-of-the-loom'],
  ] },
  { handle: 'footer-collections', title: 'Footer: Collections', items: [
    ['Otaku', 'collection', 'sutra-inked-anime-embroidery'], ['Divine', 'collection', 'sutra-of-power'],
    ['Origin', 'collection', 'reisutra-origin'], ['Keepsakes', 'collection', 'sutra-keepsakes'], ['Hoodies', 'collection', 'hoodies'],
  ] },
  // FAQ and Shipping are added once those pages exist, so the footer never links to a missing page.
  { handle: 'footer-help', title: 'Footer: Help', items: [
    ['About us', 'url', '/pages/about-us'], ['Returns & exchanges', 'url', '/pages/return-exchange-amp-refund'],
    ['Contact us', 'url', '/pages/contact'],
  ] },
];

let TOKEN;
async function token() {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) throw new Error('Set SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in the environment.');
  const res = await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  });
  const body = await res.json().catch(() => ({}));
  if (!body.access_token) throw new Error(`Token request failed (HTTP ${res.status})`);
  return body.access_token;
}
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 300));
  return body.data;
}
const findId = async (kind, handle) => {
  const field = kind === 'collection' ? 'collections' : 'products';
  const d = await gql(`query($q:String!){ ${field}(first:1, query:$q){ nodes{ id handle } } }`, { q: `handle:'${handle}'` });
  const n = d[field].nodes.find((x) => x.handle === handle);
  return n && n.id;
};

(async () => {
  TOKEN = await token();
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}`);
  const existing = new Set((await gql(`{ menus(first:50){ nodes{ handle } } }`)).menus.nodes.map((m) => m.handle));
  for (const m of MENUS) {
    if (existing.has(m.handle)) { console.log(`- ${m.handle}: already exists, not changed`); continue; }
    const items = [];
    for (const [title, kind, target] of m.items) {
      if (kind === 'url') { items.push({ title, type: 'HTTP', url: target }); continue; }
      const id = await findId(kind, target);
      if (!id) throw new Error(`${m.handle}: ${kind} "${target}" not found`);
      items.push({ title, type: kind === 'collection' ? 'COLLECTION' : 'PRODUCT', resourceId: id });
    }
    console.log(`- ${m.handle}: create with ${items.map((i) => i.title).join(', ')}`);
    if (!APPLY) continue;
    const r = (await gql(`mutation($title:String!,$handle:String!,$items:[MenuItemCreateInput!]!){ menuCreate(title:$title, handle:$handle, items:$items){ menu{ handle } userErrors{ message } } }`, { title: m.title, handle: m.handle, items })).menuCreate;
    if (r.userErrors.length) throw new Error(`${m.handle}: ${r.userErrors.map((e) => e.message).join('; ')}`);
    console.log(`  created ${r.menu.handle}`);
  }
  console.log(APPLY ? 'Done.' : 'Dry run complete.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
