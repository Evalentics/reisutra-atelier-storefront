// List /collections/ links on a page (local preview by default, or a full base URL).
// Usage: node tools/check-collection-links.mjs [path=/] [base=http://127.0.0.1:9292]
const [p = '/', base = 'http://127.0.0.1:9292'] = process.argv.slice(2);
const h = await (await fetch(base + p + (p.includes('?') ? '&' : '?') + '_cb=' + Date.now())).text();
const links = [...new Set((h.match(/href="[^"]*\/collections\/[a-z0-9-]+/g) || []).map((x) => x.replace(/^href="(https?:\/\/[^/]+)?/, '')))];
const text = h.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ');
console.log(`${p}: ${links.join(' ')}`);
console.log(`  "New arrivals": ${/New arrivals/.test(text) ? 'yes' : 'no'}, "Fresh off the loom": ${/Fresh off the loom/i.test(text) ? 'yes' : 'no'}, footer "Collections" heading: ${/>\s*Collections\s*</.test(h) ? 'yes' : 'no'}`);
