#!/usr/bin/env node
// Show setting-level differences between a theme JSON file in git and a pulled copy.
// Usage: node tools/json-diff.js <gitRev:path> <pulledFile>
'use strict';
const fs = require('fs');
const { execFileSync } = require('child_process');
const [revPath, file] = process.argv.slice(2);
const strip = (s) => s.replace(/^\uFEFF/, '').replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
const a = JSON.parse(strip(execFileSync('git', ['show', revPath], { encoding: 'utf8', maxBuffer: 64 << 20 })));
const b = JSON.parse(strip(fs.readFileSync(file, 'utf8')));
const short = (v) => { const s = JSON.stringify(v); return s === undefined ? '(none)' : s.length > 160 ? s.slice(0, 157) + '...' : s; };
function walk(x, y, p) {
  if (JSON.stringify(x) === JSON.stringify(y)) return;
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (obj(x) && obj(y)) {
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p ? `${p}.${k}` : k);
    return;
  }
  // --changed-only: skip settings the editor filled in where git had none (usually defaults).
  if (CHANGED_ONLY && x === undefined && /\.settings\./.test(p) && !obj(y)) { filled++; return; }
  console.log(`${p}\n   git:    ${short(x)}\n   theme:  ${short(y)}`);
}
const CHANGED_ONLY = process.argv.includes('--changed-only');
let filled = 0;
walk(a, b, '');
if (CHANGED_ONLY) console.log(`(${filled} settings only in the theme file were skipped; the editor writes defaults in full)`);
