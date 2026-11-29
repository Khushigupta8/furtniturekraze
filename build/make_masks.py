"""Fabric masks for product photos: GrabCut isolates the bed, then a colour cluster picks the upholstery."""
import json, os, re, sys, urllib.request, concurrent.futures as cf
import numpy as np, cv2

SCR = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]  # site/assets/masks
os.makedirs(OUT, exist_ok=True); os.makedirs(os.path.join(SCR, 'photos'), exist_ok=True)
CAT = json.load(open(os.path.join(SCR, 'catalog.js'), encoding='utf-8'))
SPEC = json.load(open(os.path.join(SCR, 'spec.json'), encoding='utf-8'))
FAB = dict(re.findall(r"'([A-Za-z ]+)':'(#[0-9a-f]{6})'", open(os.path.join(SCR, 'template.html'), encoding='utf-8').read().split('const FABRICS=')[1].split('};')[0]))
BASE = 'https://bargainbedstore.com/wp-content/uploads/'
TYPES = {'divan', 'ottoman', 'upholstered', 'ambassador', 'wingback', 'sleigh', 'pet', 'box', 'headboard'}
for p in CAT:
    if re.search(r'storage box|blanket box|toy box', p['n'], re.I): p['t'] = 'box'
jobs = [(p, k, path) for p in CAT if p['t'] in TYPES for k, path in enumerate(p['im'])]

def fetch(job):
    p, k, path = job
    fn = os.path.join(SCR, 'photos', f"{p['i']}-{k}.img")
    if not os.path.exists(fn):
        open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(BASE + path, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read())
    return fn
with cf.ThreadPoolExecutor(8) as ex: files = list(ex.map(fetch, jobs))

def lab_of_hex(h):
    rgb = np.uint8([[[int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16)]]])  # BGR
    return cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB)[0, 0].astype(float)

def mask_for(fn, ref_hex):
    img = cv2.imdecode(np.fromfile(fn, np.uint8), cv2.IMREAD_COLOR)
    h0, w0 = img.shape[:2]; s = 640 / max(h0, w0); im = cv2.resize(img, (int(w0 * s), int(h0 * s)), interpolation=cv2.INTER_AREA)
    h, w = im.shape[:2]
    gc = np.zeros((h, w), np.uint8); bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.grabCut(im, gc, (int(.04 * w), int(.10 * h), int(.92 * w), int(.88 * h)), bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    obj = (gc == 1) | (gc == 3)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(float)
    L = lab[..., 0] / 255; A = lab[..., 1] - 128; B = lab[..., 2] - 128; C = np.hypot(A, B)
    bedding = (L > .80) & (C < 10)                     # white / near-white bedding
    cand = obj & ~bedding & (L > .04)
    if cand.sum() < 500: return None, None
    px = lab[cand].astype(np.float32)
    K = 5; _, lbl, cen = cv2.kmeans(px, K, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, .5), 3, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(lbl.ravel(), minlength=K) / len(lbl)
    ref = lab_of_hex(ref_hex) if ref_hex else None
    best, bs = 0, 1e9
    for i in range(K):
        if counts[i] < .08: continue
        if ref is not None:  # chroma closeness to the bed's fabric colour, lightness only loosely
            d = np.hypot(cen[i][1] - ref[1], cen[i][2] - ref[2]) + .25 * abs(cen[i][0] - ref[0]) - 30 * counts[i]
        else: d = -counts[i]
        if d < bs: best, bs = i, d
    c = cen[best]; cl = c[0] / 255; ca, cb = c[1] - 128, c[2] - 128
    dab = np.hypot(A - ca, B - cb)
    tol = 14 if np.hypot(ca, cb) > 12 else 9
    fab = obj & ~bedding & (dab < tol) & (L > cl * .3) & (L < min(.95, cl * 1.7 + .08))
    fab = cv2.morphologyEx(fab.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    fab = cv2.morphologyEx(fab, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, cc, stats, _ = cv2.connectedComponentsWithStats(fab)
    keep = np.zeros_like(fab)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > .004 * h * w: keep[cc == i] = 1
    if keep.sum() < .02 * h * w: return None, None
    m = cv2.GaussianBlur((keep * 255).astype(np.uint8), (5, 5), 0)
    fabL = float(np.median(L[keep > 0]))
    return m, fabL

meta = {}
def run(args):
    (p, k, _), fn = args
    ref = FAB.get((SPEC.get(p['s']) or {}).get('col'))
    try: m, fl = mask_for(fn, ref)
    except Exception as e: return p['s'], k, None, str(e)
    if m is None: return p['s'], k, None, 'no fabric found'
    cv2.imwrite(os.path.join(OUT, f"{p['i']}-{k}.png"), m, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    return p['s'], k, round(fl, 3), None
with cf.ThreadPoolExecutor(6) as ex: res = list(ex.map(run, zip(jobs, files)))
for s, k, fl, err in res:
    if fl is not None: meta.setdefault(s, {})[k] = fl
json.dump(meta, open(os.path.join(SCR, 'masks.json'), 'w'))
print('photos', len(jobs), 'masked', sum(len(v) for v in meta.values()), 'products', len(meta), 'failed', sum(1 for r in res if r[2] is None))
