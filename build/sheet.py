import json,os
from PIL import Image,ImageDraw
d=json.load(open('catalog.js',encoding='utf-8'))
items=[(i,p) for i,p in enumerate(d) if p['im'] and p['t'] not in ('protector','pillow','mattress')]
print(len(items))
S=230;cols=5;per=20
for k in range(0,len(items),per):
    chunk=items[k:k+per];rows=(len(chunk)+cols-1)//cols
    sh=Image.new('RGB',(cols*S,rows*(S+26)),'white');dr=ImageDraw.Draw(sh)
    for j,(i,p) in enumerate(chunk):
        im=Image.open(f'thumbs/{i:03d}.img').convert('RGB');im.thumbnail((S,S))
        x=(j%cols)*S;y=(j//cols)*(S+26);sh.paste(im,(x,y))
        dr.rectangle([x,y+S,x+S,y+S+26],fill='black');dr.text((x+4,y+S+6),f"{i} {p['t'][:6]} {p['n'][:24]}",fill='white')
    sh.save(f'sheet{k//per}.jpg',quality=82)
