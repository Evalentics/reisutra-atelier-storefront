// Fetch pages from the local preview and count key phrases.
// Usage: node tools/check-preview.mjs [baseUrl]
const base = process.argv[2] || 'http://127.0.0.1:9292';
const pages = ['/', '/pages/faq', '/products/custom-embroidery', '/collections/all', '/collections/men'];
const checks = {
  '₹999': /₹\s?999|999/g,
  photos: /photos/gi,
  'change of mind': /change[- ]of[- ]mind/gi,
  'free shipping': /free shipping/gi,
  unboxing: /unboxing/gi,
  '50%': /50\s?%/g,
  '7-10 days': /7\s?[–-]\s?10\s+(working\s+)?days/gi,
  mojibake: /\u00e2\u201a\u00b9|\u00e2\u20ac/g,
};
for (const p of pages) {
  try {
    const r = await fetch(base + p, { signal: AbortSignal.timeout(90000) });
    const t = await r.text();
    const text = t.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
    const counts = Object.entries(checks).map(([k, re]) => `${k}=${(text.match(re) || []).length}`).join(' ');
    console.log(`${p} ${r.status} ${counts}`);
  } catch (e) {
    console.log(`${p} ERROR ${e.message}`);
  }
}
