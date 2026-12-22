#!/usr/bin/env node
// Create a GitHub release for a tag, with the matching CHANGELOG.md section as notes.
// Usage: node tools/gh-release.js <tag> "<title>" [extra notes line]
// The token comes from `git credential fill` and is kept in memory only.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const [tag, title, extra] = process.argv.slice(2);
if (!tag || !title) { console.error('Usage: gh-release.js <tag> "<title>" [extra]'); process.exit(2); }
const REPO = 'Evalentics/reisutra-atelier-storefront';
const cred = execFileSync('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' });
const token = (cred.match(/^password=(.*)$/m) || [])[1];
if (!token) throw new Error('No GitHub credential found.');
const log = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
const start = log.indexOf(`## ${tag} `);
if (start < 0) throw new Error(`No "## ${tag}" section in CHANGELOG.md`);
const next = log.indexOf('\n## ', start + 4);
let body = log.slice(start, next < 0 ? undefined : next).split('\n').slice(1).join('\n').trim();
if (extra) body = `${extra}\n\n${body}`;
(async () => {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'reisutra-release' },
    body: JSON.stringify({ tag_name: tag, name: title, body }),
  });
  const out = await res.json();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${out.message}`);
  console.log(`Release created: ${out.html_url}`);
})().catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
