// Print the visible text of a local preview page between two phrases.
// Usage: node tools/page-text.mjs <path> [startPhrase] [endPhrase]
const [path = '/', start, end] = process.argv.slice(2);
const html = await (await fetch('http://127.0.0.1:9292' + path)).text();
const text = html
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ');
const from = start ? text.indexOf(start) : 0;
const to = end ? text.indexOf(end, from + 1) : text.length;
console.log(text.slice(Math.max(0, from), to < 0 ? undefined : to));
