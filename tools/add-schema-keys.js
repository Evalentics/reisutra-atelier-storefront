#!/usr/bin/env node
// Add schema translation keys to every locales/*.schema.json (English text in all of them,
// as the other custom keys in this theme). Text insertion keeps comments and formatting.
// Keys go at the top of an existing top-level group ("names", "settings", ...). A key that
// already exists in a file's group is skipped.
//   node tools/add-schema-keys.js <keys.json>    keys.json: { "names.foo": "Foo", ... }
'use strict';
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'locales');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.schema.json'));
const arg = process.argv[2];
if (!arg) { console.error('Usage: add-schema-keys.js <keys.json>'); process.exit(2); }
const keys = JSON.parse(fs.readFileSync(arg, 'utf8'));
const byGroup = {};
for (const [dotted, value] of Object.entries(keys)) {
  const [group, key, extra] = dotted.split('.');
  if (!group || !key || extra) throw new Error(`Use "group.key": ${dotted}`);
  (byGroup[group] = byGroup[group] || []).push([key, value]);
}
let total = 0;
for (const f of files) {
  const p = path.join(dir, f);
  const s = fs.readFileSync(p, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  const lines = s.split(/\r?\n/);
  for (const [group, entries] of Object.entries(byGroup)) {
    const start = lines.findIndex((l) => l === `  "${group}": {`);
    if (start < 0) throw new Error(`${f}: no top-level "${group}" group`);
    let end = start + 1;
    while (end < lines.length && !/^  \}/.test(lines[end])) end++;
    const body = lines.slice(start + 1, end).join('\n');
    const toAdd = entries.filter(([k]) => !new RegExp(`^    "${k}":`, 'm').test(body));
    const insert = toAdd.map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
    lines.splice(start + 1, 0, ...insert);
    total += insert.length;
  }
  fs.writeFileSync(p, lines.join(nl), 'utf8');
}
console.log(`Inserted ${total} lines across ${files.length} files.`);
