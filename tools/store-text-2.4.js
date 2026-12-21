#!/usr/bin/env node
// v2.4 store text. These changes go live on the store as soon as they're applied, so run the
// dry run first and apply only at release.
//   1. Shipping policy       <- docs/policies/shipping-policy.md
//   2. Refund policy         <- docs/policies/return-exchange-refund.md
//   3. Page /pages/return-exchange-amp-refund body <- docs/policies/return-exchange-refund.md
//   4. Products: exact phrase replacements in SEO descriptions and descriptions
//      ("Free shipping over ₹999." and the old custom-order wording). Other edits are kept.
//
//   node tools/store-text-2.4.js            dry run (prints every change, writes nothing)
//   node tools/store-text-2.4.js --apply    apply
//
// Back up first: node tools/read-store-text-2.4.js
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');
const NEEDED = ['write_online_store_pages', 'write_legal_policies', 'write_products'];
const RETURNS_HANDLE = 'return-exchange-amp-refund';

// Exact phrase replacements on products. [field, old, new]
const PRODUCT_EDITS = [
  ['seo', 'Free shipping over ₹999.', 'Free shipping across India.'],
  ['seo', 'Mockup before we stitch.', 'Mockup in 24 hours.'],
  [
    'body',
    'We&#39;ll share a mockup and the final price, and we start stitching only after you approve.',
    'We&#39;ll confirm the final price. After your 50% advance, we send your mockup within 24 hours. You approve it and pay the remaining 50%, and we deliver within 7 to 10 days.',
  ],
  [
    'body',
    "We'll share a mockup and the final price, and we start stitching only after you approve.",
    "We'll confirm the final price. After your 50% advance, we send your mockup within 24 hours. You approve it and pay the remaining 50%, and we deliver within 7 to 10 days.",
  ],
];
// Wording that must not remain anywhere after the edits.
const STALE = [/₹\s?999\b/, /over ₹/, /photos? (or|and) (a )?(short )?video/i];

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
  const granted = String(body.scope || '').split(',').map((s) => s.trim());
  const missing = NEEDED.filter((s) => !granted.includes(s));
  if (missing.length) throw new Error(`Missing scopes: ${missing.join(', ')}`);
  return body.access_token;
}
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 400));
  return body.data;
}
const userErrors = (name, r) => {
  if (r.userErrors && r.userErrors.length) throw new Error(`${name}: ${r.userErrors.map((e) => e.message).join('; ')}`);
};

// Simple Markdown (after the "---" line) to HTML: **Heading** lines, "- " lists, paragraphs,
// **bold**, emails, and https links. The first heading is the title and is skipped.
function mdToHtml(file) {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'policies', file), 'utf8');
  const text = md.slice(md.indexOf('\n---') + 4).trim();
  if (/\[[^\]]+\]/.test(text)) throw new Error(`${file} still has [bracketed] placeholders.`);
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(https:\/\/[^\s<]+?)([.,]?)(?=\s|$)/g, '<a href="$1">$1</a>$2')
      .replace(/([\w.+-]+@[\w-]+\.[\w.]+\w)/g, '<a href="mailto:$1">$1</a>');
  const out = [];
  let list = null;
  let first = true;
  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (l.startsWith('- ')) { (list = list || []).push(`<li>${inline(l.slice(2))}</li>`); continue; }
    if (list) { out.push(`<ul>${list.join('')}</ul>`); list = null; }
    if (!l) continue;
    const heading = l.match(/^\*\*(.+)\*\*$/);
    if (heading && first) { first = false; continue; }
    first = false;
    out.push(heading ? `<h3>${esc(heading[1])}</h3>` : `<p>${inline(l)}</p>`);
  }
  if (list) out.push(`<ul>${list.join('')}</ul>`);
  return out.join('\n');
}
const plain = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

async function allProducts() {
  const out = [];
  let after = null;
  for (;;) {
    const d = await gql(`query($after:String){ products(first:100, after:$after){ pageInfo{ hasNextPage endCursor } nodes{ id handle status descriptionHtml seo{ title description } } } }`, { after });
    out.push(...d.products.nodes);
    if (!d.products.pageInfo.hasNextPage) return out;
    after = d.products.pageInfo.endCursor;
  }
}

