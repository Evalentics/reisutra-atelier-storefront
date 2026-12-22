#!/usr/bin/env node
// Read-only: check every active adult tee has sizes 2XS..2XL, SKUs match the size, and each
// 2XS variant is for sale exactly when its colour's XS variant is.
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const ORDER = ['2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL'];
(async () => {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })).json();
  const r = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token },
    body: JSON.stringify({ query: `{ products(first:100, query:"status:active"){ nodes{ handle options{ name optionValues{ name } }
      variants(first:100){ nodes{ sku availableForSale price selectedOptions{ name value } } } } } }` }),
  })).json();
  let ok = 0;
  const problems = [];
  for (const p of r.data.products.nodes) {
    const size = p.options.find((o) => o.name === 'Size');
    if (!size || size.optionValues.some((v) => /years/i.test(v.name))) continue;
    const names = size.optionValues.map((v) => v.name);
    if (names.join() !== ORDER.join()) { problems.push(`${p.handle}: sizes ${names.join('/')}`); continue; }
    const vs = p.variants.nodes.map((v) => ({ ...v, size: v.selectedOptions.find((o) => o.name === 'Size').value, colour: (v.selectedOptions.find((o) => o.name === 'Color') || {}).value }));
    for (const v of vs) if (v.sku && !v.sku.endsWith(`-${v.size}`)) problems.push(`${p.handle}: SKU ${v.sku} for size ${v.size}`);
    for (const v of vs.filter((x) => x.size === '2XS')) {
      const xs = vs.find((x) => x.size === 'XS' && x.colour === v.colour);
      if (!xs || xs.availableForSale !== v.availableForSale || xs.price !== v.price) problems.push(`${p.handle} ${v.colour}: 2XS differs from XS`);
    }
    ok++;
  }
  console.log(`${ok} products with sizes ${ORDER.join('/')}.`);
  console.log(problems.length ? `Problems:\n  ${problems.join('\n  ')}` : 'No problems.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
