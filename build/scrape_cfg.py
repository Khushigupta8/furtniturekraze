"""Pull each product page's configurator (BBC_DATA), photo-recolour (BBR) and 3D (BB3D) settings, then download masks + swatches."""
import json, os, re, sys, urllib.request, concurrent.futures as cf, hashlib
SCR = os.path.dirname(os.path.abspath(__file__))
SITE = sys.argv[1]
CAT = json.load(open(os.path.join(SCR, 'catalog.js'), encoding='utf-8'))
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36'}

def get(url, binary=False):
    for _ in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
            return b if binary else b.decode('utf-8', 'ignore')
        except Exception as e: err = e
    raise err

def obj(h, name):
    m = re.search(r'var ' + name + r'\s*=\s*(\{.*?\});\s*(?:\n|//|</script>)', h, re.S)
    if not m: return None
    try: return json.loads(m.group(1))
    except Exception: return None

def page(p):
    h = get(f"https://bargainbedstore.com/product/{p['s']}/")
    out = {'bbc': obj(h, 'BBC_DATA'), 'bbr': obj(h, 'BBR'), 'bb3d': obj(h, 'BB3D')}
    o = re.search(r'if\(window\.BB3D\)\{BB3D\.model="([^"]+)"', h)
    if o and out['bb3d']: out['bb3d']['model'] = o.group(1).replace('\\/', '/')
    return p['s'], out
with cf.ThreadPoolExecutor(6) as ex: cfg = dict(ex.map(page, CAT))
json.dump(cfg, open(os.path.join(SCR, 'cfg.json'), 'w', encoding='utf-8'), ensure_ascii=False)

# download masks + swatches into the site
md = os.path.join(SITE, 'assets', 'masks'); sd = os.path.join(SITE, 'assets', 'swatches')
os.makedirs(md, exist_ok=True); os.makedirs(sd, exist_ok=True)
jobs = []
for s, c in cfg.items():
    if c['bbr'] and c['bbr'].get('mask'):
        jobs.append((c['bbr']['mask'], os.path.join(md, s + '.png')))
    for g in (c['bbc'] or {}).get('groups', []):
        for v in g.get('values', []):
            u = v.get('swatchUrl')
            if u:
                ext = os.path.splitext(u.split('?')[0])[1] or '.jpg'
                v['_local'] = 'assets/swatches/' + hashlib.md5(u.encode()).hexdigest()[:12] + ext
                jobs.append((u, os.path.join(SITE, v['_local'])))
json.dump(cfg, open(os.path.join(SCR, 'cfg.json'), 'w', encoding='utf-8'), ensure_ascii=False)
jobs = list({j[1]: j for j in jobs}.values())
def dl(j):
    u, fn = j
    if os.path.exists(fn): return 1
    try: open(fn, 'wb').write(get(u, True)); return 1
    except Exception: return 0
with cf.ThreadPoolExecutor(8) as ex: ok = sum(ex.map(dl, jobs))
print('pages', len(cfg), '| configurator', sum(1 for c in cfg.values() if c['bbc']), '| photo-recolour masks', sum(1 for c in cfg.values() if c['bbr']),
      '| 3D', sum(1 for c in cfg.values() if c['bb3d']), '| files', ok, '/', len(jobs))