(async () => {
  TOKEN = await token();
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);

  // 1 + 2. Policies
  const policies = (await gql(`{ shop{ shopPolicies{ type body url } } }`)).shop.shopPolicies;
  const returnsHtml = mdToHtml('return-exchange-refund.md');
  for (const [type, html] of [['SHIPPING_POLICY', mdToHtml('shipping-policy.md')], ['REFUND_POLICY', returnsHtml]]) {
    const cur = policies.find((p) => p.type === type);
    const same = cur && cur.body === html;
    console.log(`${type}: now ${cur && cur.body ? cur.body.length : 0} chars -> ${html.length} chars${same ? ' (no change)' : ''}`);
    if (APPLY && !same) {
      const r = (await gql(`mutation($p:ShopPolicyInput!){ shopPolicyUpdate(shopPolicy:$p){ shopPolicy{ type url } userErrors{ field message } } }`, { p: { type, body: html } })).shopPolicyUpdate;
      userErrors('shopPolicyUpdate', r);
      console.log(`   saved: ${r.shopPolicy.url}`);
    }
  }

  // 3. Returns page
  const pages = (await gql(`{ pages(first:50){ nodes{ id handle title body } } }`)).pages.nodes;
  const page = pages.find((p) => p.handle === RETURNS_HANDLE);
  if (!page) throw new Error(`Page /pages/${RETURNS_HANDLE} not found.`);
  const pageSame = page.body === returnsHtml;
  console.log(`Page /pages/${RETURNS_HANDLE}: now ${page.body.length} chars -> ${returnsHtml.length} chars${pageSame ? ' (no change)' : ''}`);
  if (APPLY && !pageSame) {
    const r = (await gql(`mutation($id:ID!,$page:PageUpdateInput!){ pageUpdate(id:$id, page:$page){ page{ handle } userErrors{ field message } } }`, { id: page.id, page: { body: returnsHtml } })).pageUpdate;
    userErrors('pageUpdate', r);
    console.log('   saved');
  }

  // 4. Products
  const products = await allProducts();
  let changed = 0;
  const stale = [];
  for (const p of products) {
    let seo = (p.seo && p.seo.description) || '';
    let body = p.descriptionHtml || '';
    const seoBefore = seo;
    const bodyBefore = body;
    for (const [field, from, to] of PRODUCT_EDITS) {
      if (field === 'seo') seo = seo.split(from).join(to);
      else body = body.split(from).join(to);
    }
    const input = { id: p.id };
    if (seo !== seoBefore) {
      input.seo = { description: seo };
      if (seo.length > 160) console.log(`   note: ${p.handle} SEO description is ${seo.length} chars (over 160)`);
    }
    if (body !== bodyBefore) input.descriptionHtml = body;
    for (const re of STALE) {
      if (re.test(seo) || re.test(plain(body))) stale.push(`${p.handle} (${re})`);
    }
    if (Object.keys(input).length === 1) continue;
    changed += 1;
    console.log(`Product ${p.handle} [${p.status}]`);
    if (input.seo) console.log(`   SEO: "${seoBefore}"\n     -> "${seo}"`);
    if (input.descriptionHtml) console.log(`   description: ${bodyBefore.length} -> ${body.length} chars (custom-order wording)`);
    if (APPLY) {
      const r = (await gql(`mutation($p:ProductUpdateInput!){ productUpdate(product:$p){ product{ handle } userErrors{ field message } } }`, { p: input })).productUpdate;
      userErrors('productUpdate', r);
      console.log('   saved');
    }
  }
  console.log(`\nProducts: ${changed} of ${products.length} ${APPLY ? 'updated' : 'would change'}.`);
  if (stale.length) console.log(`Still has old wording after the edits (check by hand):\n  ${stale.join('\n  ')}`);
  console.log(APPLY ? '\nDone.' : '\nDry run complete. Nothing was changed.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
