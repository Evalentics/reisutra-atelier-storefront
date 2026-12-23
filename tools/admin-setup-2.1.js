#!/usr/bin/env node
// v2.1 admin setup through the Shopify Admin GraphQL API:
//   1. Wearer tags (Men, Women, Kids) from docs/product-content.json
//   2. Automated collections men, women, kids (tag rules, image, Women template, manual sort,
//      published to the Online Store)
//   3. Main menu: Men, Women, Kids, Custom Orders, Collections (themes nested), About, FAQ
//
// Usage:
//   node tools/admin-setup-2.1.js            dry run: prints the plan, changes nothing
//   node tools/admin-setup-2.1.js --apply    applies the plan (backs up the current menu first)
//
// Credentials, from the environment only (never printed):
//   SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET  Dev Dashboard app; exchanged for a 24-hour token, or
//   SHOPIFY_ADMIN_TOKEN                        legacy custom app admin token.
// Scopes: read_products, write_products, read_online_store_navigation,
// write_online_store_navigation, read_publications, write_publications.
'use strict';

const fs = require('fs');
const path = require('path');

const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
let TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;
const REQUIRED_SCOPES = ['write_products', 'write_online_store_navigation', 'write_publications'];
let MISSING_SCOPES = [];

// Dev Dashboard apps have no admin token. Exchange the client ID and secret for a 24-hour token
// (client credentials grant). The secret and the token stay in memory and are never printed.
async function tokenFromClientCredentials() {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) return null;
  const res = await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    throw new Error(`Token request failed (HTTP ${res.status}): ${body.error_description || body.error || body.errors || 'no details'}`);
  }
  const granted = String(body.scope || '').split(',').map((s) => s.trim()).filter(Boolean);
  const missing = REQUIRED_SCOPES.filter((s) => !granted.includes(s));
  console.log(`Got a 24-hour token. Scopes granted: ${granted.join(', ') || '(none)'}`);
  MISSING_SCOPES = missing;
  if (missing.length) {
    const msg = `The app is missing scopes: ${missing.join(', ')}. Add them to a new app version, release it, and approve it on the store.`;
    if (APPLY) throw new Error(msg);
    console.log(`WARNING: ${msg} The dry run continues; --apply will stop until this is fixed.`);
  }
  return body.access_token;
}
const APPLY = process.argv.includes('--apply');
const ROOT = path.join(__dirname, '..');

const COLLECTIONS = [
  { handle: 'men', title: 'Men', tag: 'Men', template: '', first: 'custom-baby-clothing-keepsake-varsity-t-shirt-personalised-dad', imageFrom: 'wolves-among-sheep-black-embroidered-oversized-t-shirt' },
  { handle: 'women', title: 'Women', tag: 'Women', template: 'women', first: 'mama-oversized-embroidered-t-shirt', imageFrom: 'serenity-flight-embroidered-oversized-t-shirt' },
  { handle: 'kids', title: 'Kids', tag: 'Kids', template: '', first: null, imageFrom: 'kids-dachshund-embroidered-t-shirt' },
];
// Existing theme collections nested under "Collections" in the menu.
const THEME_COLLECTIONS = [
  ['Otaku', 'sutra-inked-anime-embroidery'],
  ['Divine', 'sutra-of-power'],
  ['Origin', 'reisutra-origin'],
  ['Keepsakes', 'sutra-keepsakes'],
  ['Fresh Off the Loom', 'fresh-of-the-loom'],
  ['Hoodies', 'hoodies'],
];

async function gql(query, variables = {}) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status !== 200 || body.errors) {
    const msg = body.errors ? JSON.stringify(body.errors).slice(0, 400) : `HTTP ${res.status}`;
    throw new Error(`Admin API error: ${msg}`);
  }
  return body.data;
}
function userErrors(result, label) {
  const errs = result && result.userErrors;
  if (errs && errs.length) throw new Error(`${label}: ${errs.map((e) => e.message).join('; ')}`);
}

const productByHandle = async (handle) =>
  (await gql(`query($q:String!){ products(first:1, query:$q){ nodes{ id handle title tags featuredMedia{ preview{ image{ url altText } } } } } }`, { q: `handle:'${handle}'` })).products.nodes[0] || null;
