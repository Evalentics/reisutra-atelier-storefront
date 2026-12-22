#!/usr/bin/env node
// v2.6 collections: keep Men, Women, Kids (title "Kid's") and New arrivals (was Fresh Of The Loom);
// delete the others with redirects to /collections/all; tag unsorted products; update menus.
// Goes live immediately. A JSON backup of all collections and menus is written before applying.
//   node tools/collections-2.6.js            dry run
//   node tools/collections-2.6.js --apply    apply
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');
const KEEP = ['men', 'women', 'kids', 'fresh-of-the-loom'];
const RENAME = { 'fresh-of-the-loom': 'New arrivals', kids: "Kid's" };
const TAGS = { 'icarus-halo-embroidered-oversized-t-shirt': ['Men', 'Women'] };
const MENU_TITLE = { Kids: "Kid's" };
const MENU_REMOVE = { 'main-menu': ['Collections'], 'footer-shop': ['New arrivals'] };
const MENU_DELETE = ['footer-collections'];

let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
}
const check = (name, r) => {
  const errs = r.userErrors || [];
  if (errs.length) throw new Error(`${name}: ${errs.map((e) => e.message).join('; ')}`);
  return r;
};
const ITEM = 'id title type resourceId url tags';
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);

  const collections = (await gql(`{ collections(first:100){ nodes{ id handle title descriptionHtml templateSuffix sortOrder
    seo{ title description } image{ url altText } ruleSet{ appliedDisjunctively rules{ column relation condition } }
    products(first:100){ nodes{ handle } } } } }`)).collections.nodes;
  const menus = (await gql(`{ menus(first:20){ nodes{ id handle title items{ ${ITEM} items{ ${ITEM} items{ ${ITEM} } } } } } }`)).menus.nodes;
  if (APPLY) {
    const file = path.join(__dirname, '..', 'docs', `collections-menus-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(file, JSON.stringify({ collections, menus }, null, 2) + '\n', 'utf8');
    console.log(`Backup: ${path.relative(process.cwd(), file)}\n`);
  }

  // 1. Tags for products not in Men, Women, or Kids
  for (const [handle, tags] of Object.entries(TAGS)) {
    const p = (await gql('query($h:String!){ productByHandle(handle:$h){ id tags } }', { h: handle })).productByHandle;
    const add = tags.filter((x) => !p.tags.includes(x));
    console.log(`Tag ${handle}: add ${add.join(', ') || 'nothing'}`);
    if (APPLY && add.length) check('tagsAdd', (await gql('mutation($id:ID!,$t:[String!]!){ tagsAdd(id:$id, tags:$t){ userErrors{ message } } }', { id: p.id, t: add })).tagsAdd);
  }

  // 2. Renames
  for (const [handle, title] of Object.entries(RENAME)) {
    const c = collections.find((x) => x.handle === handle);
    console.log(`Rename collection ${handle}: "${c.title}" -> "${title}"`);
    if (APPLY && c.title !== title) check('collectionUpdate', (await gql('mutation($c:CollectionInput!){ collectionUpdate(input:$c){ userErrors{ message } } }', { c: { id: c.id, title } })).collectionUpdate);
  }

  // 3. Deletes with redirects
  const existingRedirects = (await gql('{ urlRedirects(first:250){ nodes{ path target } } }')).urlRedirects.nodes;
  for (const c of collections.filter((x) => !KEEP.includes(x.handle))) {
    const from = `/collections/${c.handle}`;
    const hasRedirect = existingRedirects.some((r) => r.path === from);
    console.log(`Delete collection ${c.handle} "${c.title}" (${c.products.nodes.length} products), redirect ${from} -> /collections/all${hasRedirect ? ' (exists)' : ''}`);
    if (!APPLY) continue;
    check('collectionDelete', (await gql('mutation($i:CollectionDeleteInput!){ collectionDelete(input:$i){ deletedCollectionId userErrors{ message } } }', { i: { id: c.id } })).collectionDelete);
    if (!hasRedirect) check('urlRedirectCreate', (await gql('mutation($r:UrlRedirectInput!){ urlRedirectCreate(urlRedirect:$r){ userErrors{ message } } }', { r: { path: from, target: '/collections/all' } })).urlRedirectCreate);
  }

  // 4. Menus
  const toInput = (i) => {
    const o = { id: i.id, title: MENU_TITLE[i.title] || i.title, type: i.type, tags: i.tags || [] };
    if (i.resourceId) o.resourceId = i.resourceId; else if (i.url) o.url = i.url;
    o.items = (i.items || []).map(toInput);
    return o;
  };
  for (const m of menus) {
    if (MENU_DELETE.includes(m.handle)) {
      console.log(`Delete menu ${m.handle}`);
      if (APPLY) check('menuDelete', (await gql('mutation($id:ID!){ menuDelete(id:$id){ userErrors{ message } } }', { id: m.id })).menuDelete);
      continue;
    }
    const remove = MENU_REMOVE[m.handle] || [];
    const kept = m.items.filter((i) => !remove.includes(i.title));
    const renamed = JSON.stringify(m.items).match(/"title":"Kids"/g);
    if (kept.length === m.items.length && !renamed) continue;
    const items = kept.map(toInput);
    console.log(`Menu ${m.handle}: ${m.items.map((i) => i.title).join(', ')}\n   -> ${items.map((i) => i.title).join(', ')}`);
    if (APPLY) check('menuUpdate', (await gql('mutation($id:ID!,$t:String!,$h:String!,$i:[MenuItemUpdateInput!]!){ menuUpdate(id:$id, title:$t, handle:$h, items:$i){ userErrors{ message } } }', { id: m.id, t: m.title, h: m.handle, i: items })).menuUpdate);
  }
  console.log(APPLY ? '\nDone.' : '\nDry run complete. Nothing was changed.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
