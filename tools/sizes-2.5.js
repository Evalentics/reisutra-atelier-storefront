#!/usr/bin/env node
// v2.5 sizes on adult tees: add 2XS and rename XXL to 2XL. Goes live immediately.
// Applies to ACTIVE products whose Size option is exactly XS, S, M, L, XL, XXL.
//   1. Rename the Size value XXL -> 2XL (variants, stock, and orders keep working).
//   2. SKUs ending in -XXL -> -2XL.
//   3. Add a 2XS variant per colour, copied from that colour's XS variant
//      (price, compare-at price, stock setting, sell-when-sold-out, weight, image, tax),
//      SKU ...-2XS.
//   4. Put 2XS first in the size list.
//   5. Custom embroidery product description: "Adult sizes XS to XXL" -> "Adult sizes 2XS to 2XL".
//
//   node tools/sizes-2.5.js                       dry run
//   node tools/sizes-2.5.js --only <handle>       limit to one product (dry run or apply)
//   node tools/sizes-2.5.js --apply               apply
// Undo: tools/size-report.js shows the state; the new 2XS variants can be deleted in the admin
// and 2XL renamed back. A JSON backup of every changed product is written before applying.
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');
const onlyIdx = process.argv.indexOf('--only');
const ONLY = onlyIdx > 0 ? process.argv[onlyIdx + 1] : null;
const EXPECTED = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const NEW_ORDER = ['2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL'];
const CUSTOM_FROM = 'Adult sizes XS to XXL';
const CUSTOM_TO = 'Adult sizes 2XS to 2XL';

let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 600));
  return body.data;
}
const check = (name, r) => {
  if (r.userErrors && r.userErrors.length) throw new Error(`${name}: ${r.userErrors.map((e) => `${(e.field || []).join('.')} ${e.message}`).join('; ')}`);
  return r;
};
const PRODUCT_FIELDS = `id handle status descriptionHtml
  options{ id name position optionValues{ id name } }
  variants(first:100){ nodes{ id sku price compareAtPrice inventoryPolicy taxable
    selectedOptions{ name value }
    media(first:1){ nodes{ id } }
    inventoryItem{ tracked measurement{ weight{ unit value } } } } }`;

