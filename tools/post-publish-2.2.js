#!/usr/bin/env node
// After the 2.2 theme is live: make the FAQ page visible and add FAQ and Shipping to the menus.
// Menus are backed up to docs/ before they change. Items that already exist are not duplicated.
//
//   node tools/post-publish-2.2.js            dry run
//   node tools/post-publish-2.2.js --apply
//
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';

const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');
const ROOT = path.join(__dirname, '..');
let TOKEN;

async function token() {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) throw new Error('Set SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in the environment.');
  const res = await fetch(`https://${STORE}/admin/oauth/access_token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }) });
  const body = await res.json().catch(() => ({}));
  if (!body.access_token) throw new Error(`Token request failed (HTTP ${res.status})`);
  return body.access_token;
}
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 400));
  return body.data;
}
const ITEM = 'title type url resourceId tags';
// Rebuild a menu item tree as update input (keeps resources, URLs, and nesting).
const toInput = (items) => items.map((i) => ({
  title: i.title, type: i.type,
  ...(i.resourceId ? { resourceId: i.resourceId } : { url: i.url }),
  ...(i.tags && i.tags.length ? { tags: i.tags } : {}),
  ...(i.items && i.items.length ? { items: toInput(i.items) } : {}),
}));
const show = (items, ind = '     ') => items.map((i) => `${ind}- ${i.title}${i.items && i.items.length ? '\n' + show(i.items, ind + '  ') : ''}`).join('\n');

(async () => {
  TOKEN = await token();
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);

  // 1. FAQ page visible
  const faq = (await gql(`{ pages(first:50){ nodes{ id handle isPublished templateSuffix } } }`)).pages.nodes.find((p) => p.handle === 'faq');
  if (!faq) throw new Error('FAQ page not found');
  console.log(`1. FAQ page: ${faq.isPublished ? 'already visible' : 'make visible'} (template ${faq.templateSuffix})`);
  if (APPLY && !faq.isPublished) {
    const r = (await gql(`mutation($id:ID!,$page:PageUpdateInput!){ pageUpdate(id:$id, page:$page){ page{ isPublished } userErrors{ message } } }`, { id: faq.id, page: { isPublished: true } })).pageUpdate;
    if (r.userErrors.length) throw new Error(`pageUpdate: ${r.userErrors.map((e) => e.message).join('; ')}`);
    console.log('   now visible');
  }

  // 2. Menus
  const menus = (await gql(`{ menus(first:50){ nodes{ id handle title items{ ${ITEM} items{ ${ITEM} items{ ${ITEM} } } } } } }`)).menus.nodes;
  const plans = [
    { handle: 'footer-help', add: [{ title: 'FAQ', type: 'HTTP', url: '/pages/faq' }, { title: 'Shipping', type: 'HTTP', url: '/policies/shipping-policy' }], after: 'Returns & exchanges' },
    { handle: 'main-menu', add: [{ title: 'FAQ', type: 'HTTP', url: '/pages/faq' }], after: 'About' },
  ];
  let n = 2;
  for (const plan of plans) {
    const menu = menus.find((m) => m.handle === plan.handle);
    if (!menu) throw new Error(`menu ${plan.handle} not found`);
    const items = toInput(menu.items);
    const missing = plan.add.filter((a) => !items.some((i) => i.title === a.title || i.url === a.url));
    console.log(`${n++}. ${plan.handle}: ${missing.length ? `add ${missing.map((m) => m.title).join(', ')} after "${plan.after}"` : 'nothing to add'}`);
    if (!missing.length) continue;
    const at = items.findIndex((i) => i.title === plan.after);
    items.splice(at === -1 ? items.length : at + 1, 0, ...missing);
    console.log(show(items));
    if (!APPLY) continue;
    const backup = path.join(ROOT, 'docs', `menu-backup-${plan.handle}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(backup, JSON.stringify(menu, null, 2));
    const r = (await gql(`mutation($id:ID!,$title:String!,$handle:String!,$items:[MenuItemUpdateInput!]!){ menuUpdate(id:$id, title:$title, handle:$handle, items:$items){ menu{ handle } userErrors{ message } } }`, { id: menu.id, title: menu.title, handle: menu.handle, items })).menuUpdate;
    if (r.userErrors.length) throw new Error(`${plan.handle}: ${r.userErrors.map((e) => e.message).join('; ')}`);
    console.log(`   updated (backup: ${path.relative(ROOT, backup)})`);
  }
  console.log(APPLY ? '\nDone.' : '\nDry run complete.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
