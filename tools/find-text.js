#!/usr/bin/env node
// Find a phrase (case-insensitive) in theme JSON values: prints file, setting path, and value.
// Usage: node tools/find-text.js "<phrase>" [dirs=templates,sections,config]
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const [phrase, dirsArg = 'templates,sections,config'] = process.argv.slice(2);
const needle = phrase.toLowerCase();
const strip = (s) => s.replace(/^\uFEFF/, '').replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
function walk(v, p, out) {
  if (typeof v === 'string') { if (v.toLowerCase().includes(needle)) out.push(`${p} = ${v.slice(0, 140)}`); }
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${k}` : k, out);
}
for (const d of dirsArg.split(',')) {
  for (const f of fs.readdirSync(path.join(root, d)).filter((x) => x.endsWith('.json'))) {
    let j;
    try { j = JSON.parse(strip(fs.readFileSync(path.join(root, d, f), 'utf8'))); } catch { continue; }
    const out = [];
    walk(j, '', out);
    out.forEach((l) => console.log(`${d}/${f}: ${l}`));
  }
}
