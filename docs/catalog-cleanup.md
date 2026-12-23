# Catalog cleanup report

> Update 2026-12-23: the Kids' Christmas T-Shirt was archived and the kids tee was split into six products (see CHANGELOG). Notes below about it are history.

Generated 2026-12-21 from https://reisutra.com (public data, read-only). Re-run with `node tools/catalog-audit.js`.

Products: 22. Collections: 8.

## 1. Products without a Size option

Customers can't choose a size on these. Add S, M, L, XL, XXL (see `tools/add-size-variants.js`).

- Icarus Halo Embroidered Oversized T-Shirt V2 — options: Color (Black, Rust, Off White, Lilac)
- Dhairyam – The Courage Within | Embroidered Oversized T-Shirt — options: Color (Black, Rust, Lilac, Off White)
- Custom Baby Clothing Keepsake Varsity T-Shirt – Personalised DAD — options: Color (Black, Off White, Rust)
- Personalized Kids’ Gifts | Custom Embroidery & Thoughtful Keepsakes (kids: use ages instead) — options: Title (Default Title)
- Anya Forger Embroidered Oversized T-Shirt — options: Color (Lilac, Off White, Black)
- Custom Cat Portrait Embroidered T-Shirt — options: Color (Off White)
- Colourpop Frenchie Embroidered Oversized T-Shirt — options: Color (Off White)
- Icarus Halo Embroidered Oversized T-Shirt — options: Color (Black, Rust, Off White, Lilac)
- Beat Keeper | Cream Drumstick Embroidered Oversized T-Shirt — options: Color (Off White, Rust, Black, Lilac)
- MAMA Oversized T-Shirt | Made from Baby Memories — options: Color (Black, Rust, Off White, Lilac)
- Naruto Ramen Embroidered Oversize T-Shirt — options: Color (Rust, Off White, Lilac, Black)
- Camp Under the Stars – Premium Embroidered Terry Cotton T-Shirt — options: Color (Off White, Black, Rust, Lilac)
- Northern Lights Lighthouse Embroidered Tee — options: Color (Off White, Black, Rust, Lilac)
- Wolves Among Sheep Black Embroidered Oversized T-Shirt — options: Color (Rust, Off White, Black, Lilac)
- Zenitsu Embroidered T-Shirt — options: Color (Black, Off White, Rust, Lilac)
- Suryaputra (Son of the Sun) Gold & Red Embroidered Oversized T-Shirt — options: Color (Off White, Black, Rust)
- Mrityunjay Trishul Embroidered Oversized T-Shirt — options: Color (Black, Rust, Off White)
- Origami Crane & Boat Embroidered Half Sleeve Tee — options: Color (Off White, Black, Lilac, Rust)
- Great Wave Embroidered Oversized T-Shirt — options: Color (Black, Off White, Lilac, Rust)
- Swan Lake Cross-Stitch Embroidered Oversized T-Shirt — options: Color (Rust, Off White, Black, Lilac)
- Serenity Flight Embroidered Oversized T-Shirt — options: Color (Lilac, Off White, Black, Rust)

## 2. Possible duplicate products

- **Icarus Halo Embroidered Oversized T-Shirt V2** (from ₹1,870, 13 images, /products/icarus-halo-embroidered-oversized-t-shirt-v2) vs **Icarus Halo Embroidered Oversized T-Shirt** (from ₹1,267, 9 images, /products/icarus-halo-embroidered-oversized-t-shirt)
  - Keep one, move the best photos to it, and delete or draft the other. Add a URL redirect from the removed handle (Online Store > Navigation > URL redirects).

## 3. Prices that look unplanned

Prices ending in 99 or 00 look deliberate. Suggested values are the nearest price ending in 99.

| Product | Current | Suggested | Compare-at |
|---|---|---|---|
| Icarus Halo Embroidered Oversized T-Shirt V2 | ₹1,870 | ₹1,899 | - |
| Icarus Halo Embroidered Oversized T-Shirt | ₹1,267 | ₹1,299 | - |
| Beat Keeper \| Cream Drumstick Embroidered Oversized T-Shirt | ₹1,432 | ₹1,399 | - |
| Northern Lights Lighthouse Embroidered Tee | ₹1,559 | ₹1,599 | - |
| Origami Crane & Boat Embroidered Half Sleeve Tee | ₹1,439 | ₹1,399 | - |

## 4. Title issues

- **Dhairyam – The Courage Within | Embroidered Oversized T-Shirt**: uses "|" separator; other titles use plain names
- **Personalized Kids’ Gifts | Custom Embroidery & Thoughtful Keepsakes**: uses "|" separator; other titles use plain names
- **Beat Keeper | Cream Drumstick Embroidered Oversized T-Shirt**: uses "|" separator; other titles use plain names
- **MAMA Oversized T-Shirt | Made from Baby Memories**: uses "|" separator; other titles use plain names
- **Naruto Ramen Embroidered Oversize T-Shirt**: "Oversize" should be "Oversized"

