#!/usr/bin/env node
// List theme JSON settings that point at collections (pickers, lists, and /collections/ links).
// Usage: node tools/find-collection-refs.js [dir=.]
'use strict';
const fs = require('fs');
const path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const files = ['templates', 'sections'].flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.json')).map((f) => `${d}/${f}`));
const strip = (s) => s.replace(/^\uFEFF/, '').replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
function walk(v, p, out) {
  if (typeof v === 'string') {
    const m = v.match(/(?:shopify:\/\/collections\/|\/collections\/)([a-z0-9-]+)/g);
    if (m) out.push(`${p} = ${m.join(', ')}`);
    else if (/(^|\.)(collection|collections|collection_list)$/.test(p) && v) out.push(`${p} = ${v}`);
  } else if (Array.isArray(v)) {
    if (/(^|\.)(collection_list|collections)$/.test(p) && v.length) out.push(`${p} = [${v.join(', ')}]`);
    else v.forEach((x, i) => walk(x, `${p}[${i}]`, out));
  } else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${k}` : k, out);
  }
}
for (const f of files) {
  const j = JSON.parse(strip(fs.readFileSync(path.join(root, f), 'utf8')));
  const out = [];
  walk(j, '', out);
  for (const line of out) {
    const sec = line.split('.')[1];
    const disabled = j.sections && j.sections[sec] && j.sections[sec].disabled ? ' (section disabled)' : '';
    console.log(`${f}: ${line}${disabled}`);
  }
}
