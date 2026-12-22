#!/usr/bin/env node
// Upload images to Shopify admin > Content > Files and print their shopify://shop_images/ URLs
// for theme image settings. Skips files that already exist with the same name.
//   node tools/upload-files.js <alt text JSON> <file...>
//   alt text JSON: { "<file name>": "alt text", ... }
// Needs the write_files scope. Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const [altFile, ...files] = process.argv.slice(2);
if (!altFile || !files.length) { console.error('Usage: upload-files.js <alt.json> <file...>'); process.exit(2); }
const alts = JSON.parse(fs.readFileSync(altFile, 'utf8'));
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
}
const check = (name, r) => {
  if (r.userErrors && r.userErrors.length) throw new Error(`${name}: ${r.userErrors.map((e) => e.message).join('; ')}`);
  return r;
};
(async () => {
  const { SHOPIFY_CLIENT_ID: id, SHOPIFY_CLIENT_SECRET: secret } = process.env;
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }),
  })).json();
  TOKEN = t.access_token;
  if (!String(t.scope).split(',').includes('write_files')) throw new Error(`Missing scope write_files (granted: ${t.scope}).`);
  for (const file of files) {
    const name = path.basename(file);
    const stem = name.replace(/\.[^.]+$/, '');
    const existing = (await gql('query($q:String!){ files(first:5, query:$q){ nodes{ ... on MediaImage{ id image{ url } } } } }', { q: `filename:${stem}` })).files.nodes.filter((n) => n.image);
    if (existing.length) { console.log(`${name}: already in Files -> shopify://shop_images/${name}`); continue; }
    const buf = fs.readFileSync(file);
    const staged = check('stagedUploadsCreate', (await gql(
      'mutation($i:[StagedUploadInput!]!){ stagedUploadsCreate(input:$i){ stagedTargets{ url resourceUrl parameters{ name value } } userErrors{ field message } } }',
      { i: [{ filename: name, mimeType: 'image/jpeg', httpMethod: 'POST', resource: 'FILE', fileSize: String(buf.length) }] },
    )).stagedUploadsCreate).stagedTargets[0];
    const form = new FormData();
    for (const p of staged.parameters) form.append(p.name, p.value);
    form.append('file', new Blob([buf], { type: 'image/jpeg' }), name);
    const up = await fetch(staged.url, { method: 'POST', body: form });
    if (!up.ok) throw new Error(`Upload of ${name} failed: HTTP ${up.status}`);
    const created = check('fileCreate', (await gql(
      'mutation($f:[FileCreateInput!]!){ fileCreate(files:$f){ files{ id fileStatus } userErrors{ field message } } }',
      { f: [{ originalSource: staged.resourceUrl, contentType: 'IMAGE', alt: alts[name] || '', filename: name }] },
    )).fileCreate);
    console.log(`${name}: uploaded (${created.files[0].fileStatus}) -> shopify://shop_images/${name}`);
  }
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
