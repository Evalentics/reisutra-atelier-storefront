# Changelog

Versions follow `MAJOR.MINOR.PATCH`. Version 1.4 is the original Atelier theme the shop ran before
this repository (tagged as the baseline commit `7805945`).
## Store data (2026-12-23, no theme change): Kids' Tractor tee
- New product: Kids' Tractor Embroidered T-Shirt, Rs 599 (was 749), Color White / Black / Navy /
  Orange x ages 0-2 to 11-12 (44 variants), SKUs RS-KDT-TRACT-<COLOUR>-<AGE>Y (new colour code ORG).
  Orange is inventory-tracked with no stock, so it shows as sold out. Same category, filters, and
  channels as the other Kid's tees; in the Kid's collection through the Kids tag
  (`tools/create-kids-tractor.js`).
- Its 7 photos got the flat #FAF7F2 backdrop (design pixels unchanged). The new photos are numbered
  74-80 in the photo manifest, so the numbers in `group-overrides.json` were updated.
## v2.8.0 (2026-12-23)
Released as the theme **Reisutra 2.8**.
- Price filter: dual-thumb slider above the From/To boxes. Dragging or arrow keys update the boxes
  and the results (on release); typing in a box moves the thumb. Slider ends mean "no limit". The
  slider inputs are not submitted, so filter URLs are unchanged (`snippets/price-filter.liquid`,
  `assets/facets.js`).
- Tools: `tools/live-filters.mjs [path]` lists the filters the storefront sends;
  `tools/filter-data-report.js` counts filter metafield values on active products.
## Tools (2026-12-22, no theme change)
Product photo backgrounds: 84 photos on 21 live products now use #FAF7F2. Updated 2026-12-23: the backdrop is flat #FAF7F2 everywhere so photos blend into the page; only the shadow next to the tee is kept (store data, applied with
`tools/upload-edited-photos.js`). Tools: `download-product-photos.js`, `photo-bg.py`, `upload-edited-photos.js`,
`verify-photo-upload.js`, `photo-groups-doc.js`, `photo-inventory.js`. Guide: `docs/photo-backgrounds.md`.
## Store data (2026-12-23, no theme change)
- Kids' Christmas Embroidered T-Shirt split into six products, one per design, with no Christmas
  wording: Dachshund, Road Trip Car, Toy Parade, Winnie the Pooh, Teddy Bear and Stars, Rocking
  Horse. Rs 599 (was 749), ages 0-2 to 11-12 in order, one Color option each (more colours can be
  added later; no colour in names or descriptions), SKUs RS-KDT-<DESIGN>-<COLOUR>-<AGE>Y, same
  photos, category, filters, and sales channels (`tools/split-kids-christmas.js`).
- Old product archived (kept for next season), its link redirects to /collections/kids. Kid's
  collection image alt text no longer says Christmas. `tools/find-store-text.js <word>` searches
  products, collections (incl. image alt), pages, menus, policies, redirects, and files.
## v2.7.0 (2026-12-22)
Released as the theme **Reisutra 2.7**.
- New product block **Couple options**: for variants with Style: Couple, shows "Her colour" and
  "Her size" and sends them with the order as notes (line item properties). Hidden and disabled for
  other variants and products (`blocks/couple-options.liquid`, `assets/couple-options.js`).
- New product: Knight and Kitten Embroidered Oversized T-Shirt (Men - Knight, Women - Kitten
  Knight, Couple; Off White and Black; 2XS-2XL; 1299 was 1499, couple 2499 was 2999), created
  with `tools/create-knight-kitten.js`.
- Editor edits from the live theme kept: footer tagline "Wear your story.", homepage hero image.
## v2.6.0 (2026-12-22)
Shop by wearer only: Men, Women, Kid's, and Custom Orders. Released as the theme **Reisutra 2.6**.
- Homepage: collection links section (Otaku, Origin, Divine, Keepsakes, Hoodies) removed; the
  product row is now headed "New arrivals".
