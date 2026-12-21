// List sort options rendered on collection pages in the local preview.
// Usage: node tools/sort-options.mjs [path...]
const paths = process.argv.slice(2);
if (!paths.length) paths.push('/collections/all', '/collections/men');
for (const p of paths) {
  const html = await (await fetch('http://127.0.0.1:9292' + p)).text();
  const found = new Set();
  for (const m of html.matchAll(/name="sort_by"[^>]*?value="([^"]*)"/g)) found.add('input ' + m[1]);
  for (const m of html.matchAll(/value="([^"]*)"[^>]*?name="sort_by"/g)) found.add('input ' + m[1]);
  for (const m of html.matchAll(/<option[^>]*value="([a-z-]+)"[^>]*>\s*([^<]*)/g)) found.add('option ' + m[1] + ' => ' + m[2].trim());
  console.log(p, [...found]);
}
