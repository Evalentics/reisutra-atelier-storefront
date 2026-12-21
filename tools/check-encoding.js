#!/usr/bin/env node
// Finds text damaged by a wrong encoding round trip (UTF-8 read as Windows-1252), such as
// "â‚¹" for "₹" or "â€™" for "’". With --fix, repairs the damaged sequences in place.
//
// Usage: node tools/check-encoding.js [--fix]
'use strict';

const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const FIX = process.argv.includes('--fix');

// Windows-1252 bytes 0x80-0x9F map to these code points; everything else maps 1:1 from Latin-1.
const CP1252 = { 0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f };
const toByte = (ch) => { const c = ch.codePointAt(0); return c < 0x100 ? c : CP1252[c]; };
// A damaged sequence: a UTF-8 lead byte (Â-ï) followed by 1-3 continuation bytes, all shown as cp1252.
const DAMAGED = /[\u00c2-\u00ef][\u0080-\u00bf\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192\u02c6\u02dc\u2013\u2014\u2018-\u201e\u2020-\u2022\u2026\u2030\u2039\u203a\u20ac\u2122]{1,3}/g;

function repair(seq) {
  const bytes = [...seq].map(toByte);
  if (bytes.some((b) => b === undefined)) return null;
  const text = Buffer.from(bytes).toString('utf8');
  return text.includes('\ufffd') ? null : text;
}

const hits = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!['.git', 'node_modules', '.shopify'].includes(e.name)) walk(p); continue; }
    if (!/\.(json|liquid|js|mjs|md|css)$/.test(e.name) || p === __filename) continue;
    const text = fs.readFileSync(p, 'utf8');
    let count = 0;
    const fixed = text.replace(DAMAGED, (seq) => { const r = repair(seq); if (r === null) return seq; count++; return r; });
    if (!count) continue;
    hits.push(`${path.relative(root, p)}: ${count} damaged sequence(s)`);
    if (FIX) fs.writeFileSync(p, fixed);
  }
};
walk(root);
console.log(hits.length ? `${FIX ? 'Fixed' : 'Found'}:\n  ${hits.join('\n  ')}` : 'No encoding damage found.');
process.exitCode = hits.length && !FIX ? 1 : 0;
