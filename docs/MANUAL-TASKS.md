# Manual tasks for the shop owner

Everything here happens in the Shopify admin or needs a decision from you. Theme work for
Phases 1 to 5 is done on branch `phase-3-5` and is waiting for your review in the local preview.

Tick items as you go. Items marked **(blocks launch)** must be done before we publish.
## v2.4 (branch `release-2.4`)
- [x] **Filter values confirmed and applied** (2026-12-22): Origami Crane is Oversized and 240 GSM
  French terry; the personalised kids gift is 180 GSM pure cotton. All tees are "Half sleeve",
  so the Sleeve length filter stays hidden until a full-sleeve product or hoodie gets its value.
- [ ] **Search & Discovery filters** (the product data is now in the store).
  Shopify admin > Apps > Search & Discovery > Filters > Add filter, in this order:
  Availability, Price, Color (product option), Fit, Material, Sleeve length, Embroidery type,
  Custom embroidery. Save. The theme hides any filter with fewer than two values.
- [ ] **Default sort of the All products collection** is A-Z, so A-Z also shows in its sort list.
  For Featured only: Products > Collections > All (if it exists) > Sort > Featured. Other
  collections already show Featured and the two price sorts only.
- [ ] **Free shipping across India.** Settings > Shipping and delivery > General shipping rates >
  Domestic (India) zone: set the rate to Free (₹0) with no minimum order, and delete the ₹99 rate.
  Keep the international zone's paid rates. The site says "free shipping across India" from v2.4.
