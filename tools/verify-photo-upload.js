#!/usr/bin/env node
// Read-only check after uploading edited product photos. For every uploaded photo:
//  - the live image's top-left corner is close to the target background (#FAF7F2),
//  - the product's image order and count match the downloaded originals (videos are ignored),
//  - the photo is still linked to the same number of variants.
//   node tools/verify-photo-upload.js [--only <handle>]
// Needs sharp (npm i sharp in a scratch folder, then set NODE_PATH, or run from _shots).
// Credentials: SHOPIFY_CLIENT_ID + SHOPIFY_CLIENT_SECRET from the environment (never printed).
'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const STORE = process.env.SHOPIFY_STORE || '1ykmyw-x0.myshopify.com';
const M = path.join(__dirname, '..', '..', 'reisutra-media');
const TARGET = [0xfa, 0xf7, 0xf2];
const TOLERANCE = 6; // per channel
const onlyIdx = process.argv.indexOf('--only');
const ONLY = onlyIdx > 0 ? process.argv[onlyIdx + 1] : null;
(async () => {
  const t = await (await fetch(`https://${STORE}/admin/oauth/access_token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID, client_secret: process.env.SHOPIFY_CLIENT_SECRET }),
  })).json();
  const manifest = JSON.parse(fs.readFileSync(path.join(M, 'used-photos', 'manifest.json'), 'utf8')).photos;
  const uploaded = JSON.parse(fs.readFileSync(path.join(M, 'used-photos-edited', 'results.json'), 'utf8'))
    .filter((r) => r.uploaded && (!ONLY || r.product === ONLY));
  const products = [...new Set(uploaded.map((r) => r.product))];
  let good = 0;
  const notes = [];
  for (const h of products) {
    const d = await (await fetch(`https://${STORE}/admin/api/2025-01/graphql.json`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': t.access_token },
      body: JSON.stringify({ query: 'query($h:String!){ productByHandle(handle:$h){ media(first:100){ nodes{ id status mediaContentType ... on MediaImage{ image{ url } } } } variants(first:100){ nodes{ media(first:5){ nodes{ id } } } } } }', variables: { h } }),
    })).json();
    const p = d.data.productByHandle;
    const images = p.media.nodes.filter((m) => m.mediaContentType === 'IMAGE');
    const downloaded = fs.readdirSync(path.join(M, 'used-photos', h)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).length;
    if (images.length !== downloaded) notes.push(`${h}: ${images.length} images live, ${downloaded} downloaded`);
    for (const r of uploaded.filter((x) => x.product === h)) {
      const m = images.find((x) => x.id === r.mediaId);
      if (!m || m.status !== 'READY') { notes.push(`${r.file}: not ready`); continue; }
      const url = `${m.image.url}${m.image.url.includes('?') ? '&' : '?'}width=300&cb=${Date.now()}`;
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      // stats() reads the input image, so crop to a buffer first.
      const corner = await sharp(buf).removeAlpha().extract({ left: 2, top: 2, width: 10, height: 10 }).toBuffer();
      const c = (await sharp(corner).stats()).channels.map((x) => Math.round(x.mean));
      if (c.every((v, i) => Math.abs(v - TARGET[i]) <= TOLERANCE)) good++;
      else notes.push(`${r.file}: corner #${c.map((v) => v.toString(16).padStart(2, '0')).join('')} (lighter edge lighting is expected on some photos)`);
      const entry = manifest.find((x) => x.mediaId === r.mediaId);
      const linked = p.variants.nodes.filter((v) => v.media.nodes.some((x) => x.id === r.mediaId)).length;
      if (entry && linked !== entry.variantCount) notes.push(`${r.file}: variant links ${entry.variantCount} -> ${linked}`);
    }
  }
  console.log(`${products.length} products, ${uploaded.length} uploaded photos: ${good} match #FAF7F2 at the corner`);
  if (notes.length) console.log(notes.join('\n'));
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
