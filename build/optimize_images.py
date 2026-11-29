"""Download every product photo once and write small WebP versions the site serves itself.
s = 480px (cards, search), m = 960px (product thumbnails, ribbon, carousels), l = 1500px (product page main photo + zoom + recolour)."""
import json, os, sys, io, urllib.request, concurrent.futures as cf
from PIL import Image

SCR = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(sys.argv[1], 'assets', 'p')
SRC = os.path.join(SCR, 'full'); os.makedirs(SRC, exist_ok=True); os.makedirs(OUT, exist_ok=True)
CAT = json.load(open(os.path.join(SCR, 'catalog.js'), encoding='utf-8'))
API = {p['slug']: p for f in ('dl/p1.json', 'dl/p2.json') for p in json.load(open(os.path.join(SCR, f), encoding='utf-8'))}
SIZES = {'s': 480, 'm': 960, 'l': 1500}
jobs = []
for p in CAT:
    imgs = [im['src'] for im in (API.get(p['s']) or {}).get('images', [])][:6]
    for k, u in enumerate(imgs): jobs.append((p['i'], k, u))

def work(job):
    pid, k, u = job
    raw = os.path.join(SRC, f'{pid}-{k}')
    if not os.path.exists(raw):
        b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120).read()
        open(raw, 'wb').write(b)
    im = None
    for tag, w in SIZES.items():
        out = os.path.join(OUT, f'{pid}-{k}-{tag}.webp')
        if os.path.exists(out): continue
        if im is None: im = Image.open(raw).convert('RGB')
        c = im.copy(); c.thumbnail((w, w), Image.LANCZOS)
        c.save(out, 'WEBP', quality=80 if tag != 'l' else 84, method=5)
    return pid, k

with cf.ThreadPoolExecutor(8) as ex: done = list(ex.map(work, jobs))
counts = {}
for pid, k in done: counts[pid] = max(counts.get(pid, 0), k + 1)
json.dump(counts, open(os.path.join(SCR, 'local_images.json'), 'w'))
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print('images', len(done), 'products', len(counts), 'webp total', round(total / 1e6, 1), 'MB')
for tag in SIZES:
    fs = [os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.endswith(f'-{tag}.webp')]
    print(tag, 'avg', round(sum(fs) / len(fs) / 1024), 'KB')
