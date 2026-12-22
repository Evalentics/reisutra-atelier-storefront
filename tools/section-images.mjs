// Count <img> tags in the local preview between two phrases of a page.
// Usage: node tools/section-images.mjs <path> <startPhrase> <endPhrase>
const [path, start, end] = process.argv.slice(2);
const html = await (await fetch('http://127.0.0.1:9292' + path)).text();
const from = html.indexOf(start);
const to = html.indexOf(end, from + 1);
if (from < 0 || to < 0) { console.log('Phrases not found'); process.exit(1); }
const imgs = [...html.slice(from, to).matchAll(/<img[^>]*?src="([^"]+)"[^>]*?alt="([^"]*)"/g)];
console.log(`${imgs.length} images`);
for (const m of imgs) console.log(` - ${m[1].split('?')[0].split('/').pop()} alt="${m[2]}"`);
