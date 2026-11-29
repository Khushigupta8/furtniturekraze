import sys, numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W, _ = im.shape
# background colour from the corners
bg = np.median(np.concatenate([im[:40,:40].reshape(-1,3), im[:40,-40:].reshape(-1,3), im[-40:,:40].reshape(-1,3), im[-40:,-40:].reshape(-1,3)]), axis=0)
print('bg', bg)
# flat two-colour logo: find the ink and the gold, then give every pixel one of them plus coverage alpha
lum = im.mean(axis=2); sat = im.max(axis=2) - im.min(axis=2)
ink = np.median(im[lum < np.percentile(lum, 1.5)], axis=0)
gm = (sat > 70) & (lum > 90) & (lum < 200)
gold = np.median(im[gm], axis=0)
print('ink', ink, 'gold', gold)
def proj(c):
    d = bg - c; t = ((bg - im) @ d) / (d @ d)
    t = np.clip(t, 0, 1); res = np.linalg.norm(im - (bg - t[..., None] * d), axis=2); return t, res
ti, ri = proj(ink); tg, rg = proj(gold)
use_gold = rg < ri
a = np.where(use_gold, tg, ti)
a = np.clip((a - 0.05) / 0.9, 0, 1)
fg = np.where(use_gold[..., None], gold, ink) * np.ones_like(im)
rgba = np.dstack([fg, a * 255]).astype(np.uint8)
mask = a > 0.25
rows = np.where(mask.any(1))[0]
def bbox(y0, y1):
    m = mask[y0:y1]; ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
    return (xs[0], y0 + ys[0], xs[-1] + 1, y0 + ys[-1] + 1)
# split into the monogram (top) and the wordmark (bottom) at the widest empty band
gaps = []; prev = rows[0]
for r in rows[1:]:
    if r - prev > 8: gaps.append((prev, r))
    prev = r
print('gaps', gaps)
g = max(gaps, key=lambda t: t[1] - t[0])
mono = bbox(0, g[0] + 1); word = bbox(g[1], H); full = bbox(0, H)
print('mono', mono, 'word', word, 'full', full)
def crop(b, pad):
    x0, y0, x1, y1 = b
    return Image.fromarray(rgba).crop((max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)))
def light(img):
    # cream version for dark backgrounds: dark ink -> cream, gold stays gold
    d = np.asarray(img).astype(np.float32); rgb = d[..., :3]
    lum = rgb.mean(axis=2); sat = rgb.max(axis=2) - rgb.min(axis=2)
    dark = (lum < 110) & (sat < 40)
    rgb[dark] = [247, 242, 237]
    d[..., :3] = rgb; return Image.fromarray(d.astype(np.uint8))
M = crop(mono, 6); Wd = crop(word, 6); F = crop(full, 24)
for name, img in [('fk-logo-mark', M), ('fk-logo-word', Wd), ('fk-logo', F)]:
    img.save(f'{out}/{name}.png', optimize=True)
    img.save(f'{out}/{name}.webp', quality=92, method=6)
    l = light(img); l.save(f'{out}/{name}-light.png', optimize=True); l.save(f'{out}/{name}-light.webp', quality=92, method=6)
# favicons: monogram centred on the brand cream, rounded square
def icon(size, radius_frac=0.22, pad_frac=0.14):
    from PIL import ImageDraw
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(c).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_frac), fill=(247, 242, 237, 255))
    m = M.copy(); inner = int(size * (1 - 2 * pad_frac)); m.thumbnail((inner, inner), Image.LANCZOS)
    c.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2)); return c
for s in (32, 180, 192, 512): icon(s).save(f'{out}/fk-icon-{s}.png', optimize=True)
icon(256).save(f'{out}/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
# social share image 1200x630 on cream
og = Image.new('RGB', (1200, 630), (247, 242, 237)); f2 = F.copy(); f2.thumbnail((820, 460), Image.LANCZOS)
og.paste(f2, ((1200 - f2.width) // 2, (630 - f2.height) // 2), f2); og.save(f'{out}/fk-og.jpg', quality=90)
# preview sheet for checking
sheet = Image.new('RGB', (1400, 700), (247, 242, 237)); sheet.paste(Image.new('RGB', (700, 700), (29, 24, 20)), (700, 0))
a1 = F.copy(); a1.thumbnail((620, 420)); sheet.paste(a1, (40, 40), a1)
b1 = light(F); b1.thumbnail((620, 420)); sheet.paste(b1, (740, 40), b1)
for i, s in enumerate((180, 32)):
    ic = icon(s); sheet.paste(ic, (60 + i * 220, 500), ic)
mk = light(M); mk.thumbnail((140, 140)); sheet.paste(mk, (760, 520), mk)
wd = light(Wd); wd.thumbnail((380, 80)); sheet.paste(wd, (920, 560), wd)
sheet.save(f'{out}/sheet.png')
for n in ('fk-logo-mark', 'fk-logo-word', 'fk-logo'): print(n, Image.open(f'{out}/{n}.png').size)
