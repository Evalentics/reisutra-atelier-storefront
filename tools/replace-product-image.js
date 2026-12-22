#!/usr/bin/env node
// Replace a product image's file in place (keeps its position and variant links).
//   node tools/replace-product-image.js <productHandle> "<alt text starts with>" <newFile.jpg>
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const [handle, altStart, file] = process.argv.slice(2);
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
}
const check = (n, r) => { if (r.userErrors && r.userErrors.length) throw new Error(`${n}: ${r.userErrors.map((e) => e.message).join('; ')}`); return r; };
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  const media = (await gql('query($h:String!){ productByHandle(handle:$h){ media(first:50){ nodes{ id alt } } } }', { h: handle })).productByHandle.media.nodes;
  const target = media.filter((m) => (m.alt || '').startsWith(altStart));
  if (target.length !== 1) throw new Error(`Expected one image with alt starting "${altStart}", found ${target.length}`);
  const buf = fs.readFileSync(file);
  const st = check('stagedUploadsCreate', (await gql(
    'mutation($i:[StagedUploadInput!]!){ stagedUploadsCreate(input:$i){ stagedTargets{ url resourceUrl parameters{ name value } } userErrors{ field message } } }',
    { i: [{ filename: path.basename(file), mimeType: 'image/jpeg', httpMethod: 'POST', resource: 'IMAGE', fileSize: String(buf.length) }] },
  )).stagedUploadsCreate).stagedTargets[0];
  const form = new FormData();
  for (const p of st.parameters) form.append(p.name, p.value);
  form.append('file', new Blob([buf], { type: 'image/jpeg' }), path.basename(file));
  const up = await fetch(st.url, { method: 'POST', body: form });
  if (!up.ok) throw new Error(`Upload failed: HTTP ${up.status}`);
  check('fileUpdate', (await gql('mutation($f:[FileUpdateInput!]!){ fileUpdate(files:$f){ files{ id fileStatus } userErrors{ field message } } }',
    { f: [{ id: target[0].id, originalSource: st.resourceUrl }] })).fileUpdate);
  console.log(`Replaced "${target[0].alt.slice(0, 60)}..." with ${path.basename(file)}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
