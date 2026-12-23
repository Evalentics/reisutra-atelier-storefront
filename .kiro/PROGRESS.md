# Project progress: Reisutra Atelier storefront

Read this file first when resuming work in a new Kiro session.

## Branch workflow (agreed with the user)
- `main`: stable code. Everything through v2.2.0 is merged (main at 1074601, tag `v2.2.0` at 7950078).
  Merging into `main` does NOT publish anything.
- **Current working branch: `release-2.4`** (created from `main` at 64d8cdd, after v2.3.0).
  `release-2.3`, `release-2.1`, `develop`, and the phase branches were fully merged and deleted.
- One feature branch at a time. Ask the user before every merge into `main`. Propose a merge when
  the work is finished, Theme Check and `tools/check-schema-values.js` pass, and the preview checks
  pass. Use fast-forward merges. When the user asks, delete the merged branch and start a new one.
- QA builds: push the branch as an unpublished theme (`qa-X.Y`), tag it `qa-X.Y`. Releases: merge
  into `main`, tag `vX.Y.0`, GitHub release, push "Reisutra X.Y (main <sha>)" unpublished.
- Before ANY push: pull the live theme's and the dev theme's editable JSON (config, templates,
  sections, locales), compare by content (count added `disabled` keys), bring user edits into the code.

## DONE 2026-12-23: kids Christmas tee split (store data, no theme change)
- Six ACTIVE kids products (handles kids-dachshund-, kids-road-trip-car-, kids-toy-parade-, kids-winnie-the-pooh-, kids-teddy-bear-stars-, kids-rocking-horse-embroidered-t-shirt), Rs 599 was 749, one Color option each. Owner: no colour in product names or descriptions (more colours later).
- kids-christmas-t-shirt ARCHIVED (Christmas text kept there for next season); redirect /products/kids-christmas-t-shirt -> /collections/kids.
- The new products share the old product's image files (productSet reused them); restoring the old product shows the new alt text.

## DONE: product photo backgrounds (2026-12-22). Guide: docs/photo-backgrounds.md
- Speed: about 45 s per photo is the birefnet-general mask model on this laptop CPU (u2net takes 0.5 s). See the guide for faster options.
- Uploaded and verified live: 84 photos on 21 active products (pilot + batch A, user reply "A"). Image order, counts, and variant links unchanged.
- NOT uploaded: batch B (6 unlisted/archived products, 11 photos, edited and ready), Krishna graphic and Son Goku (mask error, rejected), Mrityunjay has 2 videos in its gallery (not photos, nothing to process; earlier note about 2 new photos was wrong).
- 2026-12-23: owner found the kept edge lighting odd; re-processed with a flat #FAF7F2 backdrop (shadow kept next to the tee) and re-uploaded with approval; verify: 84/84 match #FAF7F2.
- Mrityunjay: owner removed hanger, model, size chart photos and videos in the admin (2026-12-23); 3 studio photos remain.
- Verify: `_shots/verify-live-bg.js` (note: sharp stats() ignores extract(); crop to a buffer first).
- Undo per product: `node tools/upload-edited-photos.js --only <handle> --restore`.
## (history) product photo backgrounds, details
Goal: studio/flat-lay product photos get the site background #FAF7F2, keeping the original shadow.
The tee and design must not change (user requirement). Lifestyle and close-up photos are skipped.
- Tools: `tools/download-product-photos.js` (originals + manifest), `tools/photo-bg.py`
  (classify / overrides / process), `tools/upload-edited-photos.js --only <handle> [--restore]`,
  `tools/photo-groups-doc.js` (writes docs/photo-groups.md). Python env: `c:\workspace\codebase\_photo-env`
  (rembg, scipy). Run Python via `cmd /c` with output to a log file.
- Files: `reisutra-media/used-photos/` (150 originals, manifest.json, classification.json,
  group-overrides.json, _masks/, _sheets/), `reisutra-media/used-photos-edited/` (results + sheets).
- Groups: 97 studio (process), 33 lifestyle, 16 close-up (skip); manual corrections in group-overrides.json.
- Masks: union of u2net and birefnet-general (isnet missed off-white tees; u2net alone missed a sleeve).
  Gate: 1-2 solid parts, 15-85% coverage, else the photo is skipped. Design check: pixels inside the
  eroded mask must be byte-identical (changed=0). ALWAYS also check the red mask overlay by eye.
