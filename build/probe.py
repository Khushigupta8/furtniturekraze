import json,urllib.request,concurrent.futures as cf
d=json.load(open('catalog.js',encoding='utf-8'));m=json.load(open('models.json'))
miss=[p for p in d if not m[p['s']]['glb']]
months=['2026/06','2026/07','2026/08','2026/09','2026/10','2026/11']
def head(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,method='HEAD',headers={'User-Agent':'Mozilla/5.0'}),timeout=20);return r.status==200
    except Exception: return False
def probe(p):
    for mo in months:
        u=f"https://bargainbedstore.com/wp-content/uploads/{mo}/{p['i']}.glb"
        if head(u): return p['s'],u
    return p['s'],None
with cf.ThreadPoolExecutor(10) as ex: res=list(ex.map(probe,miss))
found={s:u for s,u in res if u}
print(len(miss),'probed;',len(found),'found by id');print(found)
for s,u in found.items(): m[s]['glb']=[u]
json.dump(m,open('models.json','w'),indent=0)
