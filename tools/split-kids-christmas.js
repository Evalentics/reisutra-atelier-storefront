#!/usr/bin/env node
// Split "Kids' Christmas Embroidered T-Shirt" (6 designs x 11 ages) into six products, one per
// design, with no "Christmas" wording. Price 599 (was 749), one colour per design, ages in order,
// SKUs RS-KDT-<DESIGN>-<COLOUR>-<AGE>, same photo, category, metafields, and sales channels.
//   node tools/split-kids-christmas.js             dry run
//   node tools/split-kids-christmas.js --create    create the six products as DRAFT
//   node tools/split-kids-christmas.js --go-live   six products ACTIVE + published to the old
//                                                  product's channels; old product ARCHIVED;
//                                                  redirect /products/kids-christmas-t-shirt -> /collections/kids
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const OLD = 'kids-christmas-t-shirt';
const CREATE = process.argv.includes('--create');
const GO_LIVE = process.argv.includes('--go-live');
const AGES = ['0-2', '2-3', '3-4', '4-5', '5-6', '6-7', '7-8', '8-9', '9-10', '10-11', '11-12'];
const FABRIC = '180 GSM 100% cotton. Soft and easy to wear.';
const FIT = "Kids' regular fit, from 0-2 to 11-12 years. See the size guide for measurements.";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// design option value on the old product -> new product
const DESIGNS = [
  {
    from: 'Dog', code: 'DACHS', colour: ['White', 'WHT'],
    title: "Kids' Dachshund Embroidered T-Shirt", handle: 'kids-dachshund-embroidered-t-shirt',
    intro: 'A happy little dachshund in a cosy hat and scarf, embroidered on a soft cotton tee. Made for dog lovers of every size.',
    embroidery: 'A dachshund in a red hat and scarf with holly leaves, at the centre of the chest.',
    style: 'Pair it with denim shorts or joggers. A sweet gift for little dog lovers.',
    alt: 'White kids T-shirt with an embroidered dachshund in a red hat and scarf',
    seo: "Kids' dachshund embroidered T-shirt in 180 GSM cotton, ages 0-12. Soft, colourful threadwork. Free shipping across India.",
  },
  {
    from: 'Car', code: 'CARTRIP', colour: ['Red', 'RED'],
    title: "Kids' Road Trip Car Embroidered T-Shirt", handle: 'kids-road-trip-car-embroidered-t-shirt',
    intro: 'A little pink car with a tree on its roof and a bow on top, embroidered on a soft cotton tee. Ready for every road trip and playdate.',
    embroidery: 'A pink car carrying a green tree tied with a pink bow, at the centre of the chest.',
    style: 'Wear it with jeans or shorts. A cheerful gift for little drivers.',
    alt: 'Red kids T-shirt with an embroidered pink car carrying a tree with a pink bow',
    seo: "Kids' road trip car embroidered T-shirt in 180 GSM cotton, ages 0-12. Bright, playful threadwork. Free shipping across India.",
  },
  {
    from: 'Toys', code: 'TOYROW', colour: ['Red', 'RED'],
    title: "Kids' Toy Parade Embroidered T-Shirt", handle: 'kids-toy-parade-embroidered-t-shirt',
    intro: 'A parade of classic toys, a little train, Santa, a toy soldier, and a rocking horse, embroidered in a row on a soft cotton tee.',
    embroidery: 'Four classic toys in a row across the chest: a train, Santa, a toy soldier, and a rocking horse.',
    style: 'Pair it with jeans, shorts, or a favourite layer. A fun gift for toy lovers.',
    alt: 'Red kids T-shirt with an embroidered row of toys: a train, Santa, a toy soldier, and a rocking horse',
    seo: "Kids' toy parade embroidered T-shirt in 180 GSM cotton, ages 0-12. A train, soldier, and rocking horse in thread. Free shipping across India.",
  },
  {
    from: 'Pooh', code: 'POOH', colour: ['Black', 'BLK'],
    title: "Kids' Winnie the Pooh Embroidered T-Shirt", handle: 'kids-winnie-the-pooh-embroidered-t-shirt',
    intro: 'Pooh and Piglet on a snowy adventure, carrying a tree between them, embroidered in warm colours on a soft cotton tee.',
    embroidery: 'Winnie the Pooh in a red hat and scarf with Piglet, carrying a green tree through the snow.',
    style: 'Wear it with jeans or joggers. A lovely gift for Pooh fans.',
    alt: 'Black kids T-shirt with embroidered Winnie the Pooh and Piglet carrying a tree in the snow',
    seo: "Kids' Winnie the Pooh embroidered T-shirt in 180 GSM cotton, ages 0-12. Pooh and Piglet in colourful thread. Free shipping across India.",
  },
  {
    from: 'Teddy', code: 'TEDDY', colour: ['White', 'WHT'],
    title: "Kids' Teddy Bear and Stars Embroidered T-Shirt", handle: 'kids-teddy-bear-stars-embroidered-t-shirt',
    intro: 'A sweet teddy bear in a cosy hat with a red bow, circled by little stars, embroidered on a soft cotton tee.',
    embroidery: 'A brown teddy bear in a red hat with a red bow, surrounded by stars and holly leaves.',
    style: 'Pair it with shorts or soft joggers. A gentle gift for little ones.',
    alt: 'White kids T-shirt with an embroidered teddy bear in a red hat, surrounded by stars and holly',
    seo: "Kids' teddy bear and stars embroidered T-shirt in 180 GSM cotton, ages 0-12. Soft, sweet threadwork. Free shipping across India.",
  },
  {
    from: 'Horse', code: 'RCKHRSE', colour: ['Black', 'BLK'],
    title: "Kids' Rocking Horse Embroidered T-Shirt", handle: 'kids-rocking-horse-embroidered-t-shirt',
    intro: 'A classic rocking horse with a red saddle, embroidered on a soft cotton tee. A timeless toy, stitched to last.',
    embroidery: 'A white rocking horse with a red saddle and blue mane, at the centre of the chest.',
    style: 'Wear it with jeans, shorts, or joggers. A classic gift for little riders.',
    alt: 'Black kids T-shirt with an embroidered white rocking horse with a red saddle',
    seo: "Kids' rocking horse embroidered T-shirt in 180 GSM cotton, ages 0-12. A classic toy in thread. Free shipping across India.",
  },
];
const TAGS = ['180 GSM Cotton', 'Embroidered', 'Kids', 'Kids T-Shirt'];
const METAFIELDS = [['material', 'Cotton'], ['sleeve_length', 'Half sleeve'], ['embroidery_type', 'Embroidery'], ['custom_embroidery', 'No'], ['fit', 'Regular']]
  .map(([key, value]) => ({ namespace: 'custom', key, type: 'single_line_text_field', value }));

