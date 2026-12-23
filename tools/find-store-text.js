#!/usr/bin/env node
// Read-only: find a word (case-insensitive) across store data: products (title, handle, description,
// SEO, tags, option values, image alt), collections, pages, menus, policies, URL redirects, files alt.
//   node tools/find-store-text.js <word>
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const word = (process.argv[2] || '').toLowerCase();
let TOKEN;
async function gql(query, variables = {}) {
  const r = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }),
  })).json();
  if (r.errors) throw new Error(JSON.stringify(r.errors).slice(0, 300));
  return r.data;
}
const has = (s) => typeof s === 'string' && s.toLowerCase().includes(word);
const plain = (s) => (s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const snip = (s) => { const t = plain(s); const i = t.toLowerCase().indexOf(word); return t.slice(Math.max(0, i - 40), i + 60).trim(); };
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  const out = [];
  const products = (await gql(`{ products(first:100){ nodes{ handle title status descriptionHtml tags seo{ title description }
    options{ name optionValues{ name } } media(first:100){ nodes{ alt } } } } }`)).products.nodes;
  for (const p of products) {
    const where = `product ${p.handle} [${p.status}]`;
    if (has(p.title)) out.push(`${where} title: ${p.title}`);
    if (has(p.handle)) out.push(`${where} handle`);
    if (has(p.descriptionHtml)) out.push(`${where} description: ...${snip(p.descriptionHtml)}...`);
    if (has(p.seo.title)) out.push(`${where} SEO title: ${p.seo.title}`);
    if (has(p.seo.description)) out.push(`${where} SEO description: ${p.seo.description}`);
    p.tags.filter(has).forEach((x) => out.push(`${where} tag: ${x}`));
    p.options.forEach((o) => o.optionValues.filter((v) => has(v.name)).forEach((v) => out.push(`${where} option ${o.name}: ${v.name}`)));
    const alts = p.media.nodes.filter((m) => has(m.alt)).length;
    if (alts) out.push(`${where} image alt text: ${alts} images`);
  }
  for (const c of (await gql('{ collections(first:100){ nodes{ handle title descriptionHtml seo{ title description } image{ altText } ruleSet{ rules{ condition } } } } }')).collections.nodes) {
    if ([c.title, c.handle, c.descriptionHtml, c.seo.title, c.seo.description].some(has) || (c.ruleSet && c.ruleSet.rules.some((x) => has(x.condition)))) out.push(`collection ${c.handle}: ${c.title}`);
    if (c.image && has(c.image.altText)) out.push(`collection ${c.handle} image alt: ${c.image.altText}`);
  }
  for (const p of (await gql('{ pages(first:50){ nodes{ handle title body } } }')).pages.nodes) {
    if (has(p.title) || has(p.body)) out.push(`page ${p.handle}: ...${snip(p.title + ' ' + p.body)}...`);
  }
  const menus = (await gql('{ menus(first:20){ nodes{ handle items{ title url items{ title url items{ title url } } } } } }')).menus.nodes;
  const walk = (h, items) => items.forEach((i) => { if (has(i.title) || has(i.url)) out.push(`menu ${h}: ${i.title} ${i.url}`); if (i.items) walk(h, i.items); });
  menus.forEach((m) => walk(m.handle, m.items));
  for (const p of (await gql('{ shop{ shopPolicies{ type body } } }')).shop.shopPolicies) if (has(p.body)) out.push(`policy ${p.type}: ...${snip(p.body)}...`);
  for (const r of (await gql('{ urlRedirects(first:250){ nodes{ path target } } }')).urlRedirects.nodes) if (has(r.path) || has(r.target)) out.push(`redirect ${r.path} -> ${r.target}`);
  const files = (await gql(`{ files(first:250, query:"${word}"){ nodes{ alt ... on MediaImage{ image{ url } } } } }`)).files.nodes;
  if (files.length) out.push(`files matching "${word}" (name or alt): ${files.length}`);
  console.log(out.length ? out.join('\n') : `No "${word}" found in store data.`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