(async () => {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) throw new Error('Set SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in the environment.');
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })).json();
  if (!t.access_token) throw new Error('Token request failed');
  TOKEN = t.access_token;
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}${ONLY ? `, only ${ONLY}` : ''}\n`);

  const products = (await gql(`{ products(first:100){ nodes{ ${PRODUCT_FIELDS} } } }`)).products.nodes;
  const targets = products.filter((p) => {
    if (p.status !== 'ACTIVE' || (ONLY && p.handle !== ONLY)) return false;
    const size = p.options.find((o) => o.name === 'Size');
    return size && size.optionValues.map((v) => v.name).join() === EXPECTED.join();
  });
  const skipped = products.filter((p) => p.status === 'ACTIVE' && !targets.includes(p) && p.options.some((o) => o.name === 'Size') && (!ONLY || p.handle === ONLY));
  if (APPLY && targets.length) {
    const file = path.join(__dirname, '..', 'docs', `sizes-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(file, JSON.stringify(targets, null, 2) + '\n', 'utf8');
    console.log(`Backup: ${path.relative(process.cwd(), file)}\n`);
  }

  let created = 0;
  for (const p of targets) {
    const size = p.options.find((o) => o.name === 'Size');
    const others = p.options.filter((o) => o.name !== 'Size');
    const xxl = size.optionValues.find((v) => v.name === 'XXL');
    const variants = p.variants.nodes;
    const sizeOf = (v) => v.selectedOptions.find((o) => o.name === 'Size').value;
    const xs = variants.filter((v) => sizeOf(v) === 'XS');
    const skuUpdates = variants
      .filter((v) => sizeOf(v) === 'XXL' && v.sku && /-XXL$/.test(v.sku))
      .map((v) => ({ id: v.id, inventoryItem: { sku: v.sku.replace(/-XXL$/, '-2XL') } }));
    const newVariants = xs.map((v) => {
      const nv = {
        optionValues: v.selectedOptions.map((o) => ({ optionName: o.name, name: o.name === 'Size' ? '2XS' : o.value })),
        price: v.price,
        inventoryPolicy: v.inventoryPolicy,
        taxable: v.taxable,
        inventoryItem: { tracked: v.inventoryItem.tracked, sku: v.sku ? v.sku.replace(/-XS$/, '-2XS') : null },
      };
      if (v.compareAtPrice) nv.compareAtPrice = v.compareAtPrice;
      const w = v.inventoryItem.measurement && v.inventoryItem.measurement.weight;
      if (w && w.value) nv.inventoryItem.measurement = { weight: { unit: w.unit, value: w.value } };
      if (v.media.nodes[0]) nv.mediaId = v.media.nodes[0].id;
      if (v.inventoryItem.tracked) throw new Error(`${p.handle}: an XS variant tracks stock; this script expects untracked XS variants.`);
      return nv;
    });
    console.log(`${p.handle}: rename XXL -> 2XL, ${skuUpdates.length} SKUs -> -2XL, add ${newVariants.length} x 2XS (${newVariants.map((v) => `${v.inventoryItem.sku} ${v.price}${v.inventoryPolicy === 'CONTINUE' ? ' sell-when-out' : ''}`).join(', ')})`);
    created += newVariants.length;
    if (!APPLY) continue;

    check('productOptionUpdate', (await gql(
      `mutation($pid:ID!,$o:OptionUpdateInput!,$u:[OptionValueUpdateInput!]){ productOptionUpdate(productId:$pid, option:$o, optionValuesToUpdate:$u){ userErrors{ field message } } }`,
      { pid: p.id, o: { id: size.id }, u: [{ id: xxl.id, name: '2XL' }] },
    )).productOptionUpdate);
    if (skuUpdates.length) {
      check('productVariantsBulkUpdate', (await gql(
        `mutation($pid:ID!,$v:[ProductVariantsBulkInput!]!){ productVariantsBulkUpdate(productId:$pid, variants:$v){ userErrors{ field message } } }`,
        { pid: p.id, v: skuUpdates },
      )).productVariantsBulkUpdate);
    }
    check('productVariantsBulkCreate', (await gql(
      `mutation($pid:ID!,$v:[ProductVariantsBulkInput!]!){ productVariantsBulkCreate(productId:$pid, variants:$v){ productVariants{ id sku } userErrors{ field message } } }`,
      { pid: p.id, v: newVariants },
    )).productVariantsBulkCreate);
    const order = [
      ...others.map((o) => ({ id: o.id, values: o.optionValues.map((v) => ({ name: v.name })) })),
      { id: size.id, values: NEW_ORDER.map((name) => ({ name })) },
    ].sort((a, b) => p.options.find((o) => o.id === a.id).position - p.options.find((o) => o.id === b.id).position);
    check('productOptionsReorder', (await gql(
      `mutation($pid:ID!,$o:[OptionReorderInput!]!){ productOptionsReorder(productId:$pid, options:$o){ userErrors{ field message } } }`,
      { pid: p.id, o: order },
    )).productOptionsReorder);
    console.log('   saved');
  }

  // Custom embroidery product description
  const custom = products.find((p) => p.handle === 'custom-embroidery');
  if (custom && (!ONLY || ONLY === custom.handle)) {
    const n = custom.descriptionHtml.split(CUSTOM_FROM).length - 1;
    console.log(`custom-embroidery description: "${CUSTOM_FROM}" found ${n} time(s)${n ? ` -> "${CUSTOM_TO}"` : ''}`);
    if (APPLY && n) {
      check('productUpdate', (await gql(
        `mutation($p:ProductUpdateInput!){ productUpdate(product:$p){ userErrors{ field message } } }`,
        { p: { id: custom.id, descriptionHtml: custom.descriptionHtml.split(CUSTOM_FROM).join(CUSTOM_TO) } },
      )).productUpdate);
      console.log('   saved');
    }
  }

  console.log(`\n${targets.length} products, ${created} new 2XS variants ${APPLY ? 'created' : 'would be created'}.`);
  if (skipped.length) console.log(`Active products with a different Size set, not changed: ${skipped.map((p) => p.handle).join(', ')}`);
  console.log(APPLY ? 'Done.' : 'Dry run complete. Nothing was changed.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
