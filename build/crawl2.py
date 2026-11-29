import json,re,urllib.request,concurrent.futures as cf
d=json.load(open('catalog.js',encoding='utf-8'))
def get(p):
    url=f"https://bargainbedstore.com/product/{p['s']}/"
    for attempt in range(3):
        try:
            h=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36'}),timeout=60).read().decode('utf-8','ignore')
            break
        except Exception as e: err=str(e); h=None
    if h is None: return p['s'],None,err
    h=h.replace('\/','/')
    m=re.search(r'var BB3D\s*=\s*(\{.*?\});',h,re.S)
    cfg=json.loads(m.group(1).replace('\/','/')) if m else None
    glbs=sorted(set(re.findall(r'https?://[^"\'\s)<>]+?\.glb',h)))
    model=(cfg or {}).get('model') or (glbs[0] if glbs else None)
    return p['s'],model,None
with cf.ThreadPoolExecutor(6) as ex: res=list(ex.map(get,d))
out={s:{'glb':[m] if m else [],'err':e} for s,m,e in res}
json.dump(out,open('models.json','w'),indent=0)
print('with model:',sum(1 for v in out.values() if v['glb']),'errors:',sum(1 for v in out.values() if v['err']))
print('plugin-folder models:',sum(1 for v in out.values() if v['glb'] and '/plugins/' in v['glb'][0]))
