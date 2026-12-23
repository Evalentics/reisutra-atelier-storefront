#!/usr/bin/env node
// Create "Kids' Tractor Embroidered T-Shirt": Color (White, Black, Navy, Orange) x Size (0-2 to
// 11-12 years) = 44 variants, 599 (was 749), SKUs RS-KDT-TRACT-<COLOUR>-<AGE>Y. Orange is
// inventory-tracked with no stock, so it shows as sold out. Category, vendor, type, tax, weight,
// fabric/size metafields, and sales channels are copied from the Dachshund kids tee.
// Photos come from reisutra-media/products/Kids/Tractor.
//   node tools/create-kids-tractor.js             dry run
//   node tools/create-kids-tractor.js --create    create as DRAFT (uploads the photos)
//   node tools/create-kids-tractor.js --go-live   ACTIVE + published to the Dachshund tee's channels
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const CREATE = process.argv.includes('--create');
const GO_LIVE = process.argv.includes('--go-live');
const REF = 'kids-dachshund-embroidered-t-shirt';
const HANDLE = 'kids-tractor-embroidered-t-shirt';
const TITLE = "Kids' Tractor Embroidered T-Shirt";
const IMG_DIR = path.join(__dirname, '..', '..', 'reisutra-media', 'products', 'Kids', 'Tractor');
const AGES = ['0-2', '2-3', '3-4', '4-5', '5-6', '6-7', '7-8', '8-9', '9-10', '10-11', '11-12'];
// [option value, SKU code, sold out]
const COLOURS = [['White', 'WHT', false], ['Black', 'BLK', false], ['Navy', 'NVY', false], ['Orange', 'ORG', true]];
const ALT_TEE = 'kids T-shirt with an embroidered green tractor with yellow wheels';
const ALT_CLOSE = 'kids T-shirt with an embroidered green tractor, with a close-up of the stitching';
// Gallery order; the first photo of each colour is its variant image.
const PHOTOS = [
  ['image.jpeg', 'White', `White ${ALT_TEE}`],
  ['image(5).jpeg', 'White', `White ${ALT_CLOSE}`],
  ['image(3).jpeg', 'Black', `Black ${ALT_TEE}`],
  ['image(1).jpeg', 'Black', `Black ${ALT_CLOSE}`],
  ['image(4).jpeg', 'Navy', `Navy ${ALT_TEE}`],
  ['image(6).jpeg', 'Navy', `Navy ${ALT_CLOSE}`],
  ['image(2).jpeg', 'Orange', `Orange ${ALT_TEE}`],
];
const INTRO = 'A bright green tractor with big yellow wheels, embroidered on a soft cotton tee. Made for little farmers and tractor fans.';
const EMBROIDERY = 'A green tractor with a blue cab window and yellow wheels, at the centre of the chest.';
const FABRIC = '180 GSM 100% cotton. Soft and easy to wear.';
const FIT = "Kids' regular fit, from 0-2 to 11-12 years. See the size guide for measurements.";
const STYLE = 'Pair it with denim shorts or joggers. A fun gift for little ones who love tractors.';
const SEO = {
  title: "Kids' Tractor Embroidered Tee | Reisutra",
  description: "Kids' tractor embroidered T-shirt in 180 GSM cotton, ages 0-12. A bright green tractor in thread. Free shipping across India.",
};
const TAGS = ['180 GSM Cotton', 'Embroidered', 'Kids', 'Kids T-Shirt'];
const METAFIELDS = [['material', 'Cotton'], ['sleeve_length', 'Half sleeve'], ['embroidery_type', 'Embroidery'], ['custom_embroidery', 'No'], ['fit', 'Regular']]
  .map(([key, value]) => ({ namespace: 'custom', key, type: 'single_line_text_field', value }));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DESCRIPTION = [
  `<p>${esc(INTRO)}</p>`,
  '<h3>Highlights</h3>',
  '<ul>' + [['Embroidery', EMBROIDERY], ['Fabric', FABRIC], ['Fit', FIT]].map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('') + '</ul>',
  '<h3>Style it</h3>',
  `<p>${esc(STYLE)}</p>`,
].join('\n');

let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 600));
  return body.data;
}
const check = (n, r) => { if (r.userErrors && r.userErrors.length) throw new Error(`${n}: ${r.userErrors.map((e) => `${(e.field || []).join('.')} ${e.message}`).join('; ')}`); return r; };
async function stage(file) {
  const buf = fs.readFileSync(file);
  const name = `reisutra-kids-tractor-${path.basename(file).replace(/[()]/g, '')}`;
  const target = check('stagedUploadsCreate', (await gql(
    'mutation($i:[StagedUploadInput!]!){ stagedUploadsCreate(input:$i){ stagedTargets{ url resourceUrl parameters{ name value } } userErrors{ field message } } }',
    { i: [{ filename: name, mimeType: 'image/jpeg', httpMethod: 'POST', resource: 'IMAGE', fileSize: String(buf.length) }] },
  )).stagedUploadsCreate).stagedTargets[0];
  const form = new FormData();
  for (const p of target.parameters) form.append(p.name, p.value);
  form.append('file', new Blob([buf], { type: 'image/jpeg' }), name);
  const up = await fetch(target.url, { method: 'POST', body: form });
  if (!up.ok) throw new Error(`Upload of ${name} failed: HTTP ${up.status}`);
  return target.resourceUrl;
}

