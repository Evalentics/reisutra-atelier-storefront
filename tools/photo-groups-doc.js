#!/usr/bin/env node
// Write docs/photo-groups.md from reisutra-media/used-photos/classification.json.
'use strict';
const fs = require('fs');
const path = require('path');
const rows = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'reisutra-media', 'used-photos', 'classification.json'), 'utf8'));
const done = new Set((() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'reisutra-media', 'used-photos-edited', 'results.json'), 'utf8')).filter((r) => r.uploaded).map((r) => r.mediaId); } catch { return []; } })());
const label = { studio: 'process', lifestyle: 'skip (lifestyle)', closeup: 'skip (close-up)' };
const by = {};
for (const r of rows) (by[r.product] = by[r.product] || []).push(r);
const count = (g) => rows.filter((r) => r.group === g).length;
const out = ['# Product photo groups', '',
  `Background recolouring to #FAF7F2. ${count('studio')} studio photos to process; ${count('lifestyle')} lifestyle and ${count('closeup')} close-up photos are left as they are.`,
  'Numbers match the labelled sheets in `reisutra-media/used-photos/_sheets/`. Manual corrections: `group-overrides.json`.', '',
  '| Product | Status | Process | Skip | Done |', '|---|---|---|---|---|'];
for (const [p, list] of Object.entries(by).sort()) {
  const proc = list.filter((r) => r.group === 'studio');
  const skip = list.filter((r) => r.group !== 'studio');
  out.push(`| ${p} | ${list[0].status.toLowerCase()} | ${proc.map((r) => `#${r.num}`).join(' ') || '-'} | ${skip.map((r) => `#${r.num} ${label[r.group].replace('skip ', '')}`).join(', ') || '-'} | ${proc.filter((r) => done.has(r.mediaId)).length}/${proc.length} |`);
}
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'photo-groups.md'), out.join('\n') + '\n', 'utf8');
console.log(`studio ${count('studio')}, lifestyle ${count('lifestyle')}, closeup ${count('closeup')}, done ${done.size}`);
