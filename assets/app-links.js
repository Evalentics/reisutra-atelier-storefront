/**
 * App links on touch devices.
 *
 * Links to Instagram, Pinterest, and WhatsApp open the native app on phones. When such a link
 * opens in a new tab, the tab stays blank behind the app, and the Back button returns to that
 * blank tab instead of the store. On touch devices this opens those links in the same tab, so
 * Back returns to the page the shopper left. Desktop keeps the new-tab behaviour.
 *
 * One delegated listener covers every link on the page, including links added later.
 */

const APP_HOSTS = [/(^|\.)instagram\.com$/, /(^|\.)pinterest\.[a-z.]+$/, /^pin\.it$/, /^wa\.me$/, /(^|\.)whatsapp\.com$/];

/**
 * @param {string} href
 * @returns {boolean} Whether the URL is handled by a native app on phones.
 */
export function opensNativeApp(href) {
  try {
    const { hostname } = new URL(href, window.location.href);
    return APP_HOSTS.some((pattern) => pattern.test(hostname));
  } catch {
    return false;
  }
}

/** @returns {boolean} Whether the primary input is touch (phones and tablets). */
export function isTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches;
}

if (!window.__reisutraAppLinks) {
  window.__reisutraAppLinks = true;
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[target="_blank"][href]') : null;
    if (!(link instanceof HTMLAnchorElement)) return;
    if (!isTouchDevice() || !opensNativeApp(link.href)) return;
    event.preventDefault();
    window.location.assign(link.href);
  });
}
