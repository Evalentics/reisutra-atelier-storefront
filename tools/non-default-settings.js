#!/usr/bin/env node
// For settings present in a pulled template but missing in git, report the ones whose value
// differs from the schema default of their section or block (real editor edits).
// Usage: node tools/non-default-settings.js <gitRev:path> <pulledFile>
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const [revPath, file] = process.argv.slice(2);
const strip = (s) => s.replace(/^\uFEFF/, '').replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
const a = JSON.parse(strip(execFileSync('git', ['show', revPath], { encoding: 'utf8', maxBuffer: 64 << 20 })));
const b = JSON.parse(strip(fs.readFileSync(file, 'utf8')));
const schemaCache = {};
function schemaFor(kind, type) {
  const key = `${kind}/${type}`;
  if (key in schemaCache) return schemaCache[key];
  const f = path.join(root, kind, `${type}.liquid`);
  let s = null;
  if (fs.existsSync(f)) {
    const src = fs.readFileSync(f, 'utf8');
    const m = src.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
    if (m) s = JSON.parse(m[1]);
  }
  return (schemaCache[key] = s);
}
function defaults(kind, type, parentSchema) {
  let s = schemaFor(kind, type);
  // Section-local block types live in the parent section's schema.
  if (!s && parentSchema && parentSchema.blocks) s = parentSchema.blocks.find((x) => x.type === type) || null;
  const out = {};
  for (const st of (s && s.settings) || []) if (st.id) out[st.id] = st.default;
  return { schema: s, out };
}
const report = [];
function visit(node, gitNode, kind, where, parentSchema) {
  if (!node || !node.type) return;
  const { schema, out } = defaults(kind, node.type, parentSchema);
  for (const [k, v] of Object.entries(node.settings || {})) {
    const inGit = gitNode && gitNode.settings && k in gitNode.settings;
    if (inGit) continue;
    const def = out[k];
    const same = JSON.stringify(v) === JSON.stringify(def) || (def === undefined && (v === '' || v === null || v === false));
    if (!same) report.push(`${where}.${k} = ${JSON.stringify(v).slice(0, 120)} (default ${JSON.stringify(def)})`);
  }
  for (const [id, child] of Object.entries(node.blocks || {})) {
    visit(child, gitNode && gitNode.blocks && gitNode.blocks[id], 'blocks', `${where}.${id}`, schema && schema.blocks ? schema : parentSchema);
  }
}
for (const [id, sec] of Object.entries(b.sections || {})) visit(sec, a.sections && a.sections[id], 'sections', id, null);
console.log(report.length ? report.join('\n') : 'All filled-in settings equal their schema defaults.');
