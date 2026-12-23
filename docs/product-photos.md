# Product photo backgrounds

How product photos get the site background (#FAF7F2) without touching the garment or the design.
Owner decisions (2026-12-22): product photos only; flat-lay and studio shots only (lifestyle, model,
hanger, outdoor, and close-up photos stay as they are); keep a soft shadow under the tee; no
reframing or resizing; the design must not change.

## What the edit does
- A mask marks the garment. Two models are combined (rembg `u2net` and `birefnet-general`): a
  pixel counts as garment if either model says so, and holes inside the outline are filled.
  `isnet-general-use` missed most off-white tees on cream backdrops; `u2net` alone missed a sleeve.
- Everything outside the garment becomes exactly #FAF7F2, so the photo edge disappears on the page.
  The original lighting gradient of the backdrop is fitted and removed; only the darkening next to
  the garment (its shadow) is kept, fading out within 6% of the shorter image side.
- Garment pixels are not edited. Check on every photo: pixels inside the mask (4 px in from the
  edge) must be byte-identical to the original (`changed=0`), otherwise the photo fails.
- Mask gate: 1 or 2 solid parts (couple photos show two tees) covering 15 to 85% of the image,
  otherwise the photo is skipped. Masks are also checked by eye (red overlay) before uploading.
- Upload replaces each photo in place (same media ID), so position, alt text, and variant links stay.

## Files (outside the repo)
- `reisutra-media/used-photos/`: originals at full resolution, one folder per product, numbered in
  gallery order; `manifest.json` (media ID, product, position, alt, variant links);
  `classification.json` and `group-overrides.json` (studio, lifestyle, close-up); `_masks/`
  (cached masks); `_sheets/` (labelled contact sheets per group).
- `reisutra-media/used-photos-edited/`: edited photos, `results.json` (per photo: ok, uploaded,
  rejected, needs_reupload), and `<handle>-before-after.jpg` review sheets (before | mask | after).

## Steps
Python tools run in `c:\workspace\codebase\_photo-env` (rembg, scipy, pillow, numpy). Run long jobs
through `cmd /c ... > log 2>&1` in the background and poll the log.

1. Download: `node tools/download-product-photos.js [--only <handle>]` (read-only).
2. Sort: `python tools/photo-bg.py classify`, check the sheets in `_sheets/`, put corrections in
   `group-overrides.json` (by photo number), then `python tools/photo-bg.py overrides`.
   Photo numbers follow the manifest order, so re-check the overrides after a new download.
3. Edit: `python tools/photo-bg.py process --only <handle>` or `--all [--skip a,b]`.
4. Review each `<handle>-before-after.jpg`: the red area must cover the whole garment, and the
   after image must have no patches or halos. Reject a product by setting `rejected` in results.json.
5. Upload after the owner approves: `node tools/upload-edited-photos.js --only <handle>`.
   Undo: the same command with `--restore` puts the originals back.
6. Verify live: `node tools/verify-photo-upload.js [--only <handle>]` (needs `sharp`; set
   `NODE_PATH` to a folder where it is installed). It checks the live background colour, image
   order and count (videos are ignored), and variant links.
7. Report: `node tools/photo-groups-doc.js` writes `docs/photo-groups.md`.

## Status (2026-12-22)
See `docs/photo-groups.md` and `.kiro/PROGRESS.md`. Not edited on purpose: lifestyle and close-up
photos, Krishna graphic and Son Goku (mask spread below the tee). Unlisted and archived products
are edited but not uploaded.
