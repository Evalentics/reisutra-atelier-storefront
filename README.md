# Reisutra Atelier storefront

Shopify theme for [reisutra.com](https://reisutra.com), an atelier for embroidered T-shirts, hoodies,
and kidswear: anime, divine, and nature designs, plus custom portraits and keepsakes.

The theme is based on Shopify's **Atelier** theme (pulled from the live "Atelier 1.4" theme) and
customised for Reisutra. The current release is **v2.2.0**. See [CHANGELOG.md](CHANGELOG.md).

## Store and themes

| | |
|---|---|
| Store | `1ykmyw-x0.myshopify.com` (domain: reisutra.com) |
| Release theme (v2.2.0) | Reisutra 2.2 (main 7950078), ID `188346040620` |
| Same content, live before v2.2.0 | qa-2.2, ID `188344926508` |
| Rollback | Reisutra 2.0, ID `188336439596` (v2.0.0). Atelier 1.4, ID `187120648492` (original). |

Admin changes (products, collections, menus, pages, policies) are store data: they go live
immediately and apply to every theme. Scripts in `tools/` make them with a dry run first.

## Repository layout

| Path | What it is |
|---|---|
| `assets/ blocks/ config/ layout/ locales/ sections/ snippets/ templates/` | The Shopify theme. |
| `AGENTS.md` | Theme authoring guide (architecture, CSS, JavaScript, accessibility rules). Read before editing the theme. |
| `docs/` | Owner task list, catalog report, policy draft, product content, SKU codes. Not uploaded to Shopify. |
| `tools/` | Node scripts for catalog and product data. Not uploaded to Shopify. |
| `.kiro/PROGRESS.md` | Running project notes and decisions. |
| `.shopifyignore` | Keeps `docs/`, `tools/`, `.kiro/`, and these Markdown files out of theme uploads. |

## Working on the theme

Requirements: Node 20 or later, [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) 3.x, and staff
access to the store.

```sh
# Local preview on a private development theme (never the live theme)
shopify theme dev --store 1ykmyw-x0.myshopify.com --path .

# Lint
shopify theme check --path .
```

Then open http://127.0.0.1:9292.

### Branches and releases

- `main` holds the code that is live, or approved to go live.
- New work goes on one feature branch created from `main`. It is merged back (fast-forward) only
  after Theme Check passes, the preview has been checked, and the shop owner approves.
- Merging does not publish anything. To release:
  1. Pull the live theme's JSON (`shopify theme pull --theme <live id> --only config/* --only templates/* --only sections/*.json`)
     and bring any theme editor changes into the code, so they are not overwritten.
  2. `shopify theme push --unpublished --theme "Reisutra <version> (main <sha>)"`
  3. Review the preview link, then publish from Online Store > Themes.
  4. Tag the release (`vMAJOR.MINOR.PATCH`) and add a section to `CHANGELOG.md`.

Theme editor changes are saved only on the theme where they were made. Always pull them into the
code before pushing a new version.

## Features added for Reisutra

- **Size guide** block (`blocks/size-guide.liquid`): a modal chart chosen by product type or tag.
- **WhatsApp**: floating chat button, product chat card, and links that include the product URL so
  WhatsApp shows a product preview. Number and message in Theme settings > WhatsApp.
- **Custom quote form** (`blocks/custom-quote-form.liquid`, `assets/custom-quote-form.js`) on the
  `product.custom` template: design type, garment, size, colour, and notes open a WhatsApp chat.
- **Templates**: `product.custom` (custom orders), `page.faq`, `page.about`.
- **Brand**: RA monogram logo, off-white and charcoal palette with a terracotta accent.

## Product data tools

Product data lives in Shopify, not in this repository. These scripts turn a product CSV export into
an import file. Exports and generated imports are kept outside the repo.

| Command | Purpose |
|---|---|
| `node tools/catalog-audit.js` | Read-only audit of the live catalog. Writes `docs/catalog-cleanup.md`. |
| `node tools/add-size-variants.js <export.csv> <out.csv> --sizes XS,S,M,L,XL,XXL --out-of-stock XXL --sku-codes docs/sku-codes.json --status active` | Adds a Size option, sold-out sizes, and SKUs (`RS-TYPE-DESIGN-COLOUR-SIZE`). |
| `node tools/test-add-size-variants.js` | Tests for the size tool. |
| `node tools/build-product-content.js review <export.csv>` | Writes `docs/product-content-review.md` from `docs/product-content.json`. |
| `node tools/build-product-content.js apply <export.csv> <base.csv> <out.csv>` | Applies titles, descriptions, SEO, tags, and image alt text to an import file. |

Import in Shopify admin > Products > Import with "Overwrite products with matching handles" ticked.
Collections are automated by tag: Otaku, Divine, Origin, Keepsakes, Utsav, and Fresh Off the Loom.

## Owner tasks

Admin-only work (policies, pages, menus, apps, product photos) is tracked in
[docs/MANUAL-TASKS.md](docs/MANUAL-TASKS.md).
