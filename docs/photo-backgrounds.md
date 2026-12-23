# Product photo backgrounds
How the product photos were given the site's page colour (#FAF7F2) without touching the tee or the
design, so each photo blends into the page with no visible edge. Tools live in `tools/`; photos and
results live outside the repo in `reisutra-media/`.

Owner decisions (2026-12-22): product photos only; studio and flat-lay shots only; keep a soft
shadow under the tee; no reframing or resizing; the design must not change. After the first upload
the owner asked for the background to merge fully with the page (2026-12-23): the backdrop is now
flat #FAF7F2 everywhere, and only the shadow next to the tee is kept.

## Rules
- Only studio and flat-lay photos change. Lifestyle photos (models, hangers, outdoor), close-ups,
  and infographics are skipped (`docs/photo-groups.md` lists each photo).
- The tee and the design are never edited. A mask marks the garment (holes inside the outline are
  filled, so the whole design is protected). After editing, every pixel inside the mask (eroded by
  4 px) must be byte-identical to the original (`changed=0`), or the photo fails.
- No resizing, reshaping, colour correction, or sharpening.
- Every product is reviewed by eye on a sheet: before | protected area in red | after. The pixel check
  cannot see a mask that misses part of the tee (an off-white sleeve was missed once), so the eye
  check is required. A page preview (photos placed on #FAF7F2) shows whether the edges disappear.

## How the background is made
1. Mask: union of two rembg models, `u2net` and `birefnet-general` (a pixel is garment if either says
   so). Gate: 1 or 2 solid parts (couple photos show two tees) covering 15 to 85% of the image.
2. Lighting: a quadratic fit of the original backdrop colour, measured away from the tee, models the
   studio gradient and vignette.
3. Shadow: the original darkening relative to that lighting is kept next to the tee and fades out
   within 6% of the shorter image side. Beyond that, every pixel is exactly #FAF7F2.
4. Edge pixels (partly garment) get their backdrop part swapped by the mask weight, so there is no
   halo of the old colour.
Code: `recolour()` in `tools/photo-bg.py` (`SHADOW_REACH`, `TARGET`).

## Files
| Path | Content |
|---|---|
| `reisutra-media/used-photos/<handle>/NN-<file>` | originals, numbered in gallery order |
| `used-photos/manifest.json` | media ID, product, position, alt text, size, linked variant count |
| `used-photos/classification.json`, `group-overrides.json` | studio / lifestyle / closeup per photo, with manual corrections by photo number |
| `used-photos/_masks/`, `_sheets/` | cached masks, labelled contact sheets |
| `used-photos-edited/` | edited photos, `results.json` (ok, uploaded, rejected, needs_reupload), review sheets |

## Steps (Python env: `c:\workspace\codebase\_photo-env`, with rembg, scipy, pillow, numpy)
1. `node tools/download-product-photos.js [--only <handle>]` downloads every product image and writes
   the manifest. Only images are listed; videos on a product are not touched.
2. `python tools/photo-bg.py classify`, then check `_sheets/` and put corrections in
   `group-overrides.json`; `python tools/photo-bg.py overrides` applies them. Photo numbers follow the
   manifest order, so re-check the overrides after a new download.
3. `python tools/photo-bg.py process --only <handle>` (or `--all [--skip <handle,...>]`). Run it in the
   background with output to a log file; masks are cached, so a re-run is quick. A re-run keeps manual
   rejections and marks already uploaded photos `needs_reupload`.
4. Review `used-photos-edited/<handle>-before-after.jpg`. Reject a product by setting `rejected`
   (with a reason) on its entries in `results.json`.
5. Send the sheets to the owner and wait for approval.
6. `node tools/upload-edited-photos.js --only <handle>` replaces each photo in place (same media ID, so
   position, alt text, and variant links stay) and marks it `uploaded` in `results.json`.
7. `node tools/verify-photo-upload.js [--only <handle>]` checks the live photos: corner colour within
   6 of #FAF7F2 per channel, image order and count (videos ignored), variant links. It needs `sharp`;
   set `NODE_PATH` to a folder that has it.
8. `node tools/photo-groups-doc.js` refreshes `docs/photo-groups.md`.

Undo a product: `node tools/upload-edited-photos.js --only <handle> --restore`.

## Speed
- Timing on this machine (Intel Core i5-1235U laptop, 15.7 GB RAM, no GPU acceleration for
  onnxruntime): `u2net` 0.5 s per photo, `birefnet-general` 25 to 50 s per photo. Everything else is
  about 1 s, so a new photo takes about 45 s; a re-run with cached masks takes a few seconds per photo.
- Faster options for many new photos: run `birefnet-general` only for tees close in colour to their
  backdrop (off-white, cream, white) or when the gate fails, or use a machine with a GPU.

## Results
- 2026-12-22: 150 product photos downloaded; 97 studio, 33 lifestyle, 16 close-up. First upload with
  the original edge lighting kept (84 photos on 21 live products, Knight and Kitten as the pilot).
- 2026-12-23: re-processed with the flat background and re-uploaded; all 84 live photos read #FAF7F2
  at the corner. Edited but not uploaded: 11 photos on 6 unlisted or archived products. Rejected:
  Krishna graphic and Son Goku (the mask spread below the tee, leaving a white patch).
- Mrityunjay: the owner removed the hanger photos, model photo, size chart, and videos in the admin on
  2026-12-23; its 3 studio photos remain. The old entries are still in the manifest.

## Gotchas
- PowerShell can leave the Shopify CLI and Python hanging when run in the foreground with other
  commands. Run long jobs with `cmd /c` in the background and a log file, then poll the log.
- `sharp` `stats()` ignores `extract()`; crop to a buffer first (`verify-photo-upload.js` does).
- A replaced photo keeps its file name, so a file-name check cannot tell old from new; check pixels.
