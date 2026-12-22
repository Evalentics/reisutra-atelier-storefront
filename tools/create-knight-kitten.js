#!/usr/bin/env node
// Create the Knight and Kitten product as a DRAFT: Style (Men - Knight, Women - Kitten Knight,
// Couple) x Color (Off White, Black) x Size (2XS-2XL). Single tees 1299 (was 1499), couple set
// 2499 (was 2999). Couple variants carry his colour and size; her colour and size come from the
// theme's couple options block as order notes. Uploads images to Files first.
//   node tools/create-knight-kitten.js            dry run
//   node tools/create-knight-kitten.js --apply    create the draft
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');
const IMG_DIR = path.join(__dirname, '..', '..', 'reisutra-media', 'Knight-And-Cat', 'upload');
const HANDLE = 'knight-and-kitten-embroidered-oversized-t-shirt';
const SIZES = ['2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL'];
const COLOURS = [['Off White', 'OWH', 'off-white'], ['Black', 'BLK', 'black']];
const STYLES = [
  ['Men - Knight', 'KNIGHT', 'knight', '1299.00', '1499.00'],
  ['Women - Kitten Knight', 'KITTEN', 'kitten', '1299.00', '1499.00'],
  ['Couple', 'KNKTCPL', 'couple', '2499.00', '2999.00'],
];
const ALT = {
  'knight-off-white': 'Off-white oversized T-shirt with a knight in silver armour and torn cape embroidered on the left chest',
  'knight-black': 'Black oversized T-shirt with a knight in silver armour holding a long sword, embroidered on the left chest',
  'kitten-off-white': 'Off-white oversized T-shirt with a kitten knight in armour and a cream cape embroidered on the left chest',
  'kitten-black': 'Black oversized T-shirt with a kitten knight with a pink bow, armour, and sword embroidered on the left chest',
  'couple-off-white': 'Couple set: off-white Knight T-shirt and off-white Kitten Knight T-shirt side by side',
  'couple-black': 'Couple set: black Knight T-shirt and black Kitten Knight T-shirt side by side',
};
const ORDER = ['knight-off-white', 'kitten-off-white', 'couple-off-white', 'knight-black', 'kitten-black', 'couple-black'];
const D = require('../docs/product-content.json').defaults;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DESCRIPTION = [
  `<p>${esc('Two knights, one quest. A noble knight in shining armour and a brave little kitten knight with a pink bow, each embroidered on the left chest. Wear one, or get both as a matching couple set.')}</p>`,
  '<h3>Choose your style</h3>',
  '<ul><li><strong>Men:</strong> the Knight tee.</li><li><strong>Women:</strong> the Kitten Knight tee.</li>' +
    `<li><strong>Couple:</strong> ${esc('both tees as a set. Choose his colour and size, then her colour and size. Mixing colours is welcome.')}</li></ul>`,
  '<h3>Highlights</h3>',
  '<ul>' + [
    ['Embroidery', 'A knight in silver armour with a long sword and torn cape, and a kitten knight in armour with a cream cape on a patch of grass. Left chest.'],
    ['Fabric', D.fabric],
    ['Fit', D.fit.OVT],
    ['Finish', D.finish],
  ].map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('') + '</ul>',
  '<h3>Style it</h3>',
  `<p>${esc("Wear it with relaxed jeans or cargos. A thoughtful gift for couples, anniversaries, and Valentine's Day.")}</p>`,
].join('\n');
const SEO = {
  title: 'Knight and Kitten Embroidered Tee | Reisutra',
  description: 'Knight and kitten knight embroidered oversized T-shirts in 240 GSM French terry cotton. Buy one or the couple set. Free shipping across India.',
};
const TAGS = ['240 GSM French Terry Cotton', 'Embroidered', 'Men', 'Women', 'Oversized T-Shirt', 'Unisex', 'Fresh Off the Loom', 'Couple'];
const METAFIELDS = [['material', 'French terry cotton'], ['sleeve_length', 'Half sleeve'], ['embroidery_type', 'Embroidery'], ['custom_embroidery', 'No'], ['fit', 'Oversized']]
  .map(([key, value]) => ({ namespace: 'custom', key, type: 'single_line_text_field', value }));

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
async function stage(file) {
  const buf = fs.readFileSync(file);
  const name = path.basename(file);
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
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);
  const existing = (await gql('query($h:String!){ productByHandle(handle:$h){ id status } }', { h: HANDLE })).productByHandle;
  if (existing) throw new Error(`Product ${HANDLE} already exists (${existing.status}).`);
  const ref = (await gql('{ productByHandle(handle:"naruto-ramen-embroidered-oversized-t-shirt"){ vendor variants(first:1){ nodes{ taxable inventoryItem{ measurement{ weight{ unit value } } } } } } }')).productByHandle;
  const refVariant = ref.variants.nodes[0];

  const sources = {};
  for (const key of ORDER) {
    const file = path.join(IMG_DIR, `reisutra-knight-kitten-${key}.jpg`);
    if (!fs.existsSync(file)) throw new Error(`Missing image ${file}`);
    sources[key] = APPLY ? await stage(file) : `(staged) ${path.basename(file)}`;
  }
  const files = ORDER.map((k) => ({ originalSource: sources[k], alt: ALT[k], contentType: 'IMAGE' }));
  const variants = [];
  for (const [style, code, imgKey, price, compareAt] of STYLES) {
    for (const [colour, cc, ck] of COLOURS) {
      for (const size of SIZES) {
        const key = `${imgKey}-${ck}`;
        variants.push({
          optionValues: [{ optionName: 'Style', name: style }, { optionName: 'Color', name: colour }, { optionName: 'Size', name: size }],
          price, compareAtPrice: compareAt, sku: `RS-OVT-${code}-${cc}-${size}`,
          inventoryPolicy: 'DENY', taxable: refVariant.taxable,
          inventoryItem: { tracked: false, ...(refVariant.inventoryItem.measurement?.weight?.value ? { measurement: { weight: refVariant.inventoryItem.measurement.weight } } : {}) },
          file: { originalSource: sources[key], alt: ALT[key], contentType: 'IMAGE' },
        });
      }
    }
  }
  const input = {
    title: 'Knight and Kitten Embroidered Oversized T-Shirt', handle: HANDLE, status: 'DRAFT', vendor: ref.vendor,
    productType: 'T-Shirt', descriptionHtml: DESCRIPTION, seo: SEO, tags: TAGS, metafields: METAFIELDS, files,
    productOptions: [
      { name: 'Style', values: STYLES.map(([s]) => ({ name: s })) },
      { name: 'Color', values: COLOURS.map(([c]) => ({ name: c })) },
      { name: 'Size', values: SIZES.map((s) => ({ name: s })) },
    ],
    variants,
  };
  console.log(`Title: ${input.title}\nHandle: ${HANDLE}\nVendor: ${input.vendor}, type ${input.productType}, status DRAFT`);
  console.log(`Images: ${ORDER.join(', ')}\nVariants: ${variants.length} (${STYLES.map(([s, , , p, c]) => `${s} ${p} was ${c}`).join('; ')})`);
  console.log(`SKU examples: ${variants[0].sku}, ${variants[14].sku}, ${variants[41].sku}\nTags: ${TAGS.join(', ')}\nSEO: ${SEO.title} | ${SEO.description} (${SEO.description.length} chars)`);
  if (!APPLY) { console.log('\nDry run complete. Nothing was changed.'); return; }
  const r = check('productSet', (await gql(
    'mutation($i:ProductSetInput!){ productSet(input:$i, synchronous:true){ product{ id handle status variantsCount{ count } media(first:10){ nodes{ status } } } userErrors{ field message } } }',
    { i: input },
  )).productSet);
  const p = r.product;
  console.log(`\nCreated ${p.handle} [${p.status}], ${p.variantsCount.count} variants, ${p.media.nodes.length} images.`);
  console.log(`Admin: https://admin.shopify.com/store/${STORE.split('.')[0]}/products/${p.id.split('/').pop()}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