- DONE: pilot Knight and Kitten, 6 photos, approved and uploaded (couple photos rebuilt from the edited singles).
- RUNNING when saved: `photo-bg.py process --all --skip knight-and-kitten-embroidered-oversized-t-shirt`
  in the background, log `c:\workspace\codebase\_process.log`. At save time: 32 OK, 0 FAIL, 14 rejected
  by the mask gate (review these: lines starting "SKIP"). results.json and per-product sheets are written
  only when the run ends; masks are cached, so re-running the same command is quick for finished photos.
- NEXT: (1) if the log has no "exit" line, re-run the process command; (2) review each product's
  `used-photos-edited/<handle>-before-after.jpg` (before | red mask | after) and check the gate-rejected
  photos; (3) send batches to Telegram (`_shots/send-photo.js`, then task-status Blocked + wait-reply);
  (4) upload approved products with `upload-edited-photos.js --only <handle>`; (5) re-run
  photo-groups-doc.js and commit.
## v2.7.0 (2026-12-22): LIVE
- Theme "Reisutra 2.7 (main a7de4f7)", ID 188378546476; rollback Reisutra 2.6 (188372975916). Live editor edits (footer tagline, homepage hero) pulled first.
- Couple options block on templates/product.json (Style: Couple shows Her colour / Her size, sent as line item properties). Browser-tested locally and live.
- Product knight-and-kitten-embroidered-oversized-t-shirt ACTIVE (Online Store, POS, Inbox): 42 variants, SKUs RS-OVT-KNIGHT/KITTEN/KNKTCPL-<OWH|BLK>-<size>, untracked stock; images in reisutra-media/Knight-And-Cat/upload. Not yet in docs/product-content.json or docs/sku-codes.json.
## v2.6.0 (2026-12-22): LIVE
- Theme "Reisutra 2.6 (main b97aab5)", ID 188372975916, published; rollback Reisutra 2.5.1 (188367995180).
- Store: only collections men, women, kids ("Kid's"), fresh-of-the-loom ("New arrivals", used by the homepage row). 7 others deleted with 301 redirects to /collections/all. Menus: main = Men, Women, Kid's, Custom Orders, About, FAQ; footer-shop = Men, Women, Kid's, Custom Orders; footer-collections deleted. Backup docs/collections-menus-backup-*.json.
- Shell: run shopify CLI via cmd /c with output to a file; PowerShell *> can leave the CLI process hanging and holding the log.
## v2.5.0 (2026-12-22): LIVE
- Theme "Reisutra 2.5 (main 3a110ae)", ID 188367995180, published; JSON identical to main; rollback Reisutra 2.4 (188366225708).
- v2.5.1: step images uploaded (write_files now granted), set on order_steps, pushed to the live theme (2 files), theme renamed "Reisutra 2.5.1 (main 6395910)".
- Shell note: shopify CLI can hang in a combined command; run pull/push in the background with a log (*> file) and poll.
- Speed: batch release steps into one command (push, pull, compare, publish, verify).
## v2.4.0 (2026-12-22): LIVE
- User approved qa-2.4, merge, release, and publish. Live theme before: identical to main (no
  editor edits). qa-2.4 = theme 188366160172 (tag `qa-2.4` at 34ed2e0). `release-2.4` merged
  into `main` (fast-forward) at a34420a, tag `v2.4.0`, GitHub release created.
- Theme "Reisutra 2.4 (main a34420a)", ID 188366225708, JSON verified identical to main, PUBLISHED
  with `shopify theme publish --force`. Public site verified. Rollback: Reisutra 2.3 (188347220268).
- Store text APPLIED (`tools/store-text-2.4.js --apply`): Shipping policy, Refund policy, returns
  page, 22 product SEO descriptions, custom product description. Backup before applying:
  `docs/policies/backup-2026-12-22/`.
- Filter data APPLIED 2026-12-22 (`tools/filter-metafields-2.4.js --apply`): 5 definitions
  (custom.material, sleeve_length, embroidery_type, custom_embroidery, fit), 107 values. User
  confirmed Origami = Oversized, 240 GSM; kids gift = 180 GSM pure cotton (set in product-content).
