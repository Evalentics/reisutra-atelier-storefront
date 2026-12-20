# Project progress: Reisutra Atelier storefront

Read this file first when resuming work in a new Kiro session.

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
2. Custom orders: portrait template with photo upload, how-it-works, WhatsApp quote flow.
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

## Waiting on the user
- Real size measurements (oversized, regular/half-sleeve, hoodie, kids).
- Policy decisions: delivery times, return shipping cost, refund vs exchange, fee under Rs 999, support email.
- Add Size option to adult products (or approve a CSV), install Judge.me.
- Approve Phase 1 in the preview, then merge `phase-1` into `main` and publish.