- [ ] **Partial COD (₹199 upfront, rest on delivery) with Razorpay.** Shopify can't split a COD
  payment by itself, so this needs Razorpay's checkout app:
  1. Install [Razorpay COD & Magic Checkout](https://apps.shopify.com/razorpay-checkout) and
     complete onboarding (Razorpay account, KYC, link your store).
  2. In the Razorpay dashboard, Magic Checkout settings, turn on COD and then **Partial COD**
     with a fixed upfront amount of ₹199. Razorpay describes partial COD in
     [this article](https://razorpay.com/blog/partial-payments-partial-cod/); the exact menu names
     can differ, and Razorpay support (magic-checkout-support@razorpay.com) can switch it on.
  3. Place a test order on a phone. Then tell me, and I'll change the "prepaid only" text in the
     FAQ, shipping policy, and product pages to the partial COD wording.
  Until then the site keeps saying "prepaid only".
- [ ] **Custom order payments (50% + 50%):** follow `docs/custom-order-payments.md`.

## A. Review (do this first)

- [ ] **Review everything in the preview** and send one list of changes.
  - Homepage: http://127.0.0.1:9292
  - Product page: http://127.0.0.1:9292/products/naruto-ramen-embroidered-oversized-t-shirt
  - Kids product: http://127.0.0.1:9292/products/kids-rocking-horse-embroidered-t-shirt
  - Custom order page: http://127.0.0.1:9292/products/custom-cat-portrait-embroidered-t-shirt?view=custom
  - FAQ page: http://127.0.0.1:9292/pages/about-us?view=faq
  - About page: http://127.0.0.1:9292/pages/about-us?view=about
- [ ] **Test the custom quote form once**: pick options, tap "Get a quote on WhatsApp", and check the message in WhatsApp.

## B. Information I need from you

- [ ] **Size measurements in inches (blocks launch).** The size charts show placeholder numbers.
  - Oversized tee S to XXL: chest, length, shoulder
  - Half-sleeve tee, if it fits differently
  - Hoodie S to XXL: chest, length, sleeve
  - Kids by age: chest, length
- [ ] **Delivery facts (blocks launch).** Used in the FAQ page and the shipping policy:
  - Dispatch time for ready-to-wear, in business days
  - Stitching time for custom pieces after mockup approval
  - Typical delivery time after dispatch
  - Shipping fee for orders under ₹999
  - Do you ship outside India?
- [ ] **Inventory:** are ready-to-wear tees made to order, or do you hold stock per size?
  This decides how the Size option tool sets inventory.
- [ ] **More work photos:** a human portrait, a couple design, and a logo.

## C. Products (Shopify admin > Products)

- [ ] **Create the "Custom Embroidery" product (blocks launch)**
  - Title: Custom Embroidery. Handle must be `custom-embroidery`, because the homepage,
    About page, and FAQ link to `/products/custom-embroidery`.
  - Price: ₹1,899. The page shows this as "Starting from". Change it any time.
  - Images: pet portrait before/after first, then the name tee and the kids dress.
  - Theme template: **custom**.
  - Don't add it to your normal collections, so quick-add can't put it in the cart without a quote.
- [ ] **Add sizes XS to XXL, with XXL sold out, and new SKUs (blocks launch).** Import files are in
  `reisutra-media\products\` (made from your export, checked against it). SKU format and codes:
  `docs/sku-codes.json`. Confirm the codes and the 3 flagged garment types first.
  1. Products > Import > `import-1-test-naruto.csv`, tick "Overwrite products with matching handles".
     Check the Naruto tee: 6 sizes per colour, XXL sold out, SKUs like RS-OVT-NARUTO-BLK-M.
  2. If it looks right: Products > Import > `import-2-all-active.csv` with the same tick (20 products, 420 variants).
  3. Unlisted, draft, and archived products were left alone.
- [x] Test import (S to XXL) on the Naruto tee worked. The new file replaces it with XS to XXL.
- [x] Oversized size chart: real measurements from the product photos, XS to XXL (theme, on `develop`).
- [ ] **Import sizes and content together:** `reisutra-media\products\import-3-sizes-and-content.csv`
  (21 products: sizes, sold-out XXL, SKUs, titles, descriptions, SEO, tags, alt text for 148 photos).
  Do step "Collection rules" below FIRST. Skip `import-2-all-active.csv` if not imported yet.
- [ ] **After the import, open "Custom Embroidery"** (new product, created by the import) and set
  Theme template to **custom**. Product CSVs can't set the template. Optionally add the upright
  Big Brother photo from `reisutra-media\custom-work\upload\`.
- [ ] **Check tax on Icarus Halo V2:** its 4 variants have "Charge tax" off, unlike every other active product.
- [ ] **Collection rules (before the import):** open each automated collection and set
  "Products must match: any condition", then add "Tag is equal to":
  Otaku -> `Otaku`, Divine -> `Divine`, Origin -> `Origin`, Keepsakes -> `Keepsakes`,
  Utsav -> `Utsav`, Fresh Of The Loom -> `Fresh Off the Loom`. Keep the old conditions until the
  import is done, then remove them. This keeps every collection filled during the change.
- [ ] **Set product weights.** Every variant has 0 g. If shipping rates use weight, set weights
  (bulk editor: Products > select all > Edit products > add the Weight column).
- [x] (Done 2026-12-23: the kids tee was split into six products with ages in order.) **Fix the kids size order.** Open "Kids' Christmas T-Shirt" > Size option, drag ages into
  order (0-2, 2-3, ... 11-12 years), and use one spelling ("years").
- [ ] **Merge the duplicate Icarus Halo products.** Keep one (V2 has 13 photos), move the best photos,
  draft the other, and add a redirect in Online Store > Navigation > URL redirects.
- [ ] **Round odd prices** (suggestions are in `docs/catalog-cleanup.md`): ₹1,870, ₹1,267, ₹1,432, ₹1,559, ₹1,439.
- [ ] **Fix titles:** "Naruto Ramen Embroidered Oversize" -> "Oversized". Consider dropping the "|" in four titles.
- [x] (Kids tee: done 2026-12-23, see above.) **Fix tags:** split the one long tag on "Kids' Christmas T-Shirt" into separate tags; fix "Personlized" -> "Personalized".
- [ ] **Add alt text to product images.** None of the 157 images have it. Example:
  "Black oversized tee with gold Naruto ramen embroidery on the chest".
- [ ] **Lengthen short descriptions:** Naruto Ramen (396 characters) and Wolves Among Sheep (304).
- [ ] **Set product types** for hoodies ("Hoodie") so the hoodie size chart appears automatically.
  For tees that aren't oversized (e.g. the half-sleeve tee), use a different type such as "Regular T-Shirt".

## D. Collections (Products > Collections)

- [ ] **Rename "Fresh Of The Loom" to "Fresh Off the Loom".** Keep the handle; the homepage uses it.
- [ ] **Add a collection image** to Otaku, Origin, Divine, Keepsakes, and Hoodies. The homepage tiles use them.
- [ ] **Add short descriptions** to Divine, Origin, Hoodies, and T-Shirts.
- [ ] **Hoodies and Utsav have 1 product each.** Add more, or hide them from menus until you do.

## E. Pages (Online Store > Pages)

- [ ] **Create an "FAQ" page** with handle `faq` and template **faq**. The content box can stay empty.
  Then replace the [BRACKETED] delivery values in the theme editor (FAQ template > Shipping).
- [ ] **About Us:** set its template to **about**. Your story stays as it is.

## F. Policies (Settings > Policies)

- [ ] **Shipping policy (blocks launch):** currently missing (404). Paste the draft from
  `docs/policies/shipping-policy.md` after filling in the bracketed values.
- [ ] **Refund policy:** currently empty. Paste the text from your page "Return, Exchange & Refund"
  so it also shows at checkout.
- [ ] **Terms of service:** currently missing. Use Shopify's template and review it.
- [ ] **Contact information:** currently empty. Add business name, address, email, and phone.
  Indian e-commerce rules expect this to be visible.

## G. Navigation (Online Store > Navigation)

- [ ] **Main menu:** add "Custom Orders" -> Custom Embroidery product, "FAQ" -> FAQ page,
  and "About" -> About Us.
- [ ] **Footer menus:** add FAQ, Shipping policy, and Return, Exchange & Refund.

## H. Apps and settings

- [ ] **Install Judge.me** (free plan). Import any existing reviews. Then I'll place stars and widgets.
- [ ] **Currency format:** Settings > Store details > Currency display. Change "Rs." to "₹".
- [ ] **Upload the 3 photos** from `reisutra-media\custom-work\upload\` to Content > Files.
  Then I'll put them in the custom page showcase and the homepage custom order section.

## H2. Branding (new logo)

- [x] Theme logo, inverse logo, and favicon uploaded to the development theme.
- [ ] Online Store > Preferences: social sharing image `reisutra-social-share-1200x630.png`.
- [ ] Settings > Brand: logo `reisutra-logo-stacked-charcoal.png`, square logo `reisutra-monogram-circle-charcoal.png`.
- [ ] Settings > Checkout > Customize: horizontal logo.
- [ ] Settings > Notifications > Customize email templates: horizontal logo.
- [ ] Re-export marketing images that show the old logo (pet portrait before/after, kids dress).
- [x] Decided: off-white and charcoal with a terracotta accent (applied on `develop`).
- [ ] Theme editor > Theme settings > Logo and favicon: swap the logo to
  `reisutra-logo-horizontal-charcoal.png` (upload it first). Keep the cream inverse logo.
- [ ] Review the new colours in the preview and approve or ask for changes.

## v2.1 Shop by wearer

**Done for you on 2026-12-21** with `tools/admin-setup-2.1.js`: tags, Men/Women/Kids collections
(published, Women uses the women template, DAD and MAMA first), and the main menu
(FAQ left out until the page exists; Hoodies kept under Collections). Still to do:
- [ ] Search & Discovery > Filters: Tag filter limited to Otaku, Divine, Origin, Keepsakes.
- [x] FAQ page created (handle `faq`, template faq), **hidden** until the updated FAQ template is live.
- [x] Shipping policy set in Settings > Policies (live at /policies/shipping-policy).
- [ ] Decide when to show the FAQ page, then add FAQ and Shipping to the footer Help and main menus.
- [ ] Optional: replace the Men/Women/Kids collection images (they use product photos).

The steps below are kept for reference.

- [ ] **Tag products** (Products, then filter, select all, More actions > Add tags):
  1. Filter Tagged with `Unisex`, select all, add tags `Men, Women` (18 products incl. MAMA and DAD).
  2. MAMA Keepsake: remove tag `Men`. DAD Keepsake Varsity: remove tag `Women`.
  3. Kids products already have the `Kids` tag. Nothing to do.
- [ ] **Create 3 automated collections** with these exact handles (the homepage tiles use them):
  | Title | Handle | Condition |
  |---|---|---|
  | Men | `men` | Tag is equal to `Men` |
  | Women | `women` | Tag is equal to `Women` |
  | Kids | `kids` | Tag is equal to `Kids` |
  Add a collection image to each. On **Women**, set Theme template to **women**.
  Sort: Men and Women "Manually", with DAD first on Men and MAMA first on Women.
- [ ] **Main menu** (Online Store > Navigation > Main menu): Men, Women, Kids, Custom Orders
  (-> Custom Embroidery), Collections (with Otaku, Divine, Origin, Keepsakes, Fresh Off the Loom
  nested under it), About, FAQ.
- [ ] **Filters** (Search & Discovery app > Filters): add a Tag filter limited to Otaku, Divine,
  Origin, Keepsakes, so the Men and Women pages can be filtered by theme. Keep Size and Colour.
- [ ] Tell me when done. I'll check the "Shop for" tiles and pages, then ask to merge `release-2.1`.

## I. Launch

- [x] **v2.0.0 published** on 2026-12-21 as "Reisutra 2.0 (main f71b3d1)". Atelier 1.4 is the backup.
  Items above that are still open now affect the live site, so do the launch blockers first.

## I-old. Launch plan (kept for reference)

I'll merge `phase-3-5` into `main`, push it to a new unpublished theme, and you review it there.
Then you publish it from Online Store > Themes. Your current live theme stays as a backup.