let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 600));
  return body.data;
}
const check = (n, r) => { if (r.userErrors && r.userErrors.length) throw new Error(`${n}: ${r.userErrors.map((e) => `${(e.field || []).join('.')} ${e.message}`).join('; ')}`); return r; };
const description = (d) => [
  `<p>${esc(d.intro)}</p>`,
  '<h3>Highlights</h3>',
  '<ul>' + [['Embroidery', d.embroidery], ['Fabric', FABRIC], ['Fit', FIT]].map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('') + '</ul>',
  '<h3>Style it</h3>',
  `<p>${esc(d.style)}</p>`,
].join('\n');

(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  console.log(`${CREATE ? 'CREATE (drafts)' : GO_LIVE ? 'GO LIVE' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);
  const old = (await gql(`query($h:String!){ productByHandle(handle:$h){ id status vendor productType category{ id name }
    resourcePublications(first:20){ nodes{ isPublished publication{ id name } } }
    metafields(first:20, namespace:"shopify"){ nodes{ namespace key type value } }
    media(first:20){ nodes{ id ... on MediaImage{ image{ url } } } }
    variants(first:100){ nodes{ selectedOptions{ name value } taxable inventoryItem{ measurement{ weight{ unit value } } } media(first:1){ nodes{ id } } } } } }`, { h: OLD })).productByHandle;
  if (!old) throw new Error(`${OLD} not found`);
  const pubs = old.resourcePublications.nodes.filter((n) => n.isPublished).map((n) => n.publication);
  const refVariant = old.variants.nodes[0];
  const weight = refVariant.inventoryItem.measurement?.weight;
  // Category metafields: keep fabric and size; colour comes from the new Color option instead.
  const categoryMeta = old.metafields.nodes.filter((m) => ['fabric', 'size'].includes(m.key)).map((m) => ({ namespace: m.namespace, key: m.key, type: m.type, value: m.value }));
  console.log(`Old: ${OLD} [${old.status}], category ${old.category ? old.category.name : 'none'}, channels: ${pubs.map((p) => p.name).join(', ')}`);

  if (GO_LIVE) {
    for (const d of DESIGNS) {
      const p = (await gql('query($h:String!){ productByHandle(handle:$h){ id status } }', { h: d.handle })).productByHandle;
      if (!p) throw new Error(`${d.handle} not created yet; run --create first`);
      if (p.status !== 'ACTIVE') check('productUpdate', (await gql('mutation($p:ProductUpdateInput!){ productUpdate(product:$p){ userErrors{ field message } } }', { p: { id: p.id, status: 'ACTIVE' } })).productUpdate);
      check('publishablePublish', (await gql('mutation($id:ID!,$i:[PublicationInput!]!){ publishablePublish(id:$id, input:$i){ userErrors{ field message } } }', { id: p.id, i: pubs.map((x) => ({ publicationId: x.id })) })).publishablePublish);
      console.log(`live: ${d.handle}`);
    }
    if (old.status !== 'ARCHIVED') check('productUpdate', (await gql('mutation($p:ProductUpdateInput!){ productUpdate(product:$p){ userErrors{ field message } } }', { p: { id: old.id, status: 'ARCHIVED' } })).productUpdate);
    console.log(`archived: ${OLD}`);
    const redirects = (await gql('{ urlRedirects(first:250){ nodes{ path } } }')).urlRedirects.nodes;
    if (!redirects.some((r) => r.path === `/products/${OLD}`)) {
      check('urlRedirectCreate', (await gql('mutation($r:UrlRedirectInput!){ urlRedirectCreate(urlRedirect:$r){ userErrors{ field message } } }', { r: { path: `/products/${OLD}`, target: '/collections/kids' } })).urlRedirectCreate);
    }
    console.log(`redirect: /products/${OLD} -> /collections/kids\nDone.`);
    return;
  }

  for (const d of DESIGNS) {
    const v = old.variants.nodes.find((x) => x.selectedOptions.some((o) => o.name === 'Design' && o.value === d.from) && x.media.nodes.length);
    const media = old.media.nodes.find((m) => m.id === v.media.nodes[0].id);
    const src = media.image.url;
    const exists = (await gql('query($h:String!){ productByHandle(handle:$h){ id status } }', { h: d.handle })).productByHandle;
    const [colour, cc] = d.colour;
    const variants = AGES.map((age) => ({
      optionValues: [{ optionName: 'Color', name: colour }, { optionName: 'Size', name: `${age} years` }],
      price: '599.00', compareAtPrice: '749.00', sku: `RS-KDT-${d.code}-${cc}-${age.replace('-', '')}Y`,
      inventoryPolicy: 'DENY', taxable: refVariant.taxable,
      inventoryItem: { tracked: false, ...(weight && weight.value ? { measurement: { weight } } : {}) },
      file: { originalSource: src, alt: d.alt, contentType: 'IMAGE' },
    }));
    const seoTitle = `${d.title.replace(' Embroidered T-Shirt', ' Embroidered Tee')} | Reisutra`;
    const input = {
      title: d.title, handle: d.handle, status: 'DRAFT', vendor: old.vendor, productType: old.productType,
      ...(old.category ? { category: old.category.id } : {}),
      descriptionHtml: description(d), seo: { title: seoTitle.length <= 60 ? seoTitle : d.title.slice(0, 60), description: d.seo },
      tags: TAGS, metafields: [...METAFIELDS, ...categoryMeta],
      files: [{ originalSource: src, alt: d.alt, contentType: 'IMAGE' }],
      productOptions: [{ name: 'Color', values: [{ name: colour }] }, { name: 'Size', values: AGES.map((a) => ({ name: `${a} years` })) }],
      variants,
    };
    console.log(`${d.title}\n   ${d.handle} | ${colour} | 11 ages | ${variants[0].sku} .. ${variants[10].sku} | SEO "${input.seo.title}" (${d.seo.length} chars)${exists ? ` | EXISTS [${exists.status}], skipped` : ''}`);
    if (/christmas|xmas/i.test(JSON.stringify(input))) throw new Error(`Christmas wording left in ${d.handle}`);
    if (!CREATE || exists) continue;
    const r = check('productSet', (await gql(
      'mutation($i:ProductSetInput!){ productSet(input:$i, synchronous:true){ product{ id handle variantsCount{ count } media(first:5){ nodes{ id } } } userErrors{ field message } } }',
      { i: input },
    )).productSet);
    console.log(`   created DRAFT: ${r.product.variantsCount.count} variants, ${r.product.media.nodes.length} photo, https://admin.shopify.com/store/${STORE.split('.')[0]}/products/${r.product.id.split('/').pop()}`);
  }
  console.log(CREATE ? '\nDrafts created. Next: --go-live after the owner checks them.' : '\nDry run complete.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
