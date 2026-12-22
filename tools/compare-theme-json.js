#!/usr/bin/env node
// Compare a pulled theme's editable JSON with a git revision, by parsed content.
// Usage: node tools/compare-theme-json.js <pulledDir> [gitRev=main]
// Reports files that differ, files only on one side, and added "disabled" keys.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const [dir, rev = 'main'] = process.argv.slice(2);
if (!dir) { console.error('Usage: compare-theme-json.js <pulledDir> [gitRev]'); process.exit(2); }
const strip = (s) => s.replace(/^\uFEFF/, '').replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
const parse = (s) => { try { return JSON.parse(strip(s)); } catch { return null; } };
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, key) => ((o[key] = x[key]), o), {}) : x));
const countDisabled = (v) => (v && typeof v === 'object' ? Object.entries(v).reduce((n, [k, x]) => n + (k === 'disabled' && x === true ? 1 : 0) + countDisabled(x), 0) : 0);
const walk = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name)).replace(/\\/g, '/')]));
const pulled = walk(dir).filter((f) => f.endsWith('.json') && /^(config|templates|sections|locales)\//.test(f));
const tracked = execFileSync('git', ['ls-tree', '-r', '--name-only', rev], { encoding: 'utf8' }).split('\n')
  .filter((f) => f.endsWith('.json') && (/^(config|templates|locales)\//.test(f) || /^sections\/[^/]+\.json$/.test(f)));
let diffs = 0;
for (const f of [...new Set([...pulled, ...tracked])].sort()) {
  const a = pulled.includes(f) ? parse(fs.readFileSync(path.join(dir, f), 'utf8')) : undefined;
  let b;
  if (tracked.includes(f)) b = parse(execFileSync('git', ['show', `${rev}:${f}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  if (a === undefined) { console.log(`only in ${rev}: ${f}`); diffs++; continue; }
  if (b === undefined) { console.log(`only in pulled theme: ${f}`); diffs++; continue; }
  if (canon(a) !== canon(b)) {
    diffs++;
    console.log(`differs: ${f} (disabled: theme ${countDisabled(a)}, ${rev} ${countDisabled(b)})`);
  }
}
console.log(diffs ? `${diffs} difference(s).` : `Identical to ${rev}.`);
