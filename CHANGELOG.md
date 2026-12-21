# Changelog

Versions follow `MAJOR.MINOR.PATCH`. Version 1.4 is the original Atelier theme the shop ran before
this repository (tagged as the baseline commit `7805945`).

## v2.1.0 (in progress, branch `release-2.1`)

### Footer (after qa-2.1)
- New charcoal footer: cream logo and tagline, "Join the atelier" newsletter, Shop / Collections /
  Help menus (collapsible on mobile), Talk to us (WhatsApp, email, hours), promises with payment
  icons, and the copyright, policy, and social row. The large logo section is disabled.
- New store menus `footer-shop`, `footer-collections`, `footer-help` (created with
  `tools/footer-menus-2.1.js`). FAQ and Shipping links are added once those pages exist.
- `tools/check-schema-values.js` validates range and select values in theme JSON, which Theme Check
  does not catch but Shopify rejects on upload.

### Shop by wearer
- Main navigation moves to Men / Women / Kids / Custom Orders. The themes (Otaku, Divine, Origin,
  Keepsakes) stay as the second layer: collection tiles, filters, and a Collections menu item.
- Homepage: new "Shop for" tiles (Men, Women, Kids) under the value strip.
- New `collection.women` template: the standard collection page with a fit tip
  ("most women choose one size down").
- Product content: wearer tags. Unisex tees are tagged Men and Women; MAMA Women; DAD Men;
  kids products Kids. Custom Embroidery stays under Custom Orders.

## v2.0.0 (2026-12-21)

First release from this repository. Published as the live theme **Reisutra 2.0 (main f71b3d1)**,
theme ID `188336439596`. Atelier 1.4 (`187120648492`) is kept unpublished as the rollback.

### Brand
- New RA monogram logo (charcoal on light backgrounds, cream inverse) and favicon.
- New palette: off-white `#FAF7F2`, charcoal `#1C1C1C`, warm sand `#F1EBE1`, terracotta `#803B1D`
  accent. All text colour pairs pass WCAG AA contrast; form borders reach 3:1.
- Body text 12px to 16px; H2 72px to 56px.

### Homepage
- Announcement bar: free shipping above ₹999 and custom portrait orders.
- Scrolling value strip, collection tiles (Otaku, Origin, Divine, Keepsakes, Hoodies), and a
  "Fresh off the loom" product list.
- New sections: custom order call to action, "Why embroidery" craft quote, Instagram.

### Product page
- Image carousel: thumbnails on desktop, swipe with dots on mobile, fitted to the screen.
- Size guide popup with the real oversized chart (XS to XXL, chest, body length, sleeve length),
  plus kids and hoodie charts.
- 2x2 trust cards: Complimentary Shipping, Shop With Confidence, Safe & Secure Checkout,
  Crafted Never Printed.
- WhatsApp card and floating button; messages include the product link so chats show a preview.
- "The Reisutra difference" strip.
- Real Care, Shipping & exchanges, and The craft text, matching the published exchange policy.
- Share images (`og:image`) served as JPG up to 1200px so link previews load.

### Custom orders
- New `product.custom` template with a WhatsApp quote form (design type, garment, size, colour,
  notes), How it works, a showcase, and an FAQ. No Add to cart on this template.

### Pages
- New `page.faq` template (six topics) and `page.about` template (story, values, call to action).

### Fixes
- Broken links to missing Shopify policies now point to the exchange policy page and the FAQ.
- Removed placeholder Facebook and YouTube footer links.
- Duplicate nested block IDs in the product template.

### Tooling (not part of the theme upload)
- Catalog audit, Size option and SKU generator (17 tests), product content builder,
  `.shopifyignore`, owner task list, shipping policy draft.

### Product data prepared for import (Shopify admin, not the theme)
- `import-3-sizes-and-content.csv`: 22 products, 464 variants, 151 photos. Sizes XS to XXL with
  XXL sold out, SKUs, uniform titles, descriptions, SEO titles and descriptions, collection tags,
  photo-specific alt text, and the new Custom Embroidery product (₹1,899, Keepsakes). The old
  Icarus Halo duplicate is left out; it is to be set to draft.

### Still to do by the shop owner
See `docs/MANUAL-TASKS.md`. Main items: collection rule updates and the product import, the
Custom Embroidery template setting, FAQ and About page templates, the shipping policy, and photos.
