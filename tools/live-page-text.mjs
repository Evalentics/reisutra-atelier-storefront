// Print the visible text of a live storefront page between two phrases.
// Usage: node tools/live-page-text.mjs <path> [startPhrase] [endPhrase]
const [path = '/', start, end] = process.argv.slice(2);
const html = await (await fetch('https://reisutra.com' + path)).text();
const text = html
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ');
const from = start ? text.indexOf(start) : 0;
const to = end ? text.indexOf(end, from + 1) : text.length;
console.log(from < 0 ? `"${start}" not found` : text.slice(from, to < 0 ? undefined : to));
