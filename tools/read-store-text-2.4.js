#!/usr/bin/env node
// Read-only: saves the current Shipping and Refund policies and the returns page body
// to docs/policies/backup-<date>/ so v2.4 text can be compared and rolled back.
//
//   node tools/read-store-text-2.4.js
//
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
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
  return body.access_token;
}
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 400));
  return body.data;
}
(async () => {
  TOKEN = await token();
  const dir = path.join(__dirname, '..', 'docs', 'policies', `backup-${new Date().toISOString().slice(0, 10)}`);
  fs.mkdirSync(dir, { recursive: true });
  const policies = (await gql(`{ shop{ shopPolicies{ type body url } } }`)).shop.shopPolicies;
  for (const p of policies) {
    fs.writeFileSync(path.join(dir, `policy-${p.type.toLowerCase()}.html`), p.body || '', 'utf8');
    console.log(`${p.type}: ${(p.body || '').length} characters`);
  }
  const pages = (await gql(`{ pages(first:50){ nodes{ id handle title isPublished templateSuffix body } } }`)).pages.nodes;
  for (const p of pages) {
    console.log(`page /pages/${p.handle} "${p.title}" ${p.isPublished ? 'visible' : 'hidden'} template=${p.templateSuffix || 'default'} ${p.body.length} chars`);
    fs.writeFileSync(path.join(dir, `page-${p.handle}.html`), p.body || '', 'utf8');
  }
  console.log(`Saved to ${path.relative(process.cwd(), dir)}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