## 5. Tag issues

- **Kids’ Christmas T-Shirt**: one tag holds several phrases ("Kids Christmas T-Shirts Christmas Embroidered T-Shirts Chris…"). Split it into separate comma-separated tags.
- **Personalized Kids’ Gifts | Custom Embroidery & Thoughtful Keepsakes**: typo "Personlized Gifting" (Personalized).

## 6. Size options out of order

- **Kids’ Christmas T-Shirt** (Size): currently 0-2 Years, 2-3 years, 3-4 years, 4-5 years, 5-6 years, 7-8 years, 11-12 years, 9-10 years, 6-7 years, 8-9 years, 10-11 years. Drag into this order in the product's variant editor: 0-2 Years, 2-3 years, 3-4 years, 4-5 years, 5-6 years, 6-7 years, 7-8 years, 8-9 years, 9-10 years, 10-11 years, 11-12 years.
  - Mixed spelling ("Years" and "years"). Use one style, e.g. "2-3 years".

## 7. Images and descriptions

| Product | Images | Missing alt text | Description length |
|---|---|---|---|
| Icarus Halo Embroidered Oversized T-Shirt V2 | 13 | 13 | 424 chars |
| Kids’ Christmas T-Shirt | 6 | 6 | 456 chars |
| Dhairyam – The Courage Within \| Embroidered Oversized T-Shirt | 4 | 4 | 1462 chars |
| Custom Baby Clothing Keepsake Varsity T-Shirt – Personalised DAD | 4 | 4 | 3012 chars |
| Personalized Kids’ Gifts \| Custom Embroidery & Thoughtful Keepsakes | 4 | 4 | 1376 chars |
| Anya Forger Embroidered Oversized T-Shirt | 6 | 6 | 1066 chars |
| Custom Cat Portrait Embroidered T-Shirt | 2 | 2 | 761 chars |
| Colourpop Frenchie Embroidered Oversized T-Shirt | 2 | 2 | 1586 chars |
| Icarus Halo Embroidered Oversized T-Shirt | 9 | 9 | 424 chars |
| Beat Keeper \| Cream Drumstick Embroidered Oversized T-Shirt | 8 | 8 | 1504 chars |
| MAMA Oversized T-Shirt \| Made from Baby Memories | 8 | 8 | 1198 chars |
| Naruto Ramen Embroidered Oversize T-Shirt | 9 | 9 | 396 chars (short) |
| Camp Under the Stars – Premium Embroidered Terry Cotton T-Shirt | 10 | 10 | 2045 chars |
| Northern Lights Lighthouse Embroidered Tee | 5 | 5 | 738 chars |
| Wolves Among Sheep Black Embroidered Oversized T-Shirt | 8 | 8 | 304 chars (short) |
| Zenitsu Embroidered T-Shirt | 9 | 9 | 1140 chars |
| Suryaputra (Son of the Sun) Gold & Red Embroidered Oversized T-Shirt | 7 | 7 | 1229 chars |
| Mrityunjay Trishul Embroidered Oversized T-Shirt | 8 | 8 | 1104 chars |
| Origami Crane & Boat Embroidered Half Sleeve Tee | 8 | 8 | 581 chars |
| Great Wave Embroidered Oversized T-Shirt | 8 | 8 | 716 chars |
| Swan Lake Cross-Stitch Embroidered Oversized T-Shirt | 9 | 9 | 755 chars |
| Serenity Flight Embroidered Oversized T-Shirt | 10 | 10 | 1166 chars |

Alt text describes the photo for screen readers and image search, e.g. "Black oversized tee with gold Naruto ramen embroidery on the chest".

## 8. Collections

| Collection | Handle | Products | Notes |
|---|---|---|---|
| Divine | sutra-of-power | 5 | no collection image (used by the homepage collection tiles); no description; title and handle differ ("sutra-of-power") |
| Fresh Of The Loom | fresh-of-the-loom | 17 | rename to "Fresh Off the Loom"; keep the handle so links keep working; no collection image (used by the homepage collection tiles) |
| Hoodies | hoodies | 1 | only 1 product; add more or hide it from menus; no collection image (used by the homepage collection tiles); no description |
| Keepsakes | sutra-keepsakes | 7 | no collection image (used by the homepage collection tiles); title and handle differ ("sutra-keepsakes") |
| Origin | reisutra-origin | 9 | no collection image (used by the homepage collection tiles); no description; title and handle differ ("reisutra-origin") |
| Otaku | sutra-inked-anime-embroidery | 4 | no collection image (used by the homepage collection tiles); title and handle differ ("sutra-inked-anime-embroidery") |
| T-Shirts | t-shirts | 26 | no collection image (used by the homepage collection tiles); no description |
| Utsav | utsav | 1 | only 1 product; add more or hide it from menus; no collection image (used by the homepage collection tiles) |

### Products only in "T-Shirts" (no themed collection)

None.

