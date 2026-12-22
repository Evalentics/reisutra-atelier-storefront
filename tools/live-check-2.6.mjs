// One request each: live homepage links and theme, and one old collection redirect.
const home = await fetch(`https://reisutra.com/?_cb=${Date.now()}`);
const h = await home.text();
const theme = (h.match(/Shopify\.theme\s*=\s*\{[^}]*"name":"([^"]+)"/) || [])[1];
const links = [...new Set((h.match(/href="[^"]*\/collections\/[a-z0-9-]+/g) || []).map((x) => x.replace(/^href="(https?:\/\/[^/]+)?/, '')))];
const nav = [...new Set((h.match(/>\s*(Men|Women|Kid&#39;s|Kid's|Custom Orders|Collections)\s*</g) || []).map((x) => x.replace(/[<>\s]/g, ' ').trim()))];
console.log(`home ${home.status} theme=${theme} links: ${links.join(' ')}\n  nav labels: ${nav.join(', ')}`);
const r = await fetch('https://reisutra.com/collections/sutra-inked-anime-embroidery', { redirect: 'manual' });
console.log(`old Otaku link: ${r.status} -> ${r.headers.get('location')}`);
