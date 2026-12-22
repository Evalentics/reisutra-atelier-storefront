// Check v2.4 wording on the public storefront, optionally for a preview theme.
// Usage: node tools/check-theme-text.mjs [themeId]
// Preview links answer with a redirect that sets a cookie, so cookies are carried by hand.
const themeId = process.argv[2];
const base = 'https://reisutra.com';
const pages = {
  '/pages/faq': ['unboxing video', 'remaining 50%'],
  '/': ['Free shipping across India'],
  '/products/custom-embroidery': ['50% advance'],
};
async function get(url) {
  let cookie = '';
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { redirect: 'manual', headers: cookie ? { cookie } : {} });
    const set = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
    if (set.length) cookie = [cookie, ...set.map((c) => c.split(';')[0])].filter(Boolean).join('; ');
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { url = new URL(loc, url); continue; }
    return { status: r.status, html: await r.text() };
  }
  throw new Error('Too many redirects');
}
for (const [p, phrases] of Object.entries(pages)) {
  const url = new URL(base + p);
  if (themeId) url.searchParams.set('preview_theme_id', themeId);
  const { status, html } = await get(url);
  const theme = (html.match(/Shopify\.theme\s*=\s*(\{[^;]*\})/) || [])[1];
  const themeName = theme ? (JSON.parse(theme).name || '?') : '?';
  const t = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();
  const res = phrases.map((s) => `${s}: ${t.includes(s.toLowerCase()) ? 'yes' : 'NO'}`).join(', ');
  const old = /free shipping over/.test(t) ? ' | OLD "free shipping over" text' : '';
  console.log(`${p} ${status} [${themeName}] ${res}${old}`);
}
