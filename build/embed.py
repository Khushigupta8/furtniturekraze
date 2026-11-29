import re,base64,io,sys
from PIL import Image
A=sys.argv[1]; out=sys.argv[2]
s=open('template.html',encoding='utf-8').read()
cache={}
def img(m):
    n=m.group(1)
    if n not in cache:
        im=Image.open(A+'/'+n).convert('RGB'); im.thumbnail((1400,1400))
        b=io.BytesIO(); im.save(b,'JPEG',quality=74,optimize=True,progressive=True)
        cache[n]='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
    return cache[n]
s=re.sub(r'\{\{IMG:([^}]+)\}\}',img,s)
s=s.replace('{{BRAND}}','data:image/svg+xml;base64,'+base64.b64encode(open(A+'/fk-mark.svg','rb').read()).decode())
s=s.replace('{{CATALOG}}',open('catalog.js',encoding='utf-8').read().replace('</','<\/'))
assert '{{' not in s
open(out,'w',encoding='utf-8').write(s)
print(len(s)//1024,'KB')
