#!/usr/bin/env node
// Usage: node tools/check-schema-values.js <theme root> <path/to/file.json>
// Checks range and select values in a section group JSON against each block's and section's schema.
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const file = process.argv[3];
const schemaOf = (kind, type) => {
  const p = path.join(root, kind, `${type}.liquid`);
  if (!fs.existsSync(p)) return null;
  const t = fs.readFileSync(p, 'utf8');
  const m = t.match(/\{% schema %\}([\s\S]*?)\{% endschema %\}/);
  return m ? JSON.parse(m[1]) : null;
};
const g = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
const problems = [];
const check = (where, schema, settings) => {
  if (!schema) return;
  for (const s of schema.settings || []) {
    if (!(s.id in (settings || {}))) continue;
    const v = settings[s.id];
    if (s.type === 'range') {
      const ok = typeof v === 'number' && v >= s.min && v <= s.max && Math.abs(((v - s.min) / (s.step || 1)) - Math.round((v - s.min) / (s.step || 1))) < 1e-9;
      if (!ok) problems.push(`${where}.${s.id} = ${v} (range ${s.min}-${s.max} step ${s.step || 1})`);
    }
    if (s.type === 'select' && !s.options.some((o) => o.value === v)) problems.push(`${where}.${s.id} = ${JSON.stringify(v)} (options ${s.options.map((o) => o.value).join('|')})`);
  }
};
const walk = (node, where) => {
  for (const [id, b] of Object.entries(node.blocks || {})) {
    check(`${where}/${id}(${b.type})`, schemaOf('blocks', b.type), b.settings);
    walk(b, `${where}/${id}`);
  }
};
for (const [id, s] of Object.entries(g.sections)) {
  check(`${id}(${s.type})`, schemaOf('sections', s.type), s.settings);
  walk(s, id);
}
console.log(problems.length ? `${problems.length} invalid values:\n  ${problems.join('\n  ')}` : 'All range and select values are valid.');
