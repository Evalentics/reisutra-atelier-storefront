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

## Next steps
1. Read `AGENTS.md` in the repo root (theme guidance).
2. Review the theme: homepage, product, and collection templates, typography and color settings, mobile layout, speed, SEO, accessibility.
3. Give the user a prioritized list of improvements and get approval before changing code.
4. Make changes in Git commits on a branch, check them in the preview, and push.

## Open questions for the user
- What the store sells, and what feels unprofessional about the site now.
- Brand colors, fonts, or reference sites.
