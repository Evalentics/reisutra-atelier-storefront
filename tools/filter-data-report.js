#!/usr/bin/env node
// Read-only: for every ACTIVE product, the filter metafields (custom.material, sleeve_length, fit,
// embroidery_type, custom_embroidery). Shows gaps and the values each filter would offer.
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const KEYS = ['material', 'sleeve_length', 'fit', 'embroidery_type', 'custom_embroidery'];
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  const q = (query) => fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token }, body: JSON.stringify({ query }),
  }).then((r) => r.json());
  const d = await q(`{ products(first:100, query:"status:active"){ nodes{ handle productType ${KEYS.map((k) => `${k}: metafield(namespace:"custom", key:"${k}"){ value }`).join(' ')} } } }`);
  const counts = Object.fromEntries(KEYS.map((k) => [k, {}]));
  const gaps = [];
  for (const p of d.data.products.nodes) {
    const missing = KEYS.filter((k) => !p[k]);
    if (missing.length && p.productType !== 'Custom') gaps.push(`${p.handle}: missing ${missing.join(', ')}`);
    for (const k of KEYS) if (p[k]) counts[k][p[k].value] = (counts[k][p[k].value] || 0) + 1;
  }
  console.log(`${d.data.products.nodes.length} active products`);
  for (const k of KEYS) console.log(`  ${k}: ${Object.entries(counts[k]).map(([v, n]) => `${v} ${n}`).join(', ') || 'none'}`);
  const defs = await q('{ metafieldDefinitions(first:50, ownerType:PRODUCT, namespace:"custom"){ nodes{ key name type{ name } validations{ name value } } } }');
  console.log('definitions:', defs.data.metafieldDefinitions.nodes.map((x) => `${x.key} (${x.type.name})`).join(', '));
  console.log(gaps.length ? `gaps:\n  ${gaps.join('\n  ')}` : 'No gaps: every active product has all filter values (custom product excepted).');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