const collectionByHandle = async (handle) =>
  (await gql(`query($q:String!){ collections(first:1, query:$q){ nodes{ id handle title templateSuffix sortOrder ruleSet{ rules{ column relation condition } } } } }`, { q: `handle:'${handle}'` })).collections.nodes.find((c) => c.handle === handle) || null;

(async () => {
  if (!TOKEN) TOKEN = await tokenFromClientCredentials();
  if (!TOKEN) throw new Error('No credentials. Set SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET (Dev Dashboard app) or SHOPIFY_ADMIN_TOKEN in your environment, then restart the terminal.');
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);
  const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'product-content.json'), 'utf8'));
  const products = new Map();

  // ---------- 1. Tags ----------
  console.log('1. Wearer tags');
  const tagPlan = [];
  for (const p of content.products) {
    const node = await productByHandle(p.handle);
    if (!node) { console.log(`   ! not found in the store: ${p.handle}`); continue; }
    products.set(p.handle, node);
    const want = p.wearer || [];
    const add = want.filter((t) => !node.tags.includes(t));
    const remove = ['Men', 'Women', 'Kids'].filter((t) => node.tags.includes(t) && !want.includes(t));
    if (add.length || remove.length) tagPlan.push({ node, add, remove });
  }
  for (const { node, add, remove } of tagPlan) console.log(`   ${node.title}: ${add.length ? `add ${add.join(', ')}` : ''}${add.length && remove.length ? '; ' : ''}${remove.length ? `remove ${remove.join(', ')}` : ''}`);
  if (!tagPlan.length) console.log('   all tags already correct');
  if (APPLY) {
    for (const { node, add, remove } of tagPlan) {
      if (add.length) userErrors((await gql(`mutation($id:ID!,$t:[String!]!){ tagsAdd(id:$id, tags:$t){ userErrors{ message } } }`, { id: node.id, t: add })).tagsAdd, `tagsAdd ${node.handle}`);
      if (remove.length) userErrors((await gql(`mutation($id:ID!,$t:[String!]!){ tagsRemove(id:$id, tags:$t){ userErrors{ message } } }`, { id: node.id, t: remove })).tagsRemove, `tagsRemove ${node.handle}`);
    }
    console.log(`   applied to ${tagPlan.length} products`);
  }

  // ---------- 2. Collections ----------
  console.log('\n2. Collections');
  let onlineStore = null;
  if (MISSING_SCOPES.includes('write_publications')) {
    console.log('   (cannot look up the Online Store channel without the publications scope)');
  } else {
    const pubs = (await gql(`{ publications(first:20){ nodes{ id name } } }`)).publications.nodes;
    onlineStore = pubs.find((p) => /online store/i.test(p.name));
    if (!onlineStore) throw new Error(`Online Store publication not found (found: ${pubs.map((p) => p.name).join(', ')})`);
  }
  const collectionIds = new Map();
  for (const c of COLLECTIONS) {
    const existing = await collectionByHandle(c.handle);
    const imgProduct = products.get(c.imageFrom) || (await productByHandle(c.imageFrom));
    const image = imgProduct && imgProduct.featuredMedia && imgProduct.featuredMedia.preview.image;
    if (existing) {
      collectionIds.set(c.handle, existing.id);
      const rule = (existing.ruleSet && existing.ruleSet.rules.map((r) => `${r.column} ${r.relation} ${r.condition}`).join(', ')) || 'manual (no rules)';
      console.log(`   ${c.title}: already exists (/${c.handle}, rules: ${rule}, template: ${existing.templateSuffix || 'default'}). Not changed.`);
      continue;
    }
    console.log(`   ${c.title}: create /collections/${c.handle}, rule "tag equals ${c.tag}", template ${c.template || 'default'}, manual sort${c.first ? `, ${c.first} first` : ''}, image from ${c.imageFrom}, publish to Online Store`);
    if (!APPLY) continue;
    const created = (await gql(
      `mutation($input:CollectionInput!){ collectionCreate(input:$input){ collection{ id handle } userErrors{ message } } }`,
      { input: {
        title: c.title,
        handle: c.handle,
        templateSuffix: c.template || null,
        sortOrder: 'MANUAL',
        ruleSet: { appliedDisjunctively: false, rules: [{ column: 'TAG', relation: 'EQUALS', condition: c.tag }] },
        ...(image ? { image: { src: image.url, altText: `${c.title}: ${image.altText || imgProduct.title}` } } : {}),
      } }
    )).collectionCreate;
    userErrors(created, `collectionCreate ${c.handle}`);
    collectionIds.set(c.handle, created.collection.id);
    userErrors((await gql(`mutation($id:ID!,$p:ID!){ publishablePublish(id:$id, input:[{publicationId:$p}]){ userErrors{ message } } }`, { id: created.collection.id, p: onlineStore.id })).publishablePublish, `publish ${c.handle}`);
    console.log(`     created and published`);
  }
  if (APPLY) {
    // Smart collections fill in the background; wait briefly, then move the lead product first.
    await new Promise((r) => setTimeout(r, 8000));
    for (const c of COLLECTIONS.filter((x) => x.first)) {
      const lead = products.get(c.first);
      if (!lead || !collectionIds.get(c.handle)) continue;
      const r = (await gql(`mutation($id:ID!,$m:[MoveInput!]!){ collectionReorderProducts(id:$id, moves:$m){ job{ id } userErrors{ message } } }`, { id: collectionIds.get(c.handle), m: [{ id: lead.id, newPosition: '0' }] })).collectionReorderProducts;
      if (r.userErrors.length) console.log(`   ! could not move ${lead.title} first on ${c.title}: ${r.userErrors.map((e) => e.message).join('; ')} (do it in the admin)`);
      else console.log(`   ${lead.title} moved first on ${c.title}`);
    }
  }

  // ---------- 3. Main menu ----------
  console.log('\n3. Main menu');
  const menus = (await gql(`{ menus(first:25){ nodes{ id handle title items{ title type url resourceId items{ title type url resourceId items{ title type url resourceId } } } } } }`)).menus.nodes;
  const main = menus.find((m) => m.handle === 'main-menu');
  if (!main) throw new Error(`main-menu not found (menus: ${menus.map((m) => m.handle).join(', ')})`);
  const show = (items, indent = '   ') => items.map((i) => `${indent}- ${i.title}${i.items && i.items.length ? '\n' + show(i.items, indent + '  ') : ''}`).join('\n');
  console.log('   current:\n' + show(main.items, '     '));
  const colItem = async (title, handle) => {
    const id = collectionIds.get(handle) || (await collectionByHandle(handle) || {}).id;
    return id ? { title, type: 'COLLECTION', resourceId: id } : { title, type: 'HTTP', url: `/collections/${handle}` };
  };
  const custom = products.get('custom-embroidery') || (await productByHandle('custom-embroidery'));
  const items = [
    await colItem('Men', 'men'),
    await colItem('Women', 'women'),
    await colItem('Kids', 'kids'),
    custom ? { title: 'Custom Orders', type: 'PRODUCT', resourceId: custom.id } : { title: 'Custom Orders', type: 'HTTP', url: '/products/custom-embroidery' },
    { title: 'Collections', type: 'HTTP', url: '/collections', items: await Promise.all(THEME_COLLECTIONS.map(([t, h]) => colItem(t, h))) },
    { title: 'About', type: 'HTTP', url: '/pages/about-us' },
    // FAQ is added once the /pages/faq page exists, so the menu never links to a missing page.
  ];
  console.log('   new:\n' + show(items, '     '));
  if (APPLY) {
    const backup = path.join(ROOT, 'docs', `menu-backup-main-menu-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(backup, JSON.stringify(main, null, 2));
    console.log(`   backup of the current menu: ${path.relative(ROOT, backup)}`);
    const r = (await gql(`mutation($id:ID!,$title:String!,$handle:String!,$items:[MenuItemUpdateInput!]!){ menuUpdate(id:$id, title:$title, handle:$handle, items:$items){ menu{ id } userErrors{ message } } }`, { id: main.id, title: main.title, handle: main.handle, items })).menuUpdate;
    userErrors(r, 'menuUpdate');
    console.log('   main menu updated');
  }

  console.log(APPLY ? '\nDone.' : '\nDry run complete. Run with --apply to make these changes.');
})().catch((e) => {
  console.error(`\nStopped: ${e.message}`);
  process.exit(1);
});
