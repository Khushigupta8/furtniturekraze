import json,re,html
P='https://bargainbedstore.com/wp-content/uploads/'
def pick(img):
    best=img['thumbnail']
    for part in (img.get('srcset') or '').split(','):
        part=part.strip()
        if part.endswith(' 800w'): best=part[:-5]
    return best.replace(P,'')
order=[('Ottoman Boxes','box'),('Pet Beds','pet'),('Pillow Protectors','protector'),('Mattress Protectors','protector'),('Pillows','pillow'),('Bed Care','protector'),('Mattress','mattress'),('Headboards','headboard'),('WINGBED','wingback'),('Sleigh Beds','sleigh'),('Ambassador Beds','ambassador'),('Divan Ottoman Beds','ottoman'),('Ottoman beds','ottoman'),('Divan beds','divan'),('Luxury Beds','upholstered'),('Upholstered bed','upholstered')]
out=[];seen=set()
for f in ['dl/p1.json','dl/p2.json']:
  for p in json.load(open(f,encoding='utf-8')):
    pr=p['prices']; m=10**pr['currency_minor_unit']
    price=int(pr['price'] or 0)/m
    rng=pr.get('price_range')
    if rng: price=int(rng['min_amount'])/m
    if price<=0: continue
    cats=[html.unescape(c['name']) for c in p['categories']]
    t=next((k for c,k in order if c in cats),'upholstered')
    d=p.get('short_description') or p.get('description') or ''
    d=html.unescape(re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',d))).replace('\ufffd',"'").strip()
    if len(d)>230: d=d[:230].rsplit(' ',1)[0]+'…'
    a={x['name']:[html.unescape(t2['name']).replace('�','£') for t2 in x['terms']] for x in p['attributes'] if x['name'] in ('Size','Color','Headboard','Storage','Firmness','Depth','Springs','Pillow')}
    reg=int(pr['regular_price'] or 0)/m
    if rng: reg=0
    out.append(dict(i=p['id'],n=html.unescape(p['name']).strip(),t=t,c=cats[0] if cats else '',p=price,r=reg if reg>price else 0,hi=int(rng['max_amount'])/m if rng else 0,
      d=d,im=[pick(i) for i in p['images']][:6],a=a,s=p['slug']))
js=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open('catalog.js','w',encoding='utf-8').write(js)
from collections import Counter
print(len(out),len(js),Counter(o['t'] for o in out))
print(sum(1 for o in out if not o['im']),'noimg')
