// Count the custom order step images on the live custom embroidery page.
const r = await fetch(`https://reisutra.com/products/custom-embroidery?_cb=${Date.now()}`, { signal: AbortSignal.timeout(30000) });
const h = await r.text();
const s = h.slice(h.indexOf('custom-steps__list'), h.indexOf('Stitched for'));
const found = [...new Set(s.match(/reisutra-custom-step-\d/g) || [])];
const theme = (h.match(/Shopify\.theme\s*=\s*\{[^}]*"name":"([^"]+)"/) || [])[1];
console.log(`${r.status} theme=${theme || '?'} step images: ${found.length} (${found.join(', ')}) subgrid css: ${/grid-template-rows:\s*subgrid/.test(h) ? 'inline' : 'in stylesheet'}`);
