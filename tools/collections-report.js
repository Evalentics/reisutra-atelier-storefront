#!/usr/bin/env node
// Read-only: list collections (type, products, publish state, template) and every menu with its
// items, so navigation changes can be planned.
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
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  const c = await gql(`{ collections(first:100){ nodes{ handle title templateSuffix productsCount{ count }
    ruleSet{ appliedDisjunctively rules{ column relation condition } } resourcePublicationsCount{ count } } } }`);
  console.log('COLLECTIONS');
  for (const x of c.collections.nodes) {
    const rules = x.ruleSet ? `smart: ${x.ruleSet.rules.map((r) => `${r.column} ${r.relation} ${r.condition}`).join(x.ruleSet.appliedDisjunctively ? ' OR ' : ' AND ')}` : 'manual';
    console.log(`  ${x.handle} "${x.title}" products=${x.productsCount.count} channels=${x.resourcePublicationsCount.count} template=${x.templateSuffix || 'default'} ${rules}`);
  }
  const m = await gql(`{ menus(first:20){ nodes{ handle title items{ title type url items{ title type url items{ title url } } } } } }`);
  console.log('\nMENUS');
  const print = (items, depth) => items.forEach((i) => { console.log(`${'  '.repeat(depth)}- ${i.title} [${i.type || ''}] ${i.url || ''}`); if (i.items) print(i.items, depth + 1); });
  for (const menu of m.menus.nodes) { console.log(`  ${menu.handle} "${menu.title}"`); print(menu.items, 2); }
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