- Main synced with live editor edits (homepage hero images and colours) at 4a25174.
- `custom-embroidery` switched to template "custom" (live, `tools/set-product-template.js`).
- Sizes APPLIED 2026-12-22 (`tools/sizes-2.5.js --apply`, user: add 2XS, label 2XL): 19 active adult
  tees now 2XS/XS/S/M/L/XL/2XL; XXL renamed 2XL (SKUs -2XL); 66 new 2XS variants copied from XS;
  custom product description "Adult sizes 2XS to 2XL". Verified with `tools/verify-sizes-2.5.js`.
  Backups: `docs/sizes-backup-*.json`. Theme: quote form sizes in product.custom.json (branch).
- **Current branch: `release-2.5`** (from main 4a25174). Adult size chart 2XS-2XL from the owner's
  table (`templates/product.json`, size_guide_oversized). Local preview only so far.
- Found: product `custom-embroidery` has template "default" on the store, so the custom template
  (4-step How it works) only shows with `?view=custom`. Asked the user whether to set it to custom.
- Tools: `tools/compare-theme-json.js <pulledDir> [rev]`, `tools/check-theme-text.mjs [themeId]`,
  `tools/product-templates.js`, `tools/gh-release.js <tag> "<title>" [extra]`.
## v2.4 work notes (branch `release-2.4`, now merged)
- Done in code: filters hide with <2 values, sort Featured + price (6a42729); encoding fix (0ca0f78);
  content: free shipping across India, FAQ rewrite, 4-step custom flow (c9e91c9).
  Verified in the preview (http://127.0.0.1:9292): FAQ, custom page `?view=custom`, homepage,
  footer, collections. `/products/custom-embroidery` without `?view=custom` uses the default
  product template locally; the store product uses the custom template.
- Prepared, NOT applied (go live instantly): `tools/store-text-2.4.js` (policies, returns page,
  22 product SEO texts, custom product description) and `tools/filter-metafields-2.4.js`
  (5 definitions, 107 values). Both dry-run by default; `--apply` at release.
  Backups: `docs/policies/backup-2026-12-21/`.
- Waiting on the user: Razorpay partial COD app (keep "prepaid only" text until it works),
  Search & Discovery filters, domestic shipping rate set to free, two filter values to confirm.
  See `docs/MANUAL-TASKS.md` > v2.4. Custom payments guide: `docs/custom-order-payments.md`.
- Preview helpers: `node tools/check-preview.mjs`, `node tools/page-text.mjs <path> [from] [to]`,
  `node tools/sort-options.mjs`.
## Releases
- **v2.3.0 (2026-12-22): LIVE.** `release-2.3` merged into `main` at 8133fef, tag `v2.3.0`, GitHub
  release. Theme "Reisutra 2.3 (main 8133fef)", ID 188347220268, PUBLISHED by me with
  `shopify theme publish --force` at the user's request, after confirming its JSON,
  `assets/app-links.js`, and `layout/theme.liquid` were identical to the phone-tested qa-2.3.
  Public site verified served by 188347220268. Rollback: publish Reisutra 2.2 (188346040620).
  Branch `release-2.3` was then deleted; `release-2.4` is the new working branch.
- Reisutra 2.2 (188346040620) was live before v2.3.0.
- **QA build qa-2.3:** unpublished theme "qa-2.3", ID 188346827052, from `release-2.3` at 17a8133
  (git tag `qa-2.3`). Only change vs live: app links open in the same tab on phones
  (`assets/app-links.js`). JSON identical to live. Waiting for the user's phone test.
  Preview: https://1ykmyw-x0.myshopify.com/?preview_theme_id=188346827052
- **v2.2.0 (2026-12-21): RELEASED, publish pending.** `release-2.1` merged into `main` (fast-forward)
  at 7950078, tag `v2.2.0`, GitHub release created. Theme "Reisutra 2.2 (main 7950078)", ID
  188346040620, pushed UNPUBLISHED; its JSON is identical to the live qa-2.2 (188344926508).
  User UI edits on qa-2.2 (homepage) were pulled first. After the user publishes Reisutra 2.2:
  pull its editor changes before any new push. FAQ page is visible; FAQ and Shipping are in menus.
  Compare script lesson: treat added `disabled` keys as real changes (they hide sections).
- **v2.0.0 (2026-12-21): LIVE.** Theme "Reisutra 2.0 (main f71b3d1)", ID 188336439596, published by
  the user. Backup: Atelier 1.4 (#187120648492), unpublished. Live theme JSON verified identical to `main`
  after publishing. Git tag `v2.0.0`, GitHub release, notes in `CHANGELOG.md`.
- Baseline tag `v1.4-baseline` = commit 7805945 (original pull of Atelier 1.4).

## Current state (last session)
- v2.0.0 is live. Product import `import-3-sizes-and-content.csv` was imported (verified on the store).
- Feature branch `release-2.1` (from `main` at v2.0.0): shop by wearer.
  - Done in code: wearer tags in `docs/product-content.json`, homepage `shop_for` section
    (collections `men`, `women`, `kids`), `templates/collection.women.json` with a fit tip.
  - APPLIED to the store with `tools/admin-setup-2.1.js --apply` (Dev Dashboard app, client
    credentials in user env vars SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET, never printed):
    wearer tags on 19 products; collections men (18, DAD first), women (18, MAMA first, template
    women), kids (2), all published; main menu replaced (backup in `docs/menu-backup-main-menu-*.json`).
    Menu: Men, Women, Kids, Custom Orders, Collections (Otaku, Divine, Origin, Keepsakes, Fresh Off
    the Loom, Hoodies), About. FAQ left out until /pages/faq exists.
  - The menu and collections are store data, so they are already live on the v2.0 theme. The
    Shop for tiles and the Women fit tip appear when v2.1 is published.
  - Still on the user: Search & Discovery Tag filter (no API).
  - Homepage custom order section photo and links were added, then reverted at the user's request
    (placeholder image kept; only the "Start a custom order" button links to the product).
  - **QA build:** unpublished theme "qa-2.1", ID 188342567212, from commit ca04d51 (git tag `qa-2.1`).
    Preview: https://1ykmyw-x0.myshopify.com/?preview_theme_id=188342567212
    Verified: home (Shop for tiles), Women (fit tip), Men, and a product page render on it.
    **qa-2.1 is now LIVE** (published by the user). Reisutra 2.0 (#188336439596) is the backup.
    Editor changes made on qa-2.1 (homepage only: portrait tiles, Shop for aligned right, 16
    products in Fresh off the loom, custom order image linked to Custom Embroidery, solid Our story
    button) were pulled into `release-2.1` at 8d4d19a. Branch JSON = live theme JSON (103 files).
    Next: ask to merge `release-2.1` into `main`, tag `v2.1.0`, GitHub release.
  - **Footer redesign (on `release-2.1`, after qa-2.1; NOT live, NOT merged; user said don't merge yet):**
    charcoal footer built from theme blocks in `sections/footer-group.json`; logo section disabled.
    Store menus footer-shop, footer-collections, footer-help were created (unused by the live theme).
    Defaults chosen because the user skipped the questions: no address shown (open item), hours
    "10 AM to 6 PM" (no days), newsletter kept, charcoal colour.
  - Delivery facts (from the user): dispatch 2-3 business days; custom 5-7 after mockup approval;
    India delivery 3-7 business days; Rs 99 under Rs 999 (free above, India only - assumed);
    international ships, cost and time at checkout, customer pays duties (assumed); damage
    reported within 48 hours with photos; no support hours shown anywhere.
  - Applied with `tools/pages-policies-2.1.js --apply`: Shipping policy LIVE; FAQ page created
    HIDDEN (handle faq, template faq) because the live theme still has the old FAQ template with
    [X] placeholders. Publish it (`--publish-faq` creates visible; or tick Visible in admin) once
    the updated template is live. App now also has write_online_store_pages, write_legal_policies.
  - Homepage: theme collection tiles section (collection_links_Ut4aMz) disabled; Shop for kept.
  - **QA build qa-2.2:** unpublished theme "qa-2.2", ID 188344926508, from `release-2.1` at 1763865
    (git tag `qa-2.2`). Contains everything in qa-2.1 plus: new footer, filled FAQ template,
    hidden theme tiles. Before the push, the live qa-2.1 had no editor edits since 8d4d19a.
    Preview: https://1ykmyw-x0.myshopify.com/?preview_theme_id=188344926508
    Verified on qa-2.2: home (Shop for shown, theme tiles hidden, new footer), FAQ template
    (facts, no placeholders), Women (fit tip). When it is published: make the FAQ page visible,
    add FAQ + Shipping to menus.
  - Always run `node tools/check-schema-values.js . sections/footer-group.json` (or any changed
    JSON) before pushing: Shopify rejects out-of-step range values that Theme Check misses.
  - After that: verify tiles in the preview, ask to merge into `main`, push unpublished
    "Reisutra 2.1", tag `v2.1.0`, release.
- Photo clean-up (flat lays only, remove hanger and model shots): ON HOLD by the user.
- Merged into `main` with user approval: palette (off-white + charcoal, terracotta accent),
  WhatsApp product-link fix, charcoal logo, and the user's editor edit (hero subtitle colour = color2).
- Editor changes do NOT sync back automatically. Before every merge, pull the dev theme's JSON
  (`shopify theme pull --theme 188316025132 --only ...`), compare by content, and bring in real edits.
- User will review all phases at once. Their to-do list: `docs/MANUAL-TASKS.md`.
- Live theme untouched. Nothing published.
- Local preview server stops when Kiro restarts. Start it again with the command under "Local preview".
- To resume: `git checkout release-2.4`, start the preview, then continue from `docs/MANUAL-TASKS.md`.
- Publishing plan once approved: merge the feature branch into `main`, then
  `shopify theme push --unpublished` to a NEW theme for a final check, then publish from the admin.
  Never push directly to the live theme ID.

## Goal
Make the Shopify store look more professional by improving the theme code.

## Setup (done)
- Shopify CLI 5.2.8 installed globally with npm. Node v22.14.0, Git 2.56.1.
- Logged in to the store `1ykmyw-x0.myshopify.com` through Shopify CLI (browser login, session stored locally).
- Repo: https://github.com/Evalentics/reisutra-atelier-storefront (branch `main`).
- Local path: `c:\workspace\codebase\reisutra-atelier-storefront`.
- Baseline commit `7805945`: pull of the live theme "Atelier 1.4" (#187120648492), 510 files. Pushed to GitHub.
- GitHub credentials are saved in Git Credential Manager, so pushes work without a prompt.

## Themes on the store
- Live: Atelier 1.4 (#187120648492). Never run `theme dev` or `theme push` against this ID.
- Development theme used by the local preview: #188316025132.
- Older unpublished themes: 2.2.0, Atelier 1.0 to 1.3.

## Local preview
Run from the repo folder. Do not pass `--theme`, so edits sync only to the development theme:

    shopify theme dev --store 1ykmyw-x0.myshopify.com --path .

Then open http://127.0.0.1:9292.

## Business facts (from the user)
- Embroidered tees and hoodies: custom portraits, anime, nature, divine designs, adult and kids.
- WhatsApp +91 74984 99969, Instagram @reisutra.official.
- No COD. Free shipping above Rs 999. 7-day returns (policy wording still to finalise).
- Wants Judge.me reviews (user installs the app).
- Reference sites: embroo.in, embroprint.in, talonbrown.com.

## Phase plan
1. Fix basics (DONE on branch `phase-1`, awaiting user review in preview).
2. Custom orders: quote form, how-it-works, showcase, FAQ (DONE on branch `phase-2`, awaiting review).
3. Homepage: category tiles, craft story, reviews, Instagram, custom-order call to action.
4. Pages: About, FAQ, Shipping & Returns, Custom Order.
5. Catalog cleanup: duplicate Icarus product, odd prices, collection naming, Size options.

## Phase 1 changes (branch `phase-1`)
- New block `blocks/size-guide.liquid`: modal size chart chosen by product type or tag.
  Product template has 3: oversized (type T-Shirt), kids (type Kid's Clothing), hoodie.
  Measurements are PLACEHOLDERS until the user sends real ones.
- New block `blocks/whatsapp-link.liquid`, snippets `whatsapp-url` and `whatsapp-float`
  (floating button rendered in `layout/theme.liquid`). Theme settings group "WhatsApp".
- Product template: trust strip (group/icon/text blocks), real Care / Shipping & returns /
  The craft accordion text, sample Disclosures block disabled.
- Announcement bar added to header group (terracotta, 2 messages).
- Footer: removed placeholder Facebook and YouTube links.
- Typography: paragraph 12 -> 16px, H2 72 -> 56px.
- New locale keys added to all locales (English fallback) to keep MatchingTranslations clean.
- Theme Check: same 50 warnings as `main`, 0 errors.

## Phase 2 changes (branch `phase-2`, built on `phase-1`)
- Ordering model: Option A, quote first on WhatsApp (user did not pick; A was recommended).
  Custom work is quoted per order; base price from Rs 1,899, set as the product price in admin.
- New block `blocks/custom-quote-form.liquid` + `assets/custom-quote-form.js` (Component):
  design type, garment, size, colour, notes -> opens WhatsApp with a composed message.
  Native GET form fallback posts notes as `text` to wa.me without JavaScript.
- New template `templates/product.custom.json`: quote form instead of buy buttons, custom
  trust strip, How it works (3 steps), showcase (3 image slots, empty until uploads), FAQ.
  Sticky add-to-cart disabled on this template.
- Fixed duplicate nested block IDs in `templates/product.json` (Phase 1 trust strip).
- Photos: originals in `reisutra-media/custom-work`, upload-ready copies in
  `reisutra-media/custom-work/upload` (name photo rotated upright and resized).
- Preview any product with the template: `/products/<handle>?view=custom`.

## Phases 3-5 changes (branch `phase-3-5`, built on `phase-2`)
- Facts found on the live site: returns policy page `/pages/return-exchange-amp-refund`
  (7-day EXCHANGES, no change-of-mind refunds, personalised items not exchangeable after
  production starts, customer pays voluntary exchange shipping), support email
  sales@reisutra.com, hours 10 AM-6 PM, reply within 24h. About Us has the founders' story.
  Shopify policies: shipping and terms 404, refund and contact info empty.
- Copy fixes: "7-day returns" -> "7-day exchanges"; product page links now go to the returns
  page and `/pages/faq` (old `/policies/...` links were broken). Custom page FAQ gained an
  exchange/cancel question.
- Homepage (`templates/index.json`): hero casing fix, value marquee, collection tiles
  (Otaku, Origin, Divine, Keepsakes, Hoodies), "Fresh off the loom" product list, custom order
  section (image empty until upload), craft quote section, Instagram section.
- New page templates: `page.faq.json` (6 topics, [BRACKETED] delivery placeholders),
  `page.about.json` (page content + values + call to action).
- Links to `/products/custom-embroidery` assume that product handle.
- Phase 5 tools (not uploaded to Shopify; see `.shopifyignore`):
  `tools/catalog-audit.js` -> `docs/catalog-cleanup.md`; `tools/add-size-variants.js`
  (+ `tools/test-add-size-variants.js`, 11 passing checks); `docs/policies/shipping-policy.md`.

## Branding update (on `phase-3-5`)
- New logo from `reisutra-media/branding/Elegant RA Monogram Atelier Logo.png` (cream on black sheet).
- Web files generated by `reisutra-media/make-logos.ps1` into `reisutra-media/branding/web`
  (horizontal, stacked, circle monogram in cream/charcoal/terracotta; favicon; social share image).
- User uploaded in the dev theme editor: logo = horizontal terracotta, inverse = horizontal cream,
  favicon = reisutra-favicon-512, mobile logo height 36px. Synced into `config/settings_data.json`.
- Note: `theme dev` did not sync editor changes back automatically; pulled the dev theme's
  settings_data.json with `shopify theme pull --only` and compared before copying.
- Palette (on `develop`): background #FAF7F2 off-white, foreground #1C1C1C charcoal,
  color1 + color3 #803B1D terracotta accent (sale badges, "Shop now" on hero 2), color2 #F1EBE1
  sand surfaces, form and variant borders #8E867A (3:1 on both surfaces), body text = foreground,
  announcement bar charcoal with cream #FAE7CA text, main hero button charcoal.
  All text pairs pass 4.5:1. User still needs to switch the logo to the charcoal version.

## Waiting on the user (Phase 2)
- Create product "Custom Embroidery" (price 1899, template "custom", not in shop collections).
- Upload the 3 photos to Content > Files; then set them in the showcase section.
- Photos of human portrait, couple, and logo work.
- Optional: change currency format from "Rs." to "₹" in Settings > Store details.

## Waiting on the user
- Real size measurements (oversized, regular/half-sleeve, hoodie, kids).
- Policy decisions: delivery times, return shipping cost, refund vs exchange, fee under Rs 999, support email.
- Add Size option to adult products (or approve a CSV), install Judge.me.
- Approve Phase 1 in the preview, then merge `phase-1` into `main` and publish.

## Release 2.8 (branch `release-2.8`)
- Price slider done and tested locally (keyboard, typing, filtering).
- Filter audit: Search & Discovery sends Availability, Price, Color, Product type, Decoration technique.
  Material, Fit, Sleeve length, Embroidery type, Custom embroidery are not enabled. Data is complete.
