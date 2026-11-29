import json,sys,re,html
out=[]
for f in ['dl/p1.json','dl/p2.json']:
    for p in json.load(open(f,encoding='utf-8')):
        pr=p['prices']; m=10**pr['currency_minor_unit']
        rng=pr.get('price_range')
        desc=re.sub('<[^>]+>',' ',p.get('short_description') or p.get('description') or '')
        desc=html.unescape(re.sub(r'\s+',' ',desc)).strip()[:260]
        attrs={a['name']:[t['name'] for t in a['terms']] for a in p.get('attributes',[])}
        out.append(dict(id=p['id'],name=html.unescape(p['name']),slug=p['slug'],cats=[html.unescape(c['name']) for c in p['categories']],
          price=int(pr['price'])/m if pr['price'] else 0,reg=int(pr['regular_price'])/m if pr['regular_price'] else 0,
          lo=int(rng['min_amount'])/m if rng else None,hi=int(rng['max_amount'])/m if rng else None,
          desc=desc,imgs=[i['src'] for i in p['images']][:6],attrs=attrs,url=p['permalink']))
json.dump(out,open('products.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(out))
from collections import Counter
print(Counter(c for o in out for c in o['cats']))
print(sum(1 for o in out if not o['imgs']), 'without images')
for o in out[:3]: print(json.dumps(o,ensure_ascii=False)[:900])