- Footer: the "Collections" menu column removed.
- Store data (`tools/collections-2.6.js`, applied after publishing): Divine, Keepsakes, T-Shirts,
  Hoodies, Origin, Otaku, and Utsav deleted, each redirected to /collections/all; Fresh Of The
  Loom renamed New arrivals (handle kept); Kids renamed Kid's; Icarus Halo v1 tagged Men and
  Women; main menu without Collections; footer Shop without New arrivals; footer-collections
  menu deleted. Backup in `docs/collections-menus-backup-*.json`.
## v2.5.1 (2026-12-22)
- Custom order steps: the four step images (uploaded to Files with alt text); on desktop the
  images and badges line up across cards (CSS subgrid).
## v2.5.0 (2026-12-22)
Released as the theme **Reisutra 2.5**. Tested in the local preview.
### Custom order page
- New section **Custom order steps**: "How it works" as 4 cards (number, title with italic
  words, text, optional image, badge for 50% advance, 50% after approval, free shipping).
  One row with arrows on desktop, 2 per row on tablets, one per row with down arrows on phones.
  Image ratio setting (portrait default). Replaces the text-block "How it works".
- Quote form sizes: 2XS, XS, S, M, L, XL, 2XL, Kids.
- Editor edits from the live theme kept: image carousel, showcase photos.
### Size chart
- Adult oversized tees: 2XS to 2XL in inches (2XS 38/26/7 to 2XL 50/32/10).
### Store data (applied 2026-12-22, live before this release)
- 19 adult tees: new 2XS size in every colour, XXL renamed 2XL (`tools/sizes-2.5.js`).
- Filter data: 5 product metafields, 107 values (`tools/filter-metafields-2.4.js`).
- `custom-embroidery` product uses the custom template.
## v2.4.0 (2026-12-22)
Tested by the shop owner in the local preview, then built as the QA theme qa-2.4 (tag `qa-2.4`).
Released as the theme **Reisutra 2.4**. Partial COD with Razorpay is not part of this release; the
site keeps saying "prepaid only" until it works at checkout.
### Filters and sorting
- Filters hide when fewer than two of their values have products (setting
  `hide_single_option_filters` on the Filters block, on by default). Price and active filters
  always show. New filters (Material, Sleeve length, Embroidery type, Custom embroidery, Fit,
  Color) appear once their data exists and they're added in Search & Discovery.
- Sort list: Featured (default), Price low to high, Price high to low (setting `sort_options`).
  A collection's own default sort also stays in its list.
### Content
- Free shipping across India; international shipping charged at checkout. Replaces "free
  shipping over â‚¹999" in the announcement bar, trust strip, footer, and product pages.
