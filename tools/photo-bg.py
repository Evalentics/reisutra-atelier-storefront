"""Product photo backgrounds: sort photos and recolour plain studio backdrops to the site colour.

The tee and the design are never edited. For each photo a mask (rembg) marks the garment; holes
inside the garment outline are filled, so the whole design is always protected. Only background
pixels change, by a colour shift towards the target colour weighted by (1 - mask). A shift keeps
the original shadow and fabric texture of the backdrop, so the garment keeps its natural shadow.
Every result is checked: pixels inside the protected area must be byte-identical to the original.

  python tools/photo-bg.py classify                 # all photos -> classification + labelled sheets
  python tools/photo-bg.py process --only <handle>  # recolour studio photos of one product
  python tools/photo-bg.py process --all            # every product (studio photos only)

Paths: reisutra-media/used-photos (originals + manifest.json), .../_masks, .../_sheets,
reisutra-media/used-photos-edited (results).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2] / 'reisutra-media'
SRC = ROOT / 'used-photos'
OUT = ROOT / 'used-photos-edited'
MASKS = SRC / '_masks'
SHEETS = SRC / '_sheets'
TARGET = np.array([0xFA, 0xF7, 0xF2], dtype=np.float32)  # site background #FAF7F2
PROTECT_ERODE = 4  # px inside the mask edge that must stay byte-identical

_sessions = {}
# isnet-general-use missed most of an off-white tee on a cream backdrop in the pilot; u2net and
# birefnet covered it fully. u2net is fast; birefnet is the fallback when the gate fails.
MODELS = ['u2net', 'birefnet-general']


def session(model):
    if model not in _sessions:
        from rembg import new_session
        _sessions[model] = new_session(model)
    return _sessions[model]


def mask_gate(m):
    """A usable garment mask: 1-2 solid parts (couple photos show two tees) covering 15-85%."""
    solid = ndimage.binary_fill_holes(m > 0.5)
    labels, n = ndimage.label(solid)
    big = [s / solid.size for s in ndimage.sum(solid, labels, range(1, n + 1))] if n else []
    big = [s for s in big if s > 0.01]
    cover = float(solid.mean())
    ok = 1 <= len(big) <= 2 and 0.15 <= cover <= 0.85
    return ok, f'parts={len(big)} coverage={cover:.3f}'


def load_rgb(path):
    img = Image.open(path)
    img.load()
    return img.convert('RGB')


def mask_for(entry):
    """Garment mask in 0..1, cached as PNG. Holes inside the outline are filled."""
    MASKS.mkdir(parents=True, exist_ok=True)
    cache = MASKS / (entry['mediaId'].split('/')[-1] + '.png')
    if cache.exists():
        m = np.asarray(Image.open(cache), dtype=np.float32) / 255.0
    else:
        from rembg import remove
        # Union of both models: a pixel counts as garment if either model says so. In the pilot,
        # u2net alone missed the sleeve of an off-white tee; the union protects it.
        masks = []
        for model in MODELS:
            cut = remove(load_rgb(SRC / entry['file']), session=session(model), only_mask=True)
            masks.append(np.asarray(cut, dtype=np.float32) / 255.0)
        m = np.maximum.reduce(masks)
        Image.fromarray((m * 255).astype(np.uint8)).save(cache)
    solid = ndimage.binary_fill_holes(m > 0.5)
    return np.maximum(m, solid.astype(np.float32))


def measure(entry):
    img = np.asarray(load_rgb(SRC / entry['file']), dtype=np.float32)
    m = mask_for(entry)
    h, w = m.shape
    border = np.concatenate([m[0, :], m[-1, :], m[:, 0], m[:, -1]])
    edge_touch = float((border > 0.5).mean())
    bg = m < 0.05
    coverage = float((m > 0.5).mean())
    if bg.sum() < 500:
        return dict(edge_touch=edge_touch, coverage=coverage, bg_sd=None, bg_mean=None)
    px = img[bg]
    # Remove a smooth gradient (vignette) before measuring texture: compare with a blurred copy.
    blur = np.stack([ndimage.uniform_filter(img[..., c], size=41) for c in range(3)], axis=-1)
    texture = float(np.abs(img - blur)[bg].mean())
    return dict(edge_touch=round(edge_touch, 3), coverage=round(coverage, 3), bg_sd=round(float(px.std()), 1),
                bg_texture=round(texture, 2), bg_mean=[int(v) for v in px.mean(axis=0)])


def group_of(s):
    if s['bg_sd'] is None or s['coverage'] > 0.8:
        return 'closeup'  # fabric fills the frame: there is no backdrop to change
    if s['edge_touch'] > 0.15:
        return 'closeup'
    if s['bg_texture'] > 4.0 or s['bg_sd'] > 22:
        return 'lifestyle'
    return 'studio'


def labelled_sheet(items, out_path, cols=8, w=180, h=225):
    pad, label = 6, 18
    rows = max(1, -(-len(items) // cols))
    sheet = Image.new('RGB', (pad + cols * (w + pad), pad + rows * (h + label + pad)), (128, 128, 128))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype('arial.ttf', 14)
    except OSError:
        font = ImageFont.load_default()
    for i, (num, entry) in enumerate(items):
        thumb = load_rgb(SRC / entry['file'])
        thumb.thumbnail((w, h))
        x, y = pad + (i % cols) * (w + pad), pad + (i // cols) * (h + label + pad)
        sheet.paste(thumb, (x + (w - thumb.width) // 2, y + label + (h - thumb.height) // 2))
        draw.text((x + 2, y + 1), f'#{num}', fill=(255, 255, 255), font=font)
    sheet.save(out_path, quality=80)


def apply_overrides(rows):
    """Manual corrections from used-photos/group-overrides.json (by photo number)."""
    f = SRC / 'group-overrides.json'
    if not f.exists():
        return
    data = json.loads(f.read_text(encoding='utf-8'))
    for g in ['studio', 'lifestyle', 'closeup']:
        for num in data.get(g, []):
            for r in rows:
                if r['num'] == num:
                    r['auto_group'] = r.get('auto_group', r['group'])
                    r['group'] = g


def reapply_overrides():
    rows = json.loads((SRC / 'classification.json').read_text(encoding='utf-8'))
    for r in rows:
        if 'auto_group' in r:
            r['group'] = r.pop('auto_group')
    apply_overrides(rows)
    (SRC / 'classification.json').write_text(json.dumps(rows, indent=2), encoding='utf-8')
    counts = {g: sum(1 for r in rows if r['group'] == g) for g in ['studio', 'lifestyle', 'closeup']}
    print('SUMMARY', json.dumps(counts))


def classify():
    manifest = json.loads((SRC / 'manifest.json').read_text(encoding='utf-8'))
    SHEETS.mkdir(parents=True, exist_ok=True)
    rows = []
    for num, entry in enumerate(manifest['photos'], start=1):
        if not (SRC / entry['file']).exists():
            continue
        s = measure(entry)
        rows.append({'num': num, 'mediaId': entry['mediaId'], 'file': entry['file'], 'product': entry['product'],
                     'status': entry['status'], 'group': group_of(s), **s})
        print(f"#{num} {group_of(s):9} {entry['file']} {s}", flush=True)
    apply_overrides(rows)
    (SRC / 'classification.json').write_text(json.dumps(rows, indent=2), encoding='utf-8')
    by_num = {e['num']: e for e in rows}
    for f in SHEETS.glob('*.jpg'):
        f.unlink()
    for g in ['studio', 'lifestyle', 'closeup']:
        items = [(r['num'], manifest['photos'][r['num'] - 1]) for r in rows if r['group'] == g]
        for i in range(0, len(items), 48):
            labelled_sheet(items[i:i + 48], SHEETS / f'{g}-{i // 48 + 1}.jpg')
    counts = {g: sum(1 for r in rows if r['group'] == g) for g in ['studio', 'lifestyle', 'closeup']}
    print('SUMMARY', json.dumps(counts))


SHADOW_REACH = 0.06  # shadow fades out within this fraction of the shorter image side


def fit_lighting(img, sample):
    """Quadratic fit of the backdrop colour over the image (removes gradients and vignettes)."""
    h, w = sample.shape
    ys, xs = np.nonzero(sample)
    if len(xs) > 40000:
        pick = np.random.default_rng(0).choice(len(xs), 40000, replace=False)
        ys, xs = ys[pick], xs[pick]
    def terms(x, y):
        x = x / w - 0.5
        y = y / h - 0.5
        return np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], axis=-1)
    coef, *_ = np.linalg.lstsq(terms(xs.astype(np.float32), ys.astype(np.float32)), img[ys, xs], rcond=None)
    gy, gx = np.mgrid[0:h, 0:w].astype(np.float32)
    return terms(gx, gy) @ coef  # h x w x 3


def recolour(entry):
    """Flat #FAF7F2 backdrop. Only the shadow next to the garment is kept: the darkening of the
    original backdrop relative to its own lighting, faded out within SHADOW_REACH. Garment pixels
    are kept; edge pixels get their backdrop part swapped by the mask weight."""
    src_path = SRC / entry['file']
    original = load_rgb(src_path)
    img = np.asarray(original, dtype=np.float32)
    m = mask_for(entry)
    gate_ok, gate_info = mask_gate(m)
    if not gate_ok:
        return dict(file=entry['file'], ok=False, skipped=True, reason=f'mask gate failed ({gate_info})')
    h, w = m.shape
    reach = SHADOW_REACH * min(h, w)
    dist = ndimage.distance_transform_edt(m < 0.5)
    far = (m < 0.05) & (dist > reach)
    if far.sum() < 2000:  # little backdrop far from the garment: fit on all backdrop pixels
        far = m < 0.05
    light = np.maximum(fit_lighting(img, far), 1.0)
    lum = img @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    light_lum = light @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    ratio = np.clip(lum / light_lum, 0.0, 1.0)  # < 1 where the backdrop is shadowed
    fade = np.clip(1.0 - dist / reach, 0.0, 1.0) ** 1.5  # 1 at the garment, 0 beyond the reach
    shade = 1.0 - (1.0 - ratio) * fade
    new_bg = TARGET[None, None, :] * shade[..., None]
    old_bg = light * ratio[..., None]
    weight = (1.0 - m)[..., None]
    out = img + (new_bg - old_bg) * weight
    flat = m < 0.05
    out[flat] = new_bg[flat]
    bg = m < 0.05
    old = np.median(img[bg], axis=0)
    out = np.round(np.clip(out, 0, 255)).astype(np.uint8)
    # Design check: the protected area (mask eroded) must be byte-identical.
    protected = ndimage.binary_erosion(m >= 0.999, iterations=PROTECT_ERODE)
    orig_u8 = np.asarray(original)
    changed = int(np.any(out[protected] != orig_u8[protected], axis=-1).sum())
    out_path = OUT / entry['file']
    out_path.parent.mkdir(parents=True, exist_ok=True)
    res = Image.fromarray(out)
    if src_path.suffix.lower() in ('.jpg', '.jpeg'):
        res.save(out_path, quality=95, subsampling=0)
    else:
        res.save(out_path)
    new_bg = np.median(out[bg], axis=0)
    return dict(file=entry['file'], old_bg='#%02X%02X%02X' % tuple(int(v) for v in old),
                new_bg='#%02X%02X%02X' % tuple(int(v) for v in new_bg), mask=gate_info,
                protected_px=int(protected.sum()), changed_in_protected=changed, ok=changed == 0)


def mask_tint(entry):
    img = np.asarray(load_rgb(SRC / entry['file']), dtype=np.float32)
    m = mask_for(entry) > 0.5
    img[m] = img[m] * 0.5 + np.array([255, 0, 0], dtype=np.float32) * 0.5
    return Image.fromarray(img.astype(np.uint8))


def before_after(results, entries, out_path, w=260, h=325):
    """One row per photo: before | protected area (red) | after."""
    pad = 8
    sheet = Image.new('RGB', (pad + 3 * (w + pad), pad + len(results) * (h + pad)), (128, 128, 128))
    for i, r in enumerate(results):
        imgs = [load_rgb(SRC / r['file']), mask_tint(entries[r['mediaId']]), load_rgb(OUT / r['file'])]
        for j, t in enumerate(imgs):
            t.thumbnail((w, h))
            sheet.paste(t, (pad + j * (w + pad) + (w - t.width) // 2, pad + i * (h + pad) + (h - t.height) // 2))
    sheet.save(out_path, quality=85)


def process(only=None):
    manifest = json.loads((SRC / 'manifest.json').read_text(encoding='utf-8'))
    cls = {r['mediaId']: r for r in json.loads((SRC / 'classification.json').read_text(encoding='utf-8'))}
    # --all skips products already approved and uploaded (the pilot).
    done_products = set(sys.argv[sys.argv.index('--skip') + 1].split(',')) if '--skip' in sys.argv else set()
    todo = [e for e in manifest['photos'] if (only is None or e['product'] == only) and e['product'] not in done_products]
    results = []
    for e in todo:
        g = cls.get(e['mediaId'], {}).get('group')
        if g != 'studio':
            print(f"skip ({g}) {e['file']}")
            continue
        r = recolour(e)
        r['mediaId'] = e['mediaId']
        r['product'] = e['product']
        if r.get('skipped'):
            print(f"SKIP {r['file']} {r['reason']}")
            continue
        results.append(r)
        sys.stdout.flush()
        print(('OK  ' if r['ok'] else 'FAIL') + f" {r['file']} {r['old_bg']} -> {r['new_bg']} {r['mask']} protected={r['protected_px']} changed={r['changed_in_protected']}")
    OUT.mkdir(parents=True, exist_ok=True)
    report = OUT / 'results.json'
    old = json.loads(report.read_text(encoding='utf-8')) if report.exists() else []
    previous = {x['mediaId']: x for x in old}
    for r in results:
        p = previous.get(r['mediaId'], {})
        if p.get('rejected'):  # a manual rejection survives re-runs
            r['ok'] = False
            r['rejected'] = p['rejected']
        if p.get('uploaded'):  # the live photo is the earlier edit until re-uploaded
            r['uploaded'] = True
            r['needs_reupload'] = True
    keep = [x for x in old if x['mediaId'] not in {r['mediaId'] for r in results}]
    report.write_text(json.dumps(keep + results, indent=2), encoding='utf-8')
    entries = {e['mediaId']: e for e in manifest['photos']}
    for product in sorted({r['product'] for r in results}):
        rs = [r for r in results if r['product'] == product]
        name = product + '-before-after.jpg'
        before_after(rs, entries, OUT / name)
        print('SHEET', OUT / name, flush=True)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'classify':
        classify()
    elif cmd == 'overrides':
        reapply_overrides()
    elif cmd == 'process':
        only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
        if only is None and '--all' not in sys.argv:
            sys.exit('Use --only <handle> or --all')
        process(only)
    else:
        sys.exit(__doc__)
