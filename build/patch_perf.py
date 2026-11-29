import json
b = open('build_site.py', encoding='utf-8').read()
def rb(a, c):
    global b
    assert a in b, ('MISSING', a[:70]); b = b.replace(a, c)
rb("BASE_UP = 'https://bargainbedstore.com/wp-content/uploads/'\nfor p in CAT:",
   "BASE_UP = 'https://bargainbedstore.com/wp-content/uploads/'\nLOCAL_IM = json.load(open(os.path.join(SCR, 'local_images.json')))\nfor p in CAT:\n    if str(p['i']) in LOCAL_IM: p['lc'] = LOCAL_IM[str(p['i'])]")
rb("img0=('https://bargainbedstore.com/wp-content/uploads/' + E((p.get('f') or ims)[0])) if ims else",
   "img0=('{R}assets/p/%d-0-l.webp' % p['i'] if p.get('lc') else 'https://bargainbedstore.com/wp-content/uploads/' + E((p.get('f') or ims)[0])) if ims else")
rb("""<img src="https://bargainbedstore.com/wp-content/uploads/{E(s)}" alt="" loading="lazy"></button>' for i, s in enumerate(ims))""",
   """<img src="{('{R}assets/p/%d-%d-s.webp' % (p['i'], i)) if p.get('lc', 0) > i else 'https://bargainbedstore.com/wp-content/uploads/' + E(s)}" alt="" loading="lazy" width="56" height="56"></button>' for i, s in enumerate(ims))""")
rb("        out['bbr'] = {'mask': 'assets/masks/' + slug + '.png', 'image': bbr['image'], 'group': bbr.get('group', 'material_colour')}",
   """        img = bbr['image']
        pp = next((x for x in CAT if x['s'] == slug), None); api = API.get(slug) or {}
        first = (api.get('images') or [{}])[0].get('src')
        if pp and pp.get('lc') and first == img: img = 'assets/p/%d-0-l.webp' % pp['i']
        out['bbr'] = {'mask': 'assets/masks/' + slug + '.png', 'image': img, 'group': bbr.get('group', 'material_colour')}""")
for lib in ('build/three.min.js', 'examples/js/exporters/GLTFExporter.js', 'examples/js/loaders/GLTFLoader.js', 'examples/js/loaders/DRACOLoader.js'):
    rb('<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/' + lib + '">', '<script defer src="https://cdn.jsdelivr.net/npm/three@0.128.0/' + lib + '">')
for f in ('fk-data.js', 'fk-engine.js', 'fk-ui.js'):
    rb('<script src="{R}assets/' + f + '">', '<script defer src="{R}assets/' + f + '">')
for f in ('fk-fabric.js', 'fk-icons.js'):
    rb('<script src=\\"{R}assets/' + f + '\\">' if False else '<script src="{R}assets/' + f + '">', '<script defer src="{R}assets/' + f + '">')
rb('<link rel="preconnect" href="https://fonts.googleapis.com">', '<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="preconnect" href="https://fonts.googleapis.com">')
VJ = {"headers": [
    {"source": "/assets/(p|models|masks|swatches|img)/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=604800, stale-while-revalidate=86400"}]},
    {"source": "/assets/(.*)\\.(js|css|svg)", "headers": [{"key": "Cache-Control", "value": "public, max-age=3600, stale-while-revalidate=86400"}]}]}
rb("print('pages:'", "open(os.path.join(OUT, 'vercel.json'), 'w').write(json.dumps(" + repr(VJ) + ", indent=1))\nprint('pages:'")
open('build_site.py', 'w', encoding='utf-8').write(b)

u = open('site_ui.js', encoding='utf-8').read()
def ru(a, c):
    global u
    assert a in u, ('MISSING', a[:70]); u = u.replace(a, c)
ru("const pimg=(p,i=0)=>p.im.length?IMG_BASE+p.im[Math.min(i,p.im.length-1)]:null;\nconst pfull=(p,i=0)=>p.f&&p.f.length?IMG_BASE+p.f[Math.min(i,p.f.length-1)]:pimg(p,i);",
   "/* photos: our own small WebP copies (s 480px, m 960px, l 1500px), falling back to the store's files */\nconst pimg=(p,i=0,sz='s')=>{if(!p.im.length)return null;i=Math.min(i,p.im.length-1);return p.lc>i?ROOT+'assets/p/'+p.i+'-'+i+'-'+sz+'.webp':IMG_BASE+p.im[i]};\nconst pfull=(p,i=0)=>pimg(p,i,'l');")
ru("${p.im[1]?`<img class=\"alt\" src=\"${pimg(p,1)}\" alt=\"\" loading=\"lazy\">`:''}", "${p.im[1]?`<img class=\"alt\" data-src=\"${pimg(p,1)}\" alt=\"\">`:''}")
ru("<img src=\"${has?pimg(p):'data:image/gif;base64,R0lGODlhAQABAAAAACw='}\" alt=\"\" loading=\"lazy\">", "<img src=\"${has?pimg(p):'data:image/gif;base64,R0lGODlhAQABAAAAACw='}\" alt=\"\" loading=\"lazy\" decoding=\"async\" width=\"480\" height=\"480\">")
ru("function mountCards(root){root.querySelectorAll('.card .media').forEach(m=>{tilt(m,10);",
   "function mountCards(root){root.querySelectorAll('.card .media').forEach(m=>{const alt=m.querySelector('img.alt[data-src]');if(alt)m.addEventListener('pointerenter',()=>{if(!alt.getAttribute('src'))alt.src=alt.dataset.src},{once:true});tilt(m,10);")
ru("const src=im||pimg(items.find(p=>p.im.length));", "const src=im||pimg(items.find(p=>p.im.length),0,'m');")
ru("<div class=\"ph\"><img src=\"${pimg(p)}\"", "<div class=\"ph\"><img src=\"${pimg(p,0,'m')}\"")
ru("const extra=CATALOG.filter(p=>p.im.length&&['wingback','sleigh','ambassador'].includes(p.t)).slice(0,3).map(p=>[pimg(p),", "const extra=CATALOG.filter(p=>p.im.length&&['wingback','sleigh','ambassador'].includes(p.t)).slice(0,3).map(p=>[pimg(p,0,'m'),")
ru("BBRecolour.loadImage(PC.bbr.image)", "BBRecolour.loadImage(/^https?:/.test(PC.bbr.image)?PC.bbr.image:ROOT+PC.bbr.image)")
ru("  // showpiece\n  const showStage=", "  const whenNear=(el,fn)=>{const o=new IntersectionObserver(es=>{if(es[0].isIntersecting){o.disconnect();fn()}},{rootMargin:'400px'});o.observe(el)};\n  whenNear($('#showpiece'),()=>{\n  const showStage=")
ru("  // mattress layers\n  const layerStage=", "  onScroll()});\n  whenNear($('#layers'),()=>{\n  const layerStage=")
ru("$$('#layerList li').forEach((el,i)=>el.classList.toggle('on',lp>0.02&&i===4-li||lp>.9))});\n  startLoop();",
   "$$('#layerList li').forEach((el,i)=>el.classList.toggle('on',lp>0.02&&i===4-li||lp>.9))});\n  onScroll()});\n  startLoop();")
open('site_ui.js', 'w', encoding='utf-8').write(u)

t = open('template.html', encoding='utf-8').read()
a = "r.setPixelRatio(Math.min(devicePixelRatio,2));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;"
assert a in t; t = t.replace(a, "r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;")
open('template.html', 'w', encoding='utf-8').write(t)
print('ok')
