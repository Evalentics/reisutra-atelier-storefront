#!/usr/bin/env node
// Summarise `shopify theme check --output json` (format: { valid, issues: [...] }).
// Usage: shopify theme check --path . --output json | node tools/theme-check-summary.js [--files a,b]
// Prints counts by severity and every issue (or only issues in --files).
'use strict';
let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  const start = input.indexOf('{"valid"');
  if (start < 0) { console.error('No Theme Check JSON found in the input.'); process.exit(2); }
  const data = JSON.parse(input.slice(start, input.lastIndexOf('}') + 1));
  const filesArg = process.argv.indexOf('--files');
  const only = filesArg > 0 ? process.argv[filesArg + 1].split(',') : null;
  const rel = (p) => p.replace(/\\/g, '/').replace(/^.*reisutra-atelier-storefront\//, '');
  const counts = {};
  for (const i of data.issues) counts[i.severity] = (counts[i.severity] || 0) + 1;
  console.log(`valid: ${data.valid}; ${Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(', ') || 'no issues'}`);
  for (const i of data.issues) {
    const f = rel(i.filePath);
    if (only && !only.some((o) => f === o || f.startsWith(o))) continue;
    console.log(`${i.severity} ${f}:${i.startRow + 1} ${i.check}: ${i.message}`);
  }
});