- FAQ rewritten: one continuous unboxing video within 48 hours for damage claims (photos alone
  aren't accepted), size exchange only within 7 days, no refunds for change of mind or wrong size,
  customer pays shipping for a size exchange, WhatsApp number for exchanges. Duplicate
  refund and exchange questions merged.
- Custom orders: 4 steps (idea and 50% advance, mockup within 24 hours, approval and 50% balance,
  delivery within 7 to 10 days of approval) on the custom order page and in the FAQ.
### Fixes
- Custom order page: garbled â‚¹ signs and apostrophes, live since v2.0.0. New check
  `node tools/check-encoding.js [--fix]`.
### Store data (prepared, applied at release)
- `tools/store-text-2.4.js`: Shipping policy, Refund policy (from
  `docs/policies/return-exchange-refund.md`), the returns page, and product SEO descriptions
  (22 products) and the custom product description.
- `tools/filter-metafields-2.4.js`: 5 product metafield definitions and 107 values for the filters.
- Backups of the current policies and pages: `docs/policies/backup-2026-12-21/`
  (`tools/read-store-text-2.4.js`).

## v2.3.0 (2026-12-22)

Fix release. Tested on a phone by the shop owner on the QA build qa-2.3 (tag `qa-2.3`).
Released as the theme **Reisutra 2.3**; theme JSON is unchanged from v2.2.0.

### Fixes
- Phones: Instagram, Pinterest, and WhatsApp links open in the same tab, so Back returns to the
  store instead of a blank tab left behind the app (`assets/app-links.js`, loaded on every page;
  the custom quote form does the same). Desktop keeps opening them in a new tab.
  Tests: `node tools/test-app-links.mjs`.

## v2.2.0 (2026-12-21)

Shop by wearer, a new footer, FAQ and shipping content, and homepage updates. Includes the 2.1
work, which shipped only as the QA builds qa-2.1 and qa-2.2 (tags `qa-2.1`, `qa-2.2`).
Released as the theme **Reisutra 2.2** (see the GitHub release for the theme ID). qa-2.2, which is
identical, was live before it.

### Shop by wearer
- Main menu: Men, Women, Kids, Custom Orders, Collections (Otaku, Divine, Origin, Keepsakes,
  Fresh Off the Loom, Hoodies), About, FAQ.
- New automated collections `men` (18 products, DAD first), `women` (18, MAMA first), and
  `kids` (2). Unisex tees are tagged Men and Women; MAMA Women; DAD Men; kids items Kids.
- Homepage "Shop for" tiles (Men, Women, Kids).
- New `collection.women` template with a fit tip ("most women choose one size down").

### Footer
- Charcoal footer: cream logo and tagline, Shop / Collections / Help menus (collapsible on mobile),
  Talk to us (WhatsApp and email), promises with payment icons, and the copyright, policy, and
  social row. The large logo section is disabled. No newsletter, support hours, or address.
- Store menus `footer-shop`, `footer-collections`, `footer-help` (Help: About us, Returns &
  exchanges, FAQ, Shipping, Contact us).

### FAQ and shipping
- FAQ template filled with confirmed delivery facts: dispatch in 2 to 3 business days, custom
  pieces 5 to 7 business days after mockup approval, India delivery 3 to 7 business days, â‚¹99
  shipping under â‚¹999, international shipping, and damage reports within 48 hours.
- FAQ page `/pages/faq` published. Shipping policy set in Shopify Settings > Policies.

### Homepage (theme editor changes by the shop owner)
- "Shop for" and theme collection tiles in text layout, full width, centred; theme tiles moved
  below "Fresh off the loom" (16 products, H2 heading).
- Custom order image links to Custom Embroidery; "Our story" button solid.
- Featured product, second hero, and "Wear your story" sections hidden.

### Tooling
- Admin API scripts with dry runs: `tools/admin-setup-2.1.js` (tags, collections, main menu),
  `tools/footer-menus-2.1.js`, `tools/pages-policies-2.1.js`, `tools/post-publish-2.2.js`.
  They use a Dev Dashboard app (client credentials grant); secrets stay in environment variables.
- `tools/check-schema-values.js`: validates range and select values that Theme Check misses but
  Shopify rejects on upload.
- Menu backups are written to `docs/menu-backup-*.json` before any menu change.

## v2.0.0 (2026-12-21)

First release from this repository. Published as the live theme **Reisutra 2.0 (main f71b3d1)**,
theme ID `188336439596`. Atelier 1.4 (`187120648492`) is kept unpublished as the rollback.

### Brand
- New RA monogram logo (charcoal on light backgrounds, cream inverse) and favicon.
- New palette: off-white `#FAF7F2`, charcoal `#1C1C1C`, warm sand `#F1EBE1`, terracotta `#803B1D`
  accent. All text colour pairs pass WCAG AA contrast; form borders reach 3:1.
- Body text 12px to 16px; H2 72px to 56px.

### Homepage
- Announcement bar: free shipping above â‚¹999 and custom portrait orders.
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
  photo-specific alt text, and the new Custom Embroidery product (â‚¹1,899, Keepsakes). The old
  Icarus Halo duplicate is left out; it is to be set to draft.

### Still to do by the shop owner
See `docs/MANUAL-TASKS.md`. Main items: collection rule updates and the product import, the
Custom Embroidery template setting, FAQ and About page templates, the shipping policy, and photos.
