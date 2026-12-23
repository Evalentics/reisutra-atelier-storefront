"""Turn a photo of a garment (flat, hanging, on a wall) into a flat-lay product photo on #FAF7F2.

The garment pixels are copied unchanged: no colour correction, no retouching, no resizing of the
garment (scale 1.0, whole-pixel placement). Only the background changes, plus a synthetic soft
shadow under the garment. A hanger or other non-garment object is removed by colour: for a
saturated garment (red, blue, ...), pixels whose colour does not match the garment colour are
treated as background. Holes inside the garment outline (embroidery, labels) are filled, so the
whole design is protected. Check: pixels inside the mask (eroded 4 px) must be byte-identical to
the source.

  python tools/flat-lay.py <input image> <output .jpg> [--fill 0.73] [--ratio 1.25] [--keep-colour-gate]

Output canvas is 4:5 (width / height = 1 / ratio); its width is chosen so the garment keeps scale 1.0.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

TARGET = np.array([0xFA, 0xF7, 0xF2], dtype=np.float32)
ROOT = Path(__file__).resolve().parents[2] / 'reisutra-media'
CACHE = ROOT / 'flat-lay' / '_masks'
MODELS = ['u2net', 'birefnet-general']


def rembg_mask(path):
    """Union of two rembg models, cached by file name."""
    CACHE.mkdir(parents=True, exist_ok=True)
    cache = CACHE / (Path(path).stem + '.png')
    if cache.exists():
        return np.asarray(Image.open(cache), dtype=np.float32) / 255.0
    from rembg import new_session, remove
    img = Image.open(path).convert('RGB')
    masks = [np.asarray(remove(img, session=new_session(m), only_mask=True), dtype=np.float32) / 255.0 for m in MODELS]
    m = np.maximum.reduce(masks)
    Image.fromarray((m * 255).astype(np.uint8)).save(cache)
    return m


def largest(mask):
    labels, n = ndimage.label(mask)
    if n <= 1:
        return mask
    sizes = ndimage.sum(mask, labels, range(1, n + 1))
    return labels == (1 + int(np.argmax(sizes)))


def garment_mask(img, rough, colour_gate=True):
    solid = rough > 0.5
    if colour_gate:
        r, g, b = (img[..., i] for i in range(3))
        sat = (r - np.minimum(g, b)) / np.maximum(r, 1)
        core = solid & (r > 80) & (sat > 0.55)
        if core.sum() > 5000:  # a saturated garment: drop everything that is not that colour
            ref_g = np.median(g[core] / r[core])
            ref_b = np.median(b[core] / r[core])
            ok = (np.abs(g / np.maximum(r, 1) - ref_g) < 0.22) & (np.abs(b / np.maximum(r, 1) - ref_b) < 0.22) & (r > 25)
            solid = solid & ok
    solid = ndimage.binary_opening(solid, iterations=2)
    solid = largest(solid)
    solid = ndimage.binary_fill_holes(solid)
    # Smooth the outline (the colour gate leaves a ragged edge), then remove dark fringe pixels
    # in a thin band along the edge (leftovers of a black hanger or wall stripes).
    solid = ndimage.gaussian_filter(solid.astype(np.float32), 2.5) > 0.5
    if colour_gate:
        r, g, b = (img[..., i] for i in range(3))
        sat = (r - np.minimum(g, b)) / np.maximum(r, 1)
        band = solid & ~ndimage.binary_erosion(solid, iterations=7)
        solid = solid & ~(band & ((sat < 0.45) | (r < 60)))
        solid = ndimage.gaussian_filter(solid.astype(np.float32), 1.5) > 0.5
        solid = ndimage.binary_erosion(solid, iterations=1)
    solid = ndimage.binary_fill_holes(largest(solid))
    return solid


def main():
    args = sys.argv[1:]
    src, out = Path(args[0]), Path(args[1])
    fill = float(args[args.index('--fill') + 1]) if '--fill' in args else 0.73
    ratio = float(args[args.index('--ratio') + 1]) if '--ratio' in args else 1.25
    gate = '--no-colour-gate' not in args
    img8 = np.asarray(Image.open(src).convert('RGB'))
    img = img8.astype(np.float32)
    rough = rembg_mask(src)
    solid = garment_mask(img, rough, gate)
    ys, xs = np.nonzero(solid)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    bw, bh = x1 - x0, y1 - y0
    cw = int(round(bw / fill))
    ch = int(round(cw * ratio))
    ox = (cw - bw) // 2 - x0
    oy = int(round(ch * 0.48 - bh / 2)) - y0
    H, W = solid.shape

    # Soft garment alpha: erode 1 px (drops the old background fringe), then feather.
    core = ndimage.binary_erosion(solid, iterations=1)
    alpha_src = ndimage.gaussian_filter(core.astype(np.float32), 0.9)
    alpha_src[ndimage.binary_erosion(solid, iterations=3)] = 1.0

    canvas_a = np.zeros((ch, cw), np.float32)
    canvas_img = np.zeros((ch, cw, 3), np.float32)
    canvas_solid = np.zeros((ch, cw), bool)
    sy0, sy1 = max(0, -oy), min(H, ch - oy)
    sx0, sx1 = max(0, -ox), min(W, cw - ox)
    canvas_a[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox] = alpha_src[sy0:sy1, sx0:sx1]
    canvas_img[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox] = img[sy0:sy1, sx0:sx1]
    canvas_solid[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox] = solid[sy0:sy1, sx0:sx1]

    # Synthetic shadow: a wide soft one offset downwards plus a tight contact shadow.
    base = canvas_solid.astype(np.float32)
    wide = ndimage.gaussian_filter(np.roll(base, int(0.012 * ch), axis=0), 0.018 * cw)
    tight = ndimage.gaussian_filter(np.roll(base, int(0.003 * ch), axis=0), 0.004 * cw)
    shadow = np.clip(0.20 * wide + 0.16 * tight, 0, 0.32)
    background = TARGET[None, None, :] * (1.0 - shadow[..., None])
    result = background * (1 - canvas_a[..., None]) + canvas_img * canvas_a[..., None]
    result8 = np.round(np.clip(result, 0, 255)).astype(np.uint8)

    # Design check: the protected area must be byte-identical to the source.
    prot_src = ndimage.binary_erosion(solid, iterations=4)
    prot = np.zeros((ch, cw), bool)
    prot[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox] = prot_src[sy0:sy1, sx0:sx1]
    moved = np.zeros((ch, cw, 3), np.uint8)
    moved[sy0 + oy:sy1 + oy, sx0 + ox:sx1 + ox] = img8[sy0:sy1, sx0:sx1]
    changed = int(np.any(result8[prot] != moved[prot], axis=-1).sum())

    out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(result8).save(out, quality=95, subsampling=0)
    # Review image: source | protected area in red | result
    tint = img8.astype(np.float32).copy()
    tint[solid] = tint[solid] * 0.5 + np.array([255, 0, 0], np.float32) * 0.5
    review = out.with_name(out.stem + '-review.jpg')
    thumbs = []
    for a in (Image.fromarray(img8), Image.fromarray(tint.astype(np.uint8)), Image.fromarray(result8)):
        a.thumbnail((520, 650))
        thumbs.append(a)
    sheet = Image.new('RGB', (sum(t.width for t in thumbs) + 40, max(t.height for t in thumbs) + 20), (128, 128, 128))
    x = 10
    for t in thumbs:
        sheet.paste(t, (x, 10))
        x += t.width + 10
    sheet.save(review, quality=88)
    print(f'canvas {cw}x{ch}, garment {bw}x{bh} at scale 1.0, protected px {int(prot.sum())}, changed {changed}, ok={changed == 0}')
    print(f'output {out}\nreview {review}')


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main()
