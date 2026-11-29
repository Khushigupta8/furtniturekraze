import json,re,urllib.request,concurrent.futures as cf
d=json.load(open('catalog.js',encoding='utf-8'))
def get(p):
    url=f"https://bargainbedstore.com/product/{p['s']}/"
    try:
        h=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read().decode('utf-8','ignore')
    except Exception as e: return p['s'],None,None,str(e)
    h=h.replace('\/','/')
    glb=sorted(set(re.findall(r'https://bargainbedstore\.com/wp-content/uploads/[^"\'\s)]+?\.glb',h)))
    usdz=sorted(set(re.findall(r'https://bargainbedstore\.com/wp-content/uploads/[^"\'\s)]+?\.usdz',h)))
    return p['s'],glb,usdz,None
with cf.ThreadPoolExecutor(8) as ex: res=list(ex.map(get,d))
out={s:{'glb':g,'usdz':u,'err':e} for s,g,u,e in res}
json.dump(out,open('models.json','w'),indent=0)
print('with glb',sum(1 for v in out.values() if v['glb']),'multi',sum(1 for v in out.values() if v['glb'] and len(v['glb'])>1),'usdz',sum(1 for v in out.values() if v['usdz']),'errors',sum(1 for v in out.values() if v['err']))
