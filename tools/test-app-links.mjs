// Tests assets/app-links.js with a minimal fake browser (phone and desktop).
// Usage: node tools/test-app-links.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
let failures = 0;
const assert = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) failures++; };

class Element { closest(sel) { return sel.startsWith('a[target="_blank"]') && this.tagName === 'A' && this.target === '_blank' && this.href ? this : this.parent ? this.parent.closest(sel) : null; } }
class HTMLAnchorElement extends Element { constructor(href, target) { super(); this.tagName = 'A'; this.href = href; this.target = target; } }
class Span extends Element { constructor(parent) { super(); this.tagName = 'SPAN'; this.parent = parent; } }

let coarse = true;
let assigned = null;
let handler = null;
globalThis.Element = Element;
globalThis.HTMLAnchorElement = HTMLAnchorElement;
globalThis.window = {
  location: { href: 'https://reisutra.com/', assign: (u) => { assigned = u; } },
  matchMedia: () => ({ matches: coarse }),
};
globalThis.document = { addEventListener: (type, fn) => { if (type === 'click') handler = fn; } };

const mod = await import(pathToFileURL(path.join(here, '..', 'assets', 'app-links.js')).href);
await import(pathToFileURL(path.join(here, '..', 'assets', 'app-links.js')).href + '?again');

const click = (target, extra = {}) => {
  assigned = null;
  let prevented = false;
  handler({ target, button: 0, defaultPrevented: false, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...extra, preventDefault: () => { prevented = true; } });
  return prevented;
};

assert(typeof handler === 'function', 'registers one click listener');
assert(mod.opensNativeApp('https://www.instagram.com/reisutra.official'), 'Instagram is an app link');
assert(mod.opensNativeApp('https://pin.it/1puNImMFB') && mod.opensNativeApp('https://in.pinterest.com/x'), 'Pinterest (pin.it and pinterest.*) is an app link');
assert(mod.opensNativeApp('https://wa.me/917498499969?text=Hi'), 'WhatsApp is an app link');
assert(!mod.opensNativeApp('https://reisutra.com/collections/men') && !mod.opensNativeApp('https://evil-instagram.com.example.org/'), 'store links and look-alike hosts are not');

const insta = new HTMLAnchorElement('https://www.instagram.com/reisutra.official', '_blank');
coarse = true;
assert(click(insta) && assigned === insta.href, 'phone: new-tab Instagram link opens in the same tab');
assert(click(new Span(new HTMLAnchorElement('https://wa.me/917498499969', '_blank'))), 'phone: click on an icon inside a WhatsApp link is handled');
assert(!click(new HTMLAnchorElement('https://reisutra.com/pages/faq', '_blank')) && assigned === null, 'phone: other new-tab links are left alone');
assert(!click(new HTMLAnchorElement('https://www.instagram.com/x', '')) && assigned === null, 'phone: same-tab links are left alone');
assert(!click(insta, { ctrlKey: true }) && assigned === null, 'modifier-key clicks keep the browser default');
coarse = false;
assert(!click(insta) && assigned === null, 'desktop: Instagram still opens in a new tab');

console.log(failures ? `${failures} failing` : 'all checks passed');
process.exitCode = failures ? 1 : 0;
