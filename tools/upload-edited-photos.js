#!/usr/bin/env node
// Replace product photos in place with their edited versions (same media ID, so position, alt
// text, and variant links stay). Only photos marked ok in used-photos-edited/results.json.
// Originals stay in reisutra-media/used-photos for undo (run with --restore to put them back).
//   node tools/upload-edited-photos.js --only <handle> [--restore]
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const API = `https://${STORE}/admin/api/2025-01/graphql.json`;
const MEDIA = path.join(__dirname, '..', '..', 'reisutra-media');
const onlyIdx = process.argv.indexOf('--only');
const ONLY = onlyIdx > 0 ? process.argv[onlyIdx + 1] : null;
const RESTORE = process.argv.includes('--restore');
if (!ONLY) { console.error('Use --only <handle>'); process.exit(2); }
let TOKEN;
async function gql(query, variables = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 500));
  return body.data;
}
const check = (n, r) => { if (r.userErrors && r.userErrors.length) throw new Error(`${n}: ${r.userErrors.map((e) => e.message).join('; ')}`); return r; };
const mime = (f) => (/\.png$/i.test(f) ? 'image/png' : 'image/jpeg');
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  TOKEN = t.access_token;
  const results = JSON.parse(fs.readFileSync(path.join(MEDIA, 'used-photos-edited', 'results.json'), 'utf8'))
    .filter((r) => r.product === ONLY && r.ok);
  if (!results.length) throw new Error(`No approved edited photos for ${ONLY}`);
  for (const r of results) {
    const file = path.join(MEDIA, RESTORE ? 'used-photos' : 'used-photos-edited', r.file);
    const buf = fs.readFileSync(file);
    const name = path.basename(file).replace(/^\d\d-/, '').replace(/(\.[a-z]+)$/i, RESTORE ? '$1' : '-bg$1');
    const st = check('stagedUploadsCreate', (await gql(
      'mutation($i:[StagedUploadInput!]!){ stagedUploadsCreate(input:$i){ stagedTargets{ url resourceUrl parameters{ name value } } userErrors{ field message } } }',
      { i: [{ filename: name, mimeType: mime(file), httpMethod: 'POST', resource: 'IMAGE', fileSize: String(buf.length) }] },
    )).stagedUploadsCreate).stagedTargets[0];
    const form = new FormData();
    for (const p of st.parameters) form.append(p.name, p.value);
    form.append('file', new Blob([buf], { type: mime(file) }), name);
    const up = await fetch(st.url, { method: 'POST', body: form });
    if (!up.ok) throw new Error(`Upload failed for ${name}: HTTP ${up.status}`);
    check('fileUpdate', (await gql('mutation($f:[FileUpdateInput!]!){ fileUpdate(files:$f){ files{ id } userErrors{ field message } } }',
      { f: [{ id: r.mediaId, originalSource: st.resourceUrl }] })).fileUpdate);
    console.log(`${RESTORE ? 'restored' : 'replaced'} ${r.file}`);
    r.uploaded = !RESTORE;
  }
  // Record what is live, so reports and checks know which edits were uploaded.
  const file = path.join(MEDIA, 'used-photos-edited', 'results.json');
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const r of results) {
    const x = all.find((a) => a.mediaId === r.mediaId);
    if (x) x.uploaded = r.uploaded;
  }
  fs.writeFileSync(file, JSON.stringify(all, null, 2), 'utf8');
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
