#!/usr/bin/env node
// v2.4 filter data. Creates product metafield definitions for the storefront filters and
// sets each product's values from docs/product-content.json. Values go live immediately,
// and filters appear only after they're added in Search & Discovery (see docs/MANUAL-TASKS.md).
//
//   node tools/filter-metafields-2.4.js            dry run (prints the value table)
//   node tools/filter-metafields-2.4.js --apply    create definitions and set values
//
// Colour and price filters need no metafields: they come from the Color option and prices.
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');
const content = require(path.join(__dirname, '..', 'docs', 'product-content.json'));

// Filter name -> metafield definition. Choices keep values consistent across products.
const DEFS = [
  { key: 'material', name: 'Material', choices: ['French terry cotton', 'Cotton'] },
  { key: 'sleeve_length', name: 'Sleeve length', choices: ['Half sleeve', 'Full sleeve'] },
  { key: 'embroidery_type', name: 'Embroidery type', choices: ['Embroidery', 'Cross-stitch', 'Appliqué'] },
  { key: 'custom_embroidery', name: 'Custom embroidery', choices: ['Yes', 'No'] },
  { key: 'fit', name: 'Fit', choices: ['Oversized', 'Regular'] },
];
const NAMESPACE = 'custom';

// Derive values from a product-content entry. Returns { values, notes }.
// Values left out are not set (for example the custom-embroidery product offers every fit).
function derive(p) {
  const values = {};
  const notes = [];
  if (p.type === 'CUS') {
    values.custom_embroidery = 'Yes';
    values.embroidery_type = 'Embroidery';
    notes.push('custom product: fit, sleeve, and material left unset (customer chooses)');
    return { values, notes };
  }
  const fabric = p.fabric || content.defaults.fabric;
  values.material = /french terry/i.test(fabric) ? 'French terry cotton' : 'Cotton';
  if (!p.fabric && p.type === 'KDT') notes.push('kids product without its own fabric: uses the 240 GSM default, please confirm');
  values.sleeve_length = 'Half sleeve';
  const technique = String(p.technique || 'Embroidered');
  values.embroidery_type = /cross/i.test(technique) ? 'Cross-stitch' : /appliq/i.test(technique) ? 'Appliqué' : 'Embroidery';
  values.custom_embroidery = p.personalised ? 'Yes' : 'No';
  if (p.type === 'OVT') values.fit = 'Oversized';
  else if (p.type === 'KDT') values.fit = 'Regular';
  else if (p.type === 'HST') {
    values.fit = 'Oversized';
    notes.push('half-sleeve tee has a relaxed, dropped-shoulder fit: set to Oversized, please confirm');
  }
  return { values, notes };
}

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
  if (!String(body.scope || '').split(',').map((s) => s.trim()).includes('write_products')) throw new Error('Missing scope write_products');
  return body.access_token;
}
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 400));
  return body.data;
}

(async () => {
  TOKEN = await token();
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);

  // Definitions
  const existing = (await gql(`{ metafieldDefinitions(first:100, ownerType:PRODUCT){ nodes{ namespace key name type{ name } } } }`)).metafieldDefinitions.nodes;
  for (const d of DEFS) {
    const found = existing.find((e) => e.namespace === NAMESPACE && e.key === d.key);
    if (found) {
      console.log(`Definition ${NAMESPACE}.${d.key}: exists (${found.type.name}), not changed`);
      continue;
    }
    console.log(`Definition ${NAMESPACE}.${d.key}: create "${d.name}", single line text, choices ${d.choices.join(' / ')}`);
    if (APPLY) {
      const def = {
        name: d.name, namespace: NAMESPACE, key: d.key, ownerType: 'PRODUCT', type: 'single_line_text_field',
        validations: [{ name: 'choices', value: JSON.stringify(d.choices) }],
        access: { storefront: 'PUBLIC_READ' },
      };
      const r = (await gql(`mutation($d:MetafieldDefinitionInput!){ metafieldDefinitionCreate(definition:$d){ createdDefinition{ key } userErrors{ field message } } }`, { d: def })).metafieldDefinitionCreate;
      if (r.userErrors.length) throw new Error(`metafieldDefinitionCreate ${d.key}: ${r.userErrors.map((e) => e.message).join('; ')}`);
      console.log('   created');
    }
  }

  // Products
  const products = [];
  let after = null;
  for (;;) {
    const d = await gql(`query($after:String){ products(first:100, after:$after){ pageInfo{ hasNextPage endCursor } nodes{ id handle status options{ name values } } } }`, { after });
    products.push(...d.products.nodes);
    if (!d.products.pageInfo.hasNextPage) break;
    after = d.products.pageInfo.endCursor;
  }
  const byHandle = new Map(content.products.map((p) => [p.handle, p]));
  const header = ['product', ...DEFS.map((d) => d.key), 'colours'];
  console.log(`\n${header.join(' | ')}`);
  const sets = [];
  const skipped = [];
  const allNotes = [];
  for (const prod of products) {
    const entry = byHandle.get(prod.handle);
    const colour = prod.options.find((o) => /colou?r/i.test(o.name));
    if (!entry) { skipped.push(`${prod.handle} [${prod.status}]`); continue; }
    const { values, notes } = derive(entry);
    notes.forEach((n) => allNotes.push(`${prod.handle}: ${n}`));
    console.log([prod.handle, ...DEFS.map((d) => values[d.key] || '-'), colour ? colour.values.length : 'no Color option'].join(' | '));
    for (const d of DEFS) {
      if (values[d.key]) sets.push({ ownerId: prod.id, namespace: NAMESPACE, key: d.key, type: 'single_line_text_field', value: values[d.key] });
    }
  }
  // Filter usefulness: the theme hides a filter with fewer than two values.
  console.log('\nValues per filter (a filter with one value stays hidden):');
  for (const d of DEFS) {
    const counts = {};
    sets.filter((s) => s.key === d.key).forEach((s) => { counts[s.value] = (counts[s.value] || 0) + 1; });
    console.log(`  ${d.name}: ${Object.entries(counts).map(([v, n]) => `${v} ${n}`).join(', ') || 'none'}`);
  }
  if (allNotes.length) console.log(`\nPlease confirm:\n  ${allNotes.join('\n  ')}`);
  if (skipped.length) console.log(`\nNot in docs/product-content.json, left unset:\n  ${skipped.join('\n  ')}`);

  console.log(`\n${sets.length} metafield values ${APPLY ? 'to set now' : 'would be set'}.`);
  if (APPLY) {
    for (let i = 0; i < sets.length; i += 25) {
      const r = (await gql(`mutation($m:[MetafieldsSetInput!]!){ metafieldsSet(metafields:$m){ metafields{ key } userErrors{ field message } } }`, { m: sets.slice(i, i + 25) })).metafieldsSet;
      if (r.userErrors.length) throw new Error(`metafieldsSet: ${r.userErrors.map((e) => e.message).join('; ')}`);
    }
    console.log('Done.');
  } else {
    console.log('Dry run complete. Nothing was changed.');
  }
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
