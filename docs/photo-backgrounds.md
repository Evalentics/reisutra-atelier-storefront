# Product photo backgrounds
How the product photos were given one background colour (#FAF7F2, the site's page colour) without
touching the tee or the design. Tools live in `tools/`; photos and results live outside the repo in
`reisutra-media/`.

## Rules
- Only studio and flat-lay photos change. Lifestyle photos (models, hangers, outdoor), close-ups
  and infographics are skipped (`docs/photo-groups.md` lists each photo).
- The tee and the design are never edited. A mask marks the garment (holes inside the outline are
  filled, so the whole design is protected). Only pixels outside the mask are shifted towards
  #FAF7F2, which keeps the original soft shadow. After editing, every pixel inside the mask (eroded
  by 4 px) must be byte-identical to the original, or the photo is rejected.
- No resizing, reshaping, colour correction or sharpening.
- Every product is reviewed by eye on a sheet: before | protected area in red | after. The check
  above cannot see a mask that misses part of the tee (an off-white sleeve was missed once), so the
  eye check is required.

## Files
| Path | Content |
|---|---|
| `reisutra-media/used-photos/<handle>/NN-<file>` | originals, numbered in gallery order |
| `used-photos/manifest.json` | media ID, product, position, alt text, size, linked variant count |
| `used-photos/classification.json`, `group-overrides.json` | studio / lifestyle / closeup per photo, with manual corrections |
| `used-photos/_masks/`, `_sheets/` | cached masks, labelled contact sheets |
| `used-photos-edited/` | edited photos, `results.json` (ok, uploaded, rejected), review sheets |

## Steps (Python env: `c:\workspace\codebase\_photo-env`, with rembg and scipy)
1. `node tools/download-product-photos.js` downloads every product image and writes the manifest.
   Only images are listed; videos on a product are not touched.
2. `python tools/photo-bg.py classify`, then check `_sheets/` and put corrections in
   `group-overrides.json`; `python tools/photo-bg.py overrides` applies them.
3. `python tools/photo-bg.py process --only <handle>` (or `--all --skip <handle,...>`). Run it in the
   background with output to a log file; it caches masks, so a re-run skips finished photos.
4. Review `used-photos-edited/<handle>-before-after.jpg`. Reject a bad product by setting `ok: false`
   in `results.json`.
5. Send the sheets to the owner, wait for approval.
6. `node tools/upload-edited-photos.js --only <handle>` replaces each photo in place (same media ID,
   so position, alt text and variant links stay) and marks it `uploaded` in `results.json`.
7. `node tools/verify-photo-upload.js` checks the live photos (needs `sharp`; set `NODE_PATH` to a
   folder that has it). Photos with brighter edge lighting can read slightly lighter than #FAF7F2 at
   the very corner; that is expected.
8. `node tools/photo-groups-doc.js` refreshes `docs/photo-groups.md`.

Undo a product: `node tools/upload-edited-photos.js --only <handle> --restore`.

## Mask models and speed
- Mask = union of two rembg models, `u2net` (fast) and `birefnet-general` (accurate). `isnet-general-use`
  missed most of an off-white tee on a cream backdrop; `u2net` alone missed a sleeve.
- Timing on this machine (Intel Core i5-1235U laptop, 15.7 GB RAM, integrated graphics, no GPU
  acceleration for onnxruntime): `u2net` 0.5 s per photo, `birefnet-general` 25 to 50 s per photo
  (the heavy model on CPU; later runs get slower as the laptop heats). Every other step together
  is under 1 s. So about 45 s per photo is almost all `birefnet-general`.
- Faster options, if more photos are processed: run `u2net` first and run `birefnet-general` only
  for tees close in colour to their backdrop (off-white, cream, white), or when the mask check fails;
  or run on a machine with a GPU.

## Results (2026-12-22)
- 150 product photos downloaded; 97 studio, 33 lifestyle, 16 close-up.
- Uploaded and checked: 84 photos on 21 live products (Knight and Kitten first as the pilot).
- Edited but not uploaded: 11 photos on 6 unlisted or archived products.
- Rejected: Krishna graphic and Son Goku (the mask spread below the tee, leaving a white patch).
- Mrityunjay has two videos in its gallery; they are not photos and were never part of this work.

## Gotchas
- PowerShell can leave the Shopify CLI and Python hanging when run in the foreground with other
  commands. Run long jobs with `cmd /c` in the background and a log file, then poll the log.
- `sharp` `stats()` ignores `extract()`; crop to a buffer first (`verify-photo-upload.js` does).
