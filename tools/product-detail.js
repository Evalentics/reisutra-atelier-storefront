#!/usr/bin/env node
// Read-only: full detail of one product (options, variants with price/SKU/stock/image, media,
// tags, SEO, metafields, collections, channels, template).
//   node tools/product-detail.js <handle>
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const handle = process.argv[2];
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  const r = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token },
    body: JSON.stringify({ variables: { h: handle }, query: `query($h:String!){ productByHandle(handle:$h){ id title handle status productType vendor templateSuffix tags
      seo{ title description } descriptionHtml
      options{ name optionValues{ name } }
      collections(first:20){ nodes{ handle title } }
      resourcePublications(first:10){ nodes{ isPublished publication{ name } } }
      metafields(first:20){ nodes{ namespace key value } }
      media(first:100){ nodes{ id alt mediaContentType ... on MediaImage{ image{ url } } } }
      variants(first:100){ nodes{ title sku price compareAtPrice inventoryPolicy inventoryQuantity inventoryItem{ tracked } media(first:1){ nodes{ id } } } } } }` }),
  })).json();
  const p = r.data.productByHandle;
  if (!p) throw new Error('not found');
  console.log(`${p.title} [${p.status}] ${p.handle} type=${p.productType} template=${p.templateSuffix || 'default'}`);
  console.log(`tags: ${p.tags.join(', ')}`);
  console.log(`SEO: ${p.seo.title || '(none)'} | ${p.seo.description}`);
  console.log(`collections: ${p.collections.nodes.map((c) => c.handle).join(', ')}`);
  console.log(`channels: ${p.resourcePublications.nodes.filter((x) => x.isPublished).map((x) => x.publication.name).join(', ')}`);
  console.log(`metafields: ${p.metafields.nodes.map((m) => `${m.namespace}.${m.key}=${m.value}`).join('; ')}`);
  console.log(`options: ${p.options.map((o) => `${o.name}(${o.optionValues.map((v) => v.name).join('/')})`).join(' ')}`);
  console.log('\nMEDIA');
  p.media.nodes.forEach((m, i) => console.log(` ${i + 1} ${m.id.split('/').pop()} ${m.mediaContentType} ${m.image ? m.image.url.split('?')[0].split('/').pop() : ''} alt="${m.alt || ''}"`));
  console.log('\nVARIANTS');
  const mediaPos = new Map(p.media.nodes.map((m, i) => [m.id, i + 1]));
  for (const v of p.variants.nodes) {
    const img = v.media.nodes[0] ? mediaPos.get(v.media.nodes[0].id) : '-';
    console.log(` ${v.title.padEnd(24)} ${String(v.sku).padEnd(22)} ${v.price}${v.compareAtPrice ? ` (was ${v.compareAtPrice})` : ''} tracked=${v.inventoryItem.tracked} qty=${v.inventoryQuantity} ${v.inventoryPolicy} img=${img}`);
  }
  console.log('\nDESCRIPTION\n' + p.descriptionHtml.replace(/<\/(p|h\d|li)>/g, '\n').replace(/<[^>]+>/g, '').trim());
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
