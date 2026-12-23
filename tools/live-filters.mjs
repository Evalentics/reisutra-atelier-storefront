// List the filters (and their values with product counts) that a collection page offers.
// Usage: node tools/live-filters.mjs [path=/collections/all] [base=https://reisutra.com]
// Reads the storefront's filter inputs, so it shows what Search & Discovery has enabled.
const [p = '/collections/all', base = 'https://reisutra.com'] = process.argv.slice(2);
const html = await (await fetch(`${base}${p}${p.includes('?') ? '&' : '?'}cb=${Date.now()}`)).text();
const groups = new Map();
for (const m of html.matchAll(/<input[^>]*name="(filter\.[^"]+)"[^>]*>/g)) {
  const tag = m[0];
  const value = (tag.match(/value="([^"]*)"/) || [])[1] || '';
  const list = groups.get(m[1]) || new Set();
  list.add(value);
  groups.set(m[1], list);
}
console.log(`${base}${p}`);
for (const [name, values] of groups) console.log(`  ${name}: ${[...values].filter(Boolean).slice(0, 12).join(' | ') || '(range)'}`);
if (!groups.size) console.log('  no filters rendered');