(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  console.log(`${CREATE ? 'CREATE (draft)' : GO_LIVE ? 'GO LIVE' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);
  const ref = (await gql(`query($h:String!){ productByHandle(handle:$h){ vendor productType category{ id name }
    resourcePublications(first:20){ nodes{ isPublished publication{ id name } } }
    metafields(first:20, namespace:"shopify"){ nodes{ namespace key type value } }
    variants(first:1){ nodes{ taxable inventoryItem{ measurement{ weight{ unit value } } } } } } }`, { h: REF })).productByHandle;
  if (!ref) throw new Error(`${REF} not found`);
  const pubs = ref.resourcePublications.nodes.filter((n) => n.isPublished).map((n) => n.publication);
  const existing = (await gql('query($h:String!){ productByHandle(handle:$h){ id status } }', { h: HANDLE })).productByHandle;

  if (GO_LIVE) {
    if (!existing) throw new Error(`${HANDLE} not created yet; run --create first`);
    if (existing.status !== 'ACTIVE') check('productUpdate', (await gql('mutation($p:ProductUpdateInput!){ productUpdate(product:$p){ userErrors{ field message } } }', { p: { id: existing.id, status: 'ACTIVE' } })).productUpdate);
    check('publishablePublish', (await gql('mutation($id:ID!,$i:[PublicationInput!]!){ publishablePublish(id:$id, input:$i){ userErrors{ field message } } }', { id: existing.id, i: pubs.map((x) => ({ publicationId: x.id })) })).publishablePublish);
    console.log(`live: ${HANDLE} on ${pubs.map((p) => p.name).join(', ')}`);
    return;
  }

  const refVariant = ref.variants.nodes[0];
  const weight = refVariant.inventoryItem.measurement?.weight;
  const categoryMeta = ref.metafields.nodes.filter((m) => ['fabric', 'size'].includes(m.key)).map((m) => ({ namespace: m.namespace, key: m.key, type: m.type, value: m.value }));
  const sources = {};
  for (const [file] of PHOTOS) {
    const full = path.join(IMG_DIR, file);
    if (!fs.existsSync(full)) throw new Error(`Missing photo ${full}`);
    sources[file] = CREATE && !existing ? await stage(full) : `(staged) ${file}`;
  }
  const files = PHOTOS.map(([file, , alt]) => ({ originalSource: sources[file], alt, contentType: 'IMAGE' }));
  const variants = [];
  for (const [colour, cc, soldOut] of COLOURS) {
    const [file, , alt] = PHOTOS.find((p) => p[1] === colour);
    for (const age of AGES) {
      variants.push({
        optionValues: [{ optionName: 'Color', name: colour }, { optionName: 'Size', name: `${age} years` }],
        price: '599.00', compareAtPrice: '749.00', sku: `RS-KDT-TRACT-${cc}-${age.replace('-', '')}Y`,
        inventoryPolicy: 'DENY', taxable: refVariant.taxable,
        inventoryItem: { tracked: soldOut, ...(weight && weight.value ? { measurement: { weight } } : {}) },
        file: { originalSource: sources[file], alt, contentType: 'IMAGE' },
      });
    }
  }
  const input = {
    title: TITLE, handle: HANDLE, status: 'DRAFT', vendor: ref.vendor, productType: ref.productType,
    ...(ref.category ? { category: ref.category.id } : {}),
    descriptionHtml: DESCRIPTION, seo: SEO, tags: TAGS, metafields: [...METAFIELDS, ...categoryMeta], files,
    productOptions: [{ name: 'Color', values: COLOURS.map(([c]) => ({ name: c })) }, { name: 'Size', values: AGES.map((a) => ({ name: `${a} years` })) }],
    variants,
  };
  const colourWords = /\b(white|black|navy|orange)\b/i;
  if (colourWords.test(TITLE) || colourWords.test(DESCRIPTION) || colourWords.test(SEO.title) || colourWords.test(SEO.description)) throw new Error('Colour word in title, description, or SEO');
  console.log(`${TITLE}\n${HANDLE} | vendor ${ref.vendor} | type ${ref.productType} | category ${ref.category ? ref.category.name : 'none'}`);
  console.log(`Variants: ${variants.length}, SKUs ${variants[0].sku} .. ${variants[variants.length - 1].sku}; sold out: ${COLOURS.filter((c) => c[2]).map((c) => c[0]).join(', ')}`);
  console.log(`Photos: ${PHOTOS.map((p) => p[0]).join(', ')}\nSEO: ${SEO.title} | ${SEO.description} (${SEO.description.length} chars)\nChannels on go-live: ${pubs.map((p) => p.name).join(', ')}`);
  if (existing) { console.log(`\nEXISTS [${existing.status}], nothing created.`); return; }
  if (!CREATE) { console.log('\nDry run complete.'); return; }
  const r = check('productSet', (await gql(
    'mutation($i:ProductSetInput!){ productSet(input:$i, synchronous:true){ product{ id handle status variantsCount{ count } media(first:10){ nodes{ id } } } userErrors{ field message } } }',
    { i: input },
  )).productSet);
  const p = r.product;
  console.log(`\nCreated ${p.handle} [${p.status}], ${p.variantsCount.count} variants, ${p.media.nodes.length} photos.`);
  console.log(`Admin: https://admin.shopify.com/store/${STORE.split('.')[0]}/products/${p.id.split('/').pop()}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
