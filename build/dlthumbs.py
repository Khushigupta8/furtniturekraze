import json,urllib.request,os,concurrent.futures as cf
d=json.load(open('catalog.js',encoding='utf-8'))
B='https://bargainbedstore.com/wp-content/uploads/'
def get(i,p):
    if not p['im']: return
    fn=f'thumbs/{i:03d}.img'
    if os.path.exists(fn): return
    req=urllib.request.Request(B+p['im'][0],headers={'User-Agent':'Mozilla/5.0'})
    open(fn,'wb').write(urllib.request.urlopen(req,timeout=30).read())
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda a:get(*a),enumerate(d)))
print(len(os.listdir('thumbs')))
