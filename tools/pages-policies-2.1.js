#!/usr/bin/env node
// Sets the Shopify Shipping policy from docs/policies/shipping-policy.md and creates the FAQ page
// (handle faq, template faq). The FAQ page is created hidden unless --publish-faq is given.
//
//   node tools/pages-policies-2.1.js                 dry run
//   node tools/pages-policies-2.1.js --apply         apply
//   node tools/pages-policies-2.1.js --apply --publish-faq
//
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
// Needs write_online_store_pages and write_legal_policies.
'use strict';

const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const APPLY = process.argv.includes('--apply');
const PUBLISH_FAQ = process.argv.includes('--publish-faq');
const NEEDED = ['write_online_store_pages', 'write_legal_policies'];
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
  console.log(`Scopes granted: ${granted.join(', ')}`);
  if (missing.length) throw new Error(`Missing scopes: ${missing.join(', ')}. Release an app version with them and approve it on the store.`);
  return body.access_token;
}
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 400));
  return body.data;
}

// The policy text after the "---" line, converted from simple Markdown to HTML.
function policyHtml() {
  const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'policies', 'shipping-policy.md'), 'utf8');
  const text = md.slice(md.indexOf('\n---') + 4).trim();
  if (/\[[^\]]+\]/.test(text)) throw new Error('The shipping policy still has [bracketed] placeholders.');
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(https:\/\/\S+)/g, '<a href="$1">$1</a>');
  const out = [];
  let list = null;
  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (l.startsWith('- ')) { (list = list || []).push(`<li>${inline(l.slice(2))}</li>`); continue; }
    if (list) { out.push(`<ul>${list.join('')}</ul>`); list = null; }
    if (!l) continue;
    if (/^\*\*Shipping Policy\*\*$/.test(l)) continue; // Shopify shows the policy title itself
    const heading = l.match(/^\*\*(.+)\*\*$/);
    out.push(heading ? `<h3>${esc(heading[1])}</h3>` : `<p>${inline(l)}</p>`);
  }
  if (list) out.push(`<ul>${list.join('')}</ul>`);
  return out.join('\n');
}

(async () => {
  TOKEN = await token();
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN (nothing will change)'} on ${STORE}\n`);

  // 1. Shipping policy
  const html = policyHtml();
  const policies = (await gql(`{ shop{ shopPolicies{ id type body url } } }`)).shop.shopPolicies;
  const current = policies.find((p) => p.type === 'SHIPPING_POLICY');
  console.log(`1. Shipping policy: currently ${current && current.body ? `${current.body.length} characters` : 'empty'}; new text ${html.length} characters, ${(html.match(/<h3>/g) || []).length} headings`);
  if (APPLY) {
    const r = (await gql(`mutation($p:ShopPolicyInput!){ shopPolicyUpdate(shopPolicy:$p){ shopPolicy{ type url } userErrors{ field message } } }`, { p: { type: 'SHIPPING_POLICY', body: html } })).shopPolicyUpdate;
    if (r.userErrors.length) throw new Error(`shopPolicyUpdate: ${r.userErrors.map((e) => e.message).join('; ')}`);
    console.log(`   saved: ${r.shopPolicy.url}`);
  }

  // 2. FAQ page
  const pages = (await gql(`{ pages(first:50){ nodes{ id handle title isPublished templateSuffix } } }`)).pages.nodes;
  const faq = pages.find((p) => p.handle === 'faq');
  if (faq) {
    console.log(`2. FAQ page: already exists (template ${faq.templateSuffix || 'default'}, ${faq.isPublished ? 'visible' : 'hidden'}). Not changed.`);
  } else {
    console.log(`2. FAQ page: create /pages/faq, template faq, ${PUBLISH_FAQ ? 'visible' : 'hidden'}`);
    if (APPLY) {
      const r = (await gql(`mutation($page:PageCreateInput!){ pageCreate(page:$page){ page{ id handle isPublished templateSuffix } userErrors{ field message } } }`, { page: { title: 'FAQ', handle: 'faq', body: '', templateSuffix: 'faq', isPublished: PUBLISH_FAQ } })).pageCreate;
      if (r.userErrors.length) throw new Error(`pageCreate: ${r.userErrors.map((e) => e.message).join('; ')}`);
      console.log(`   created /pages/${r.page.handle} (${r.page.isPublished ? 'visible' : 'hidden'}, template ${r.page.templateSuffix})`);
    }
  }
  console.log(APPLY ? '\nDone.' : '\nDry run complete.');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
