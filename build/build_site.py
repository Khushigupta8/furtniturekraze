"""Builds the multi-page FurnitureKraze site into <project>/site from the scratchpad sources."""
import re, json, html, io, os, shutil, sys
from PIL import Image

SCR = os.path.dirname(os.path.abspath(__file__))
PROJ = sys.argv[1]
OUT = os.path.join(PROJ, 'site')
A = os.path.join(PROJ, 'assets')
T = open(os.path.join(SCR, 'template.html'), encoding='utf-8').read()
UI = open(os.path.join(SCR, 'site_ui.js'), encoding='utf-8').read()
CAT = json.load(open(os.path.join(SCR, 'catalog.js'), encoding='utf-8'))
SPEC = open(os.path.join(SCR, 'spec.json'), encoding='utf-8').read()
API = {p['slug']: p for f in ('dl/p1.json', 'dl/p2.json') for p in json.load(open(os.path.join(SCR, f), encoding='utf-8'))}

os.makedirs(os.path.join(OUT, 'assets', 'img'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'products'), exist_ok=True)
for f in os.listdir(os.path.join(OUT, 'products')):
    os.remove(os.path.join(OUT, 'products', f))

# ---------- images ----------
IMGS = ['hero-ottoman-bedroom.jpg', 'hero-oak-bedroom.jpg', 'hero-country-bedroom.jpg', 'lookbook-layered.jpg', 'lookbook-storage.jpg', 'lookbook-airy.jpg', 'comfort.jpg']
for n in IMGS:
    im = Image.open(os.path.join(A, n)).convert('RGB'); im.thumbnail((1600, 1600))
    im.save(os.path.join(OUT, 'assets', 'img', n), 'JPEG', quality=78, optimize=True, progressive=True)
    im.save(os.path.join(OUT, 'assets', 'img', n[:-4] + '.webp'), 'WEBP', quality=78, method=5)
shutil.copy(os.path.join(A, 'fk-mark.svg'), os.path.join(OUT, 'assets', 'fk-mark.svg'))

# ---------- JS ----------
script = re.findall(r'<script>(.*?)</script>', T, re.S)[-1]
def between(a, b):
    i = script.index(a); j = script.index(b, i); return script[i:j]
engine = between('const FABRICS=', '/* ================= UI ================= */')
plank = between('function plankTexture(){', 'function initShowroom(){')
showroom = between('function initShowroom(){', '/* ---------- watermark showpiece ---------- */')
showroom = showroom.replace('<button class="hot" data-open="${h.p.i}" data-h="${i}"><i>+</i><span>${h.p.n} · ${money(h.p.p)}</span></button>',
                            '<a class="hot" href="${purl(h.p)}" data-h="${i}"><i>+</i><span>${h.p.n} · ${money(h.p.p)}</span></a>')
assert 'class="hot" href' in showroom
heroroom = between('/* hero bedroom set', '/* ---------- boot 3D ---------- */')
open(os.path.join(OUT, 'assets', 'fk-engine.js'), 'w', encoding='utf-8').write(
    '/* FurnitureKraze 3D engine: fabrics, photo-matched bed builder, stages, real GLB models, AR helpers */\n' + engine + '\n' + plank + '\n' + heroroom + '\n' + showroom + open(os.path.join(SCR, 'glb_engine.js'), encoding='utf-8').read())
os.makedirs(os.path.join(OUT, 'assets', 'models'), exist_ok=True)
for f in os.listdir(os.path.join(SCR, 'models')):
    if f.endswith('.glb') and not os.path.exists(os.path.join(OUT, 'assets', 'models', f)):
        shutil.copy(os.path.join(SCR, 'models', f), os.path.join(OUT, 'assets', 'models', f))
HAVE = {f[:-4] for f in os.listdir(os.path.join(OUT, 'assets', 'models')) if f.endswith('.glb')}
BASE_UP = 'https://bargainbedstore.com/wp-content/uploads/'
LOCAL_IM = json.load(open(os.path.join(SCR, 'local_images.json')))
for p in CAT:
    if str(p['i']) in LOCAL_IM: p['lc'] = LOCAL_IM[str(p['i'])]
    api = API.get(p['s']) or {}
    p['f'] = [im['src'].replace(BASE_UP, '') for im in api.get('images', [])][:6]
    if re.search(r'storage box|blanket box|toy box', p['n'], re.I): p['t'] = 'box'
    if str(p['i']) in HAVE: p['g'] = 'assets/models/%d.glb' % p['i']
catalog = json.dumps(CAT, ensure_ascii=False, separators=(',', ':'))
local = "{hero:ROOT+'assets/img/hero-ottoman-bedroom.jpg',oak:ROOT+'assets/img/hero-oak-bedroom.jpg',country:ROOT+'assets/img/hero-country-bedroom.jpg',layered:ROOT+'assets/img/lookbook-layered.jpg',storage:ROOT+'assets/img/lookbook-storage.jpg',airy:ROOT+'assets/img/lookbook-airy.jpg',comfort:ROOT+'assets/img/comfort.jpg'}"
open(os.path.join(OUT, 'assets', 'fk-data.js'), 'w', encoding='utf-8').write(
    "/* Catalogue from the live store + 3D specs read off each product photo */\nconst ROOT=window.ROOT||'';\nconst IMG_BASE='https://bargainbedstore.com/wp-content/uploads/';\nconst CATALOG=" + catalog + ";\nconst SPEC=" + SPEC + ";\nconst LOCAL=" + local + ";\n")
open(os.path.join(OUT, 'assets', 'fk-ui.js'), 'w', encoding='utf-8').write(UI)
CFG = json.load(open(os.path.join(SCR, 'cfg.json'), encoding='utf-8'))
eng = open(os.path.join(SCR, 'pages', 'fabric-engine.js'), encoding='utf-8').read()
open(os.path.join(OUT, 'assets', 'fk-fabric.js'), 'w', encoding='utf-8').write('/* Fabric photo recolour engine, same as the live store (bargainbedstore.com bb-fabric-engine.js) */\n' + eng)
ICONS = {}
def fixtxt(s): return (s or '').replace('\ufffd', '—')
def slim_cfg(slug):
    c = CFG.get(slug) or {}
    bbc = c.get('bbc')
    out = {}
    if bbc and bbc.get('groups'):
        groups = []
        for g in bbc['groups']:
            if not g.get('enabled', True): continue
            vals = []
            for v in g['values']:
                if not v.get('enabled', True): continue
                if v.get('iconSvg'): ICONS[v['icon']] = v['iconSvg']
                vals.append({k: v[k] for k in ('id', 'label', 'desc', 'price', 'price_by', 'icon', 'divider') if v.get(k) not in (None, '', False)} | ({'sw': v['_local']} if v.get('_local') else {}))
                for k in ('label', 'desc'):
                    if k in vals[-1]: vals[-1][k] = fixtxt(vals[-1][k])
            groups.append({'id': g['id'], 'title': g['title'], 'label': fixtxt(g['label']), 'control': g.get('control', 'cards'), 'required': g.get('required', True),
                           'help': fixtxt(g.get('help')), 'warn': fixtxt(g.get('warn')), 'show_if': g.get('show_if'), 'values': vals})
        out['bbc'] = {'base': float(bbc.get('basePrice') or 0), 'groups': groups}
    bbr = c.get('bbr')
    if bbr and bbr.get('mask') and os.path.exists(os.path.join(OUT, 'assets', 'masks', slug + '.png')):
        img = bbr['image']
        pp = next((x for x in CAT if x['s'] == slug), None); api = API.get(slug) or {}
        first = (api.get('images') or [{}])[0].get('src')
        if pp and pp.get('lc') and first == img: img = 'assets/p/%d-0-l.webp' % pp['i']
        out['bbr'] = {'mask': 'assets/masks/' + slug + '.png', 'image': img, 'group': bbr.get('group', 'material_colour')}
    return out


# ---------- CSS ----------
css = re.search(r'<style>(.*?)</style>', T, re.S).group(1)
css += open(os.path.join(SCR, 'site_extra.css'), encoding='utf-8').read()
open(os.path.join(OUT, 'assets', 'fk.css'), 'w', encoding='utf-8').write(css)

# ---------- page shell ----------
E = html.escape
GROUP_LABEL = {'divan': 'Divan Beds', 'ottoman': 'Ottoman Beds', 'upholstered': 'Upholstered Beds', 'wingback': 'Wingback Beds', 'sleigh': 'Sleigh Beds',
               'mattress': 'Mattresses', 'box': 'Storage Boxes', 'pet': 'Pet Beds', 'headboard': 'Headboards', 'care': 'Bed Care', 'all': 'All Products'}
CAT_FILE = {'all': 'shop.html', 'divan': 'divan-beds.html', 'ottoman': 'ottoman-beds.html', 'upholstered': 'upholstered-beds.html', 'wingback': 'wingback-beds.html',
            'sleigh': 'sleigh-beds.html', 'mattress': 'mattresses.html', 'box': 'storage-boxes.html', 'pet': 'pet-beds.html', 'headboard': 'headboards.html', 'care': 'bed-care.html'}
TYPE_GROUP = {'divan': 'divan', 'ottoman': 'ottoman', 'upholstered': 'upholstered', 'ambassador': 'upholstered', 'wingback': 'wingback', 'sleigh': 'sleigh',
              'mattress': 'mattress', 'box': 'box', 'pet': 'pet', 'headboard': 'headboard', 'protector': 'care', 'pillow': 'care'}
for p in CAT:  # mirror the JS rule that moves storage boxes out of ottoman beds
    if re.search(r'storage box|blanket box|toy box', p['n'], re.I): p['t'] = 'box'
TYPE_LABEL = {'divan': 'Divan Bed', 'ottoman': 'Ottoman Bed', 'upholstered': 'Upholstered Bed', 'ambassador': 'Ambassador Bed', 'wingback': 'Wingback Bed', 'sleigh': 'Sleigh Bed',
              'mattress': 'Mattress', 'box': 'Ottoman Storage Box', 'pet': 'Pet Divan Bed', 'headboard': 'Headboard', 'protector': 'Bed Care', 'pillow': 'Pillow'}
ICON = {
 'search': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
 'bag': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
 'menu': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8h16M4 16h16"/></svg>',
 'x': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>',
 'cube': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg>',
 'spin': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
 'photo': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 8"/></svg>',
}

def head(title, desc, R):
    return f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="icon" href="{R}assets/fk-mark.svg" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{R}assets/fk.css">
</head>'''

def header(R, active=''):
    def a(href, label, key):
        cur = ' aria-current="page"' if key == active else ''
        return f'<a href="{R}{href}"{cur}>{label}</a>'
    bed_links = ''.join(f'<a href="{R}{CAT_FILE[g]}">{GROUP_LABEL[g]}</a>' for g in ['divan', 'ottoman', 'upholstered', 'wingback', 'sleigh'])
    more_links = ''.join(f'<a href="{R}{CAT_FILE[g]}">{GROUP_LABEL[g]}</a>' for g in ['headboard', 'box', 'pet', 'care'])
    return f'''<div class="announce" aria-label="Offers"><div class="marquee" id="marquee"></div></div>
<header class="mast" id="mast">
  <div class="in">
    <a class="wordmark" href="{R}index.html" aria-label="FurnitureKraze home">
      <img src="{R}assets/fk-mark.svg" alt="" width="40" height="40">
      <span class="wm">Furniture<b>Kraze</b></span>
    </a>
    <nav class="main" id="nav" aria-label="Main">
      <div class="dd">{a('shop.html', 'Beds', 'beds')}
        <div class="dd-menu">
          <div class="dd-col"><b>By style</b>{bed_links}<a href="{R}shop.html">Shop all</a></div>
          <div class="dd-col"><b>More for the bedroom</b>{more_links}</div>
          <a class="dd-feat" href="{R}studio.html"><img src="{R}assets/img/hero-ottoman-bedroom.jpg" alt=""><span>Design your own bed in 3D →</span></a>
        </div>
      </div>
      {a('mattresses.html', 'Mattresses', 'mattress')}
      {a('storage-boxes.html', 'Storage', 'box')}
      {a('studio.html', '3D Studio', 'studio')}
      {a('lookbook.html', 'Lookbook', 'lookbook')}
      {a('showroom.html', 'Showroom', 'showroom')}
      {a('help.html', 'Help', 'help')}
    </nav>
    <div class="hact">
      <button class="icon-btn" id="searchBtn" aria-label="Search">{ICON['search']}</button>
      <button class="icon-btn" id="bagBtn" aria-label="Open bag">{ICON['bag']}<span class="badge" id="bagCount">0</span></button>
      <button class="icon-btn menu-btn" id="menuBtn" aria-label="Menu" aria-expanded="false">{ICON['menu']}</button>
    </div>
  </div>
</header>'''

def footer(R):
    col = lambda gs: ''.join(f'<li><a href="{R}{CAT_FILE[g]}">{GROUP_LABEL[g]}</a></li>' for g in gs)
    return f'''<footer>
  <div class="wrap">
    <div class="news">
      <h2>Sleep on <em>it.</em></h2>
      <form id="newsForm"><input type="email" required placeholder="Your email address" aria-label="Email address"><button class="btn light">Join the list</button></form>
    </div>
    <div class="fgrid">
      <div><a class="wordmark" href="{R}index.html"><img src="{R}assets/fk-mark.svg" alt="" width="44" height="44"><span class="wm">Furniture<b>Kraze</b></span></a><p style="max-width:22rem;font-size:.9rem">Handmade beds made to order and delivered across the UK.</p></div>
      <div><h4>Beds</h4><ul>{col(['divan', 'ottoman', 'upholstered', 'wingback', 'sleigh'])}</ul></div>
      <div><h4>More</h4><ul>{col(['mattress', 'box', 'pet', 'headboard', 'care'])}</ul></div>
      <div><h4>Explore</h4><ul><li><a href="{R}studio.html">3D studio</a></li><li><a href="{R}lookbook.html">Lookbook</a></li><li><a href="{R}showroom.html">360° showroom</a></li><li><a href="{R}help.html">Help &amp; delivery</a></li></ul></div>
    </div>
    <div class="fbot"><span>© FurnitureKraze</span><span>Design mockup · products, photos and prices from the live catalogue</span></div>
  </div>
</footer>'''

def overlays(R):
    return f'''<div class="overlay" id="overlay"></div>
<aside class="drawer" id="drawer" aria-label="Your bag" aria-hidden="true">
  <header><h2>Your <em>bag</em></h2><button class="icon-btn" id="dClose" aria-label="Close bag">{ICON['x']}</button></header>
  <div class="d-items" id="dItems"></div><div class="d-foot" id="dFoot"></div>
</aside>
<div class="search" id="search" role="dialog" aria-label="Search" aria-hidden="true">
  <div class="in">
    <div class="bar"><svg viewBox="0 0 24 24" width="26" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="sInput" type="search" placeholder="Search ottoman, velvet, mattress…" aria-label="Search the store"><button class="icon-btn" id="sClose" aria-label="Close search">{ICON['x']}</button></div>
    <div class="s-res" id="sRes"></div>
  </div>
</div>
<div class="cam" id="cam" aria-label="Camera room preview">
  <video id="camVideo" playsinline muted autoplay></video><div class="fake-room" id="fakeRoom" hidden></div>
  <div id="camStage"></div><div class="reticle" id="reticle"></div>
  <div class="cam-top"><div><b id="camName"></b><div id="camMsg">Drag to turn · slide to resize</div></div><button class="icon-btn" id="camClose" aria-label="Close camera preview" style="color:#fff">{ICON['x']}</button></div>
  <div class="cam-ui"><label>Size <input type="range" id="camScale" min="0.4" max="1.6" step="0.01" value="1"></label><button class="pill" id="camSnap">Save photo</button></div>
</div>
<div class="toast" id="toast" role="status"><i></i><span id="toastT"></span></div>'''

def scripts(R):
    return f'''<script defer src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js"></script>
<script>window.ROOT={json.dumps(R)};</script>
<script defer src="{R}assets/fk-data.js"></script>
<script defer src="{R}assets/fk-engine.js"></script>
<script defer src="{R}assets/fk-ui.js"></script>'''

def page(path, title, desc, body, active='', data='', loader=False):
    R = '../' if '/' in path else ''
    body = body.replace('{R}', R)
    ld = f'<div id="loader" aria-hidden="true"><div class="lm"><img src="{R}assets/fk-mark.svg" alt=""><div class="bar"><i></i></div><span>FurnitureKraze</span></div></div>' if loader else ''
    doc = f'''{head(title, desc, R)}
<body {data}>
{ld}<div id="progress"></div>
{header(R, active)}
<main id="top">
{body}
</main>
{footer(R)}
{overlays(R)}
{scripts(R)}
</body>
</html>
'''
    open(os.path.join(OUT, path), 'w', encoding='utf-8').write(doc)

def crumbs(items):
    out = []
    for label, href in items:
        out.append(f'<a href="{href}">{E(label)}</a>' if href else f'<span aria-current="page">{E(label)}</span>')
    return '<nav class="crumbs" aria-label="Breadcrumb">' + '<span class="sep">/</span>'.join(out) + '</nav>'

def page_head(title_html, lede, trail, kick=''):
    return f'''<section class="page-head"><div class="wrap">{crumbs(trail)}
  {f'<p class="eyebrow" data-reveal>{kick}</p>' if kick else ''}<h1 class="split" data-split>{title_html}</h1>{f'<p class="ph-lede" data-reveal>{lede}</p>' if lede else ''}</div></section>'''

# ---------- sections lifted from the single-page mockup ----------
def section(start, end):
    i = T.index(start); j = T.index(end, i); return T[i:j]
S_HERO = section('  <!-- HERO -->', '  <!-- 3D RIBBON -->').replace('<button class="hero-prod" id="heroProd">', '<a class="hero-prod" id="heroProd" href="#">').replace('<span id="heroMeta"></span></button>', '<span id="heroMeta"></span></a>')
S_HERO = S_HERO.replace('href="#shop"', 'href="{R}shop.html"').replace('href="#studio"', 'href="{R}studio.html"')
S_RIBBON = '<div class="ribbon" aria-label="Featured beds"><div class="ribbon-track" id="ribbon"></div></div>'
S_COLS = section('  <!-- COLLECTIONS -->', '  <!-- BESTSELLERS COVERFLOW -->')
S_FLOW = section('  <!-- BESTSELLERS COVERFLOW -->', '  <!-- FEATURE -->')
S_FEATURE = section('  <!-- FEATURE -->', '  <!-- WATERMARK SHOWPIECE -->').replace('href="#studio"', 'href="{R}studio.html"')
S_FEATURE = re.sub(r'src="\{\{IMG:([^}]+)\}\}"', r'src="{R}assets/img/\1"', S_FEATURE)
S_SHOW = section('  <!-- WATERMARK SHOWPIECE -->', '  <!-- STUDIO -->').replace('The <em>Emperor</em> wingback, in turmeric velvet', 'The <em>Imperial</em> velvet wingback').replace('<p>Scroll to turn it.', '<p><a class="link-arrow" id="showLink" href="#">View this bed <span>→</span></a><br><br>Scroll to turn it.')
S_STUDIO = section('  <!-- STUDIO -->', '  <!-- SHOP -->')
S_LAYERS = section('  <!-- LAYERS -->', '  <!-- LOOKBOOK -->').replace('</ol>', '</ol>\n        <a class="link-arrow" href="{R}mattresses.html" style="margin-top:22px">Shop mattresses <span>→</span></a>')
S_LOOK = section('  <!-- LOOKBOOK -->', '  <!-- REVIEWS -->')
S_REV = re.sub(r'src="\{\{IMG:([^}]+)\}\}"', r'src="{R}assets/img/\1"', section('  <!-- REVIEWS -->', '  <!-- 360 SHOWROOM -->'))
S_ROOM = section('  <!-- 360 SHOWROOM -->', '  <!-- USP -->')
S_USP = section('  <!-- USP -->', '  <!-- FAQ -->')
S_FAQ = section('  <!-- FAQ -->', '</main>')
for s_ in (S_HERO, S_FEATURE, S_REV):
    assert '{{' not in s_

TEASERS = '''<section class="sec" style="padding-top:0" aria-label="Explore">
  <div class="wrap teasers">
    <a class="teaser" href="{R}studio.html" data-reveal><img src="{R}assets/img/hero-ottoman-bedroom.jpg" alt="" loading="lazy"><span><small>3D studio</small><b>Design your own bed</b><i>Frame, headboard, fabric, size →</i></span></a>
    <a class="teaser" href="{R}showroom.html" data-reveal style="--d:.08s"><img src="{R}assets/img/hero-oak-bedroom.jpg" alt="" loading="lazy"><span><small>360° showroom</small><b>Walk around our beds</b><i>Drag to look around →</i></span></a>
    <a class="teaser" href="{R}lookbook.html" data-reveal style="--d:.16s"><img src="{R}assets/img/lookbook-layered.jpg" alt="" loading="lazy"><span><small>Lookbook</small><b>Rooms to wake up in</b><i>Ideas by mood and colour →</i></span></a>
  </div>
</section>'''

# ---------- HOME ----------
page('index.html', 'FurnitureKraze | Handmade Beds Made to Order',
     'Handmade divan, ottoman, wingback and upholstered beds, made to order in the UK. See every bed in 3D, spin it 360° and place it in your room with AR.',
     S_HERO + S_RIBBON + '\n' + S_COLS + S_FLOW + S_FEATURE + S_SHOW + S_LAYERS + S_REV + TEASERS + S_USP,
     data='data-page="home"', loader=False)

# ---------- SHOP + CATEGORY PAGES ----------
CAT_COPY = {
 'all': ('Every bed, <em>every detail</em>', 'All 117 pieces in the collection, from divans and ottomans to mattresses and storage.'),
 'divan': ('Divan <em>beds</em>', 'Sturdy upholstered bases with optional drawers and a floor-standing headboard, made to order in your size and fabric.'),
 'ottoman': ('Ottoman <em>beds</em>', 'Lift the whole mattress on gas struts to reveal storage underneath — ideal for spare duvets and smaller rooms.'),
 'upholstered': ('Upholstered <em>beds</em>', 'Tailored frames with statement headboards, from channelled and art deco to deep-buttoned chesterfield.'),
 'wingback': ('Wingback <em>beds</em>', 'Tall headboards with wrap-around wings for a hotel-suite feel. Many come with matching footboards.'),
 'sleigh': ('Sleigh <em>beds</em>', 'Rolled headboards and footboards on turned legs — a classic shape in soft modern velvets.'),
 'mattress': ('Mattresses <em>for better sleep</em>', 'Pocket-sprung, memory foam and orthopaedic mattresses in every UK size.'),
 'box': ('Ottoman <em>storage boxes</em>', 'Blanket boxes and toy boxes upholstered to match your bed.'),
 'pet': ('Pet <em>beds</em>', 'Miniature divan beds with headboards, made in the same fabrics as ours.'),
 'headboards': ('', ''),
 'headboard': ('Floor-standing <em>headboards</em>', 'Upgrade the bed you have with a new upholstered headboard.'),
 'care': ('Bed <em>care</em>', 'Mattress and pillow protectors and pillows to keep your bed fresh.'),
}
SHOP_BODY = '''{head}
<section class="sec" style="padding-top:10px" id="shop" aria-label="Products">
  <div class="wrap">
    <div class="shop-bar">
      <div class="chips" id="chips" aria-label="Categories"></div>
      <div class="shop-tools">
        <label class="field">''' + ICON['search'] + '''<input id="q" type="search" placeholder="Search products" aria-label="Search products"></label>
        <label class="field"><select id="sort" aria-label="Sort"><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="save">Biggest saving</option><option value="az">A–Z</option></select></label>
      </div>
    </div>
    <p class="count" id="count" aria-live="polite"></p>
    <div class="grid" id="grid"></div>
    <div class="more"><button class="btn ghost" id="more">Load more</button></div>
  </div>
</section>'''
for g, f in CAT_FILE.items():
    title_html, lede = CAT_COPY[g]
    trail = [('Home', 'index.html'), ('Shop', 'shop.html' if g != 'all' else None)] + ([(GROUP_LABEL[g], None)] if g != 'all' else [])
    if g == 'all': trail = [('Home', 'index.html'), ('Shop all', None)]
    body = SHOP_BODY.replace('{head}', page_head(title_html, lede, trail))
    active = 'mattress' if g == 'mattress' else 'box' if g == 'box' else 'beds'
    plain = re.sub('<[^>]+>', '', title_html)
    page(f, f'{plain} | FurnitureKraze', lede, body, active=active, data=f'data-page="shop" data-group="{g}"')

# ---------- PRODUCT PAGES ----------
def full_desc(slug):
    p = API.get(slug) or {}
    raw = p.get('description') or p.get('short_description') or ''
    raw = re.sub(r'(?i)<\s*(br|/p|/li|/h\d)\s*/?>', '\n', raw)
    raw = re.sub(r'(?i)<li[^>]*>', '• ', raw)
    txt = html.unescape(re.sub('<[^>]+>', '', raw)).replace('�', "'")
    paras = [re.sub(r'\s+', ' ', x).strip() for x in txt.split('\n')]
    paras = [x for x in paras if len(x) > 2]
    out, n = [], 0
    for x in paras:
        if n > 1800: break
        out.append(x); n += len(x)
    return out
def money(v):
    return '£' + (f'{v:,.2f}' if v % 1 else f'{v:,.0f}')
PROD_TPL = '''<div class="wrap product-page">
  {crumbs}
  <div class="p-layout">
    <section class="p-media-col" aria-label="Product images, 360° view and AR">
      <div class="p-media">
        <div class="m-tabs" role="tablist">
          <button role="tab" data-tab="photos" aria-selected="true">''' + ICON['photo'] + '''Photos</button>
          <button role="tab" data-tab="spin" aria-selected="false">''' + ICON['spin'] + '''360°</button>
          <button role="tab" data-tab="ar" aria-selected="false">''' + ICON['cube'] + '''AR</button>
        </div>
        <div class="m-view on" id="photoView"><div class="m-main" id="mMain"{mainstyle}><img id="mImg" src="{img0}" alt="{alt}"></div><div class="thumbs" id="thumbs"{thumbstyle}>{thumbs}</div></div>
        <div class="m-view" id="spinView">
          <div id="mStage"></div>
          <p class="ill-note" id="illNote" hidden>Illustrative 3D preview — the photos show the exact bed</p>
          <div class="hint" id="hint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="22"><path d="M8 13V5a2 2 0 0 1 4 0v6l5 1a2 2 0 0 1 1.6 2.3L18 19H9l-4-5a1.6 1.6 0 0 1 2.5-2z"/></svg>Drag to spin 360°</div>
          <div class="v-tools">
            <button class="pill" id="vAuto" aria-pressed="true">Auto-spin</button><button class="pill" id="vLift" aria-pressed="false">Open storage</button><button class="pill" id="vExplode" aria-pressed="false">Explode</button><button class="pill" id="vReset">Reset</button>
            <div class="deg"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="#0001" stroke-width="2"/><circle id="vRing" cx="20" cy="20" r="16" fill="none" stroke="#92703c" stroke-width="2" stroke-dasharray="100.5" stroke-dashoffset="100.5" transform="rotate(-90 20 20)" stroke-linecap="round"/></svg><span id="vDeg">0°</span></div>
          </div>
        </div>
        <div class="m-view" id="arView">
          <div class="ar-loading" id="arLoading">Preparing 3D model…</div>
          <p class="ill-note" id="arIll" hidden>Illustrative model for size and fabric</p>
          <div class="ar-note" id="arNote">Shown at true size. On a phone, tap “View in your room” to place it on your floor.</div>
          <div class="ar-cta"><button class="btn gold" id="arLaunch">''' + ICON['cube'] + '''View in your room</button><button class="btn ghost" id="camLaunch">Camera preview</button></div>
        </div>
      </div>
    </section>
    <section class="p-info" aria-labelledby="pName">
      <p class="eyebrow">{typelabel}</p>
      <h1 id="pName">{name}</h1>
      <div><div class="m-price" id="mPrice"><b>{price}</b>{was}</div><p class="klarna" id="mKlarna" style="margin-top:8px"></p></div>
      <p class="m-desc">{lede}</p>
      <div id="mOpts" style="display:grid;gap:20px"></div>
      <div class="buy"><div class="qty"><button id="qMinus" aria-label="Decrease quantity">−</button><output id="qVal">1</output><button id="qPlus" aria-label="Increase quantity">+</button></div><button class="btn gold" id="mAdd">Add to bag</button></div>
      <div class="m-usps">
        <div><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10h16v12H3zM19 14h6l4 4v4h-10z"/></svg>Free UK delivery</div>
        <div><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 3 5 7v8c0 7 5 12 11 14 6-2 11-7 11-14V7z"/></svg>3-year warranty</div>
        <div><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 26 26 6M10 6h16v16"/></svg>Handmade to order</div>
        <div><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="13" r="6"/><circle cx="21" cy="19" r="6"/></svg>Free fabric swatches</div>
      </div>
      <div class="p-acc">
        <details open><summary>Description</summary><div class="p-desc">{desc}</div></details>
        <details><summary>Sizes &amp; specification</summary><div id="pSpecs"></div></details>
        <details><summary>Delivery &amp; returns</summary><p>Free doorstep delivery across mainland UK. Made-to-order beds are built for you after you order, and we'll give you a delivery day once yours is ready. Measure doorways, stair turns and lifts before ordering — split headboards and two-part bases make tight spaces easier.</p></details>
        <details><summary>Fabric &amp; care</summary><p>Vacuum gently with a soft brush attachment and blot spills straight away with a clean, dry cloth. Velvet pile can be brushed back into shape. Order up to six free swatches to see a fabric in your own light.</p></details>
      </div>
    </section>
  </div>
</div>
<section class="sec p-more" aria-labelledby="pairH"><div class="wrap"><div class="sec-head"><h2 id="pairH">Complete the <em>bed</em></h2></div><div class="grid" id="pair"></div></div></section>
<section class="sec p-more" style="padding-top:0" aria-labelledby="relH"><div class="wrap"><div class="sec-head"><h2 id="relH">You may also <em>like</em></h2><a class="link-arrow" href="{R}{catfile}">All {grouplabel} <span>→</span></a></div><div class="grid" id="related"></div></div></section>
<section class="sec p-more" style="padding-top:0" id="recentSec" hidden aria-labelledby="recH"><div class="wrap"><div class="sec-head"><h2 id="recH">Recently <em>viewed</em></h2></div><div class="grid" id="recent"></div></div></section>
<div class="sticky-buy" id="stickyBuy"><div><b>{name}</b><span id="sbPrice">{price}</span></div><button class="btn gold sm" id="sbAdd">Add to bag</button></div>'''
for p in CAT:
    g = TYPE_GROUP[p['t']]
    paras = full_desc(p['s']) or ['Handmade to order in the UK in your choice of size and fabric, and delivered free to your door.']
    lede = p['d'] or paras[0]
    lede = (lede[:220].rsplit(' ', 1)[0] + '…') if len(lede) > 220 else lede
    ims = p['im']
    thumbs = ''.join(f'<button data-i="{i}" aria-label="Photo {i+1}" aria-pressed="{str(i==0).lower()}"><img src="{('{R}assets/p/%d-%d-s.webp' % (p['i'], i)) if p.get('lc', 0) > i else 'https://bargainbedstore.com/wp-content/uploads/' + E(s)}" alt="" loading="lazy" width="56" height="56"></button>' for i, s in enumerate(ims)) if len(ims) > 1 else ''
    body = PROD_TPL.format(
        crumbs=crumbs([('Home', '{R}index.html'), (GROUP_LABEL[g], '{R}' + CAT_FILE[g]), (p['n'], None)]),
        mainstyle='' if len(ims) > 1 else ' style="bottom:0"', thumbstyle='' if len(ims) > 1 else ' hidden',
        img0=('{R}assets/p/%d-0-l.webp' % p['i'] if p.get('lc') else 'https://bargainbedstore.com/wp-content/uploads/' + E((p.get('f') or ims)[0])) if ims else 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
        alt=E(p['n']), thumbs=thumbs, typelabel=E(TYPE_LABEL[p['t']] + (' · ' + p['c'] if p['c'] and p['c'] != TYPE_LABEL[p['t']] else '')),
        name=E(p['n']), price=('From ' if p['hi'] > p['p'] else '') + money(p['p']), was=f'<s>{money(p["r"])}</s>' if p['r'] else '',
        lede=E(lede), desc=''.join(f'<p>{E(x)}</p>' for x in paras), R='{R}', catfile=CAT_FILE[g], grouplabel=GROUP_LABEL[g].lower())
    pc = json.dumps(slim_cfg(p['s']), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    body += ('\n<script type="application/json" id="pcfg">' + pc + '</script>\n'
             '<script defer src="{R}assets/fk-fabric.js"></script>\n<script defer src="{R}assets/fk-icons.js"></script>')
    page(f'products/{p["s"]}.html', f'{p["n"]} | FurnitureKraze', lede, body, active='mattress' if g == 'mattress' else 'box' if g == 'box' else 'beds',
         data=f'data-page="product" data-slug="{E(p["s"])}"')

open(os.path.join(OUT, 'assets', 'fk-icons.js'), 'w', encoding='utf-8').write('window.BBC_ICONS=' + json.dumps(ICONS, ensure_ascii=False) + ';')
# ---------- STUDIO ----------
studio = S_STUDIO.replace('<button class="btn light sm" id="stShop">See matching beds</button>', '<a class="btn light sm" id="stShop" href="#">See matching beds</a>')
studio = studio.replace('<section class="studio sec" id="studio" aria-labelledby="studioH">', '<section class="studio sec studio-page" id="studio" aria-labelledby="studioH">')
studio = studio.replace('<div class="sec-head">', '<div class="sec-head">' + crumbs([('Home', '{R}index.html'), ('3D Studio', None)]).replace('class="crumbs"', 'class="crumbs light"'), 1)
studio += '''<section class="sec" aria-labelledby="matchH"><div class="wrap"><div class="sec-head"><h2 id="matchH">Real beds in <em>this style</em></h2><p>Every one is made to order, so you can have any of these in the fabric and size you picked above.</p></div><div class="grid" id="stMatch"></div></div></section>'''
page('studio.html', '3D Bed Studio | FurnitureKraze', 'Design your bed in 3D: choose the frame, headboard, fabric and size, then see it in your room with AR.', studio, active='studio', data='data-page="studio"')

# ---------- LOOKBOOK ----------
look = S_LOOK.replace('<p class="eyebrow" style="color:var(--gold-3)">The bedroom lookbook</p>', crumbs([('Home', '{R}index.html'), ('Lookbook', None)]).replace('class="crumbs"', 'class="crumbs light"'))
look = look.replace('<h2 id="lookH"', '<h1 id="lookH"').replace('Rooms to <em>wake up in</em></h2>', 'Rooms to <em>wake up in</em></h1>')
look += '<div class="wrap" id="moods"></div>'
page('lookbook.html', 'Bedroom Lookbook | FurnitureKraze', 'Bedroom ideas by mood and colour, with the beds to shop.', look, active='lookbook', data='data-page="lookbook"')

# ---------- SHOWROOM ----------
room = page_head('The 360° <em>showroom</em>', 'Step inside and look around. Tap a hotspot to open that bed.', [('Home', '{R}index.html'), ('Showroom', None)])
room += re.sub(r'<div class="center-head">.*?</div>\s*', '', S_ROOM, count=1, flags=re.S).replace('style="padding-top:0"', 'style="padding-top:10px"')
room += S_USP
page('showroom.html', '360° Showroom | FurnitureKraze', 'Walk around our beds in a 360° virtual showroom.', room, active='showroom', data='data-page="showroom"')

# ---------- HELP ----------
helpb = page_head('Help &amp; <em>delivery</em>', 'Everything you need to know before your bed arrives.', [('Home', '{R}index.html'), ('Help', None)])
helpb += S_FAQ.replace('<h2 id="faqH" class="split" data-split style="font-size:clamp(2.6rem,5vw,4.4rem);margin-top:14px">Questions, <em>answered</em></h2>', '<h2 id="faqH" style="font-size:clamp(2.2rem,4vw,3.4rem);margin-top:14px">Questions, <em>answered</em></h2>')
helpb += '''<section class="sec" style="padding-top:0" aria-labelledby="measH"><div class="wrap help-grid">
  <div class="help-card" data-reveal><h2 id="measH">Before you order</h2><ol class="steps"><li><b>Measure the room.</b> Allow about 60 cm of walking space either side and at the foot of the bed.</li><li><b>Measure the route.</b> Check doorways, stair turns and lift openings against the packed sizes on each product page.</li><li><b>Choose a base.</b> Ottomans need space above to lift; divans with drawers need about 50 cm to the side to open them.</li><li><b>Order swatches.</b> Up to six free fabric samples so you can see colours in your own light.</li></ol></div>
  <div class="help-card dark" data-reveal style="--d:.1s"><h2>Contact us</h2><p>Our team can help with sizes, fabrics and delivery.</p><dl class="facts"><div><dt>Phone</dt><dd>To be confirmed</dd></div><div><dt>Email</dt><dd>To be confirmed</dd></div><div><dt>Hours</dt><dd>To be confirmed</dd></div></dl><p class="placeholder-note" style="color:#b9aa98">Contact details are placeholders until FurnitureKraze's details are confirmed.</p></div>
</div></section>'''
page('help.html', 'Help & Delivery | FurnitureKraze', 'Delivery, sizing, fabrics and AR help for FurnitureKraze beds.', helpb, active='help', data='data-page="help"')

open(os.path.join(OUT, 'vercel.json'), 'w').write(json.dumps({'headers': [{'source': '/assets/(p|models|masks|swatches|img)/(.*)', 'headers': [{'key': 'Cache-Control', 'value': 'public, max-age=604800, stale-while-revalidate=86400'}]}, {'source': '/assets/(.*)\\.(js|css|svg)', 'headers': [{'key': 'Cache-Control', 'value': 'public, max-age=3600, stale-while-revalidate=86400'}]}]}, indent=1))
print('pages:', len(os.listdir(OUT)) - 2, 'products:', len(os.listdir(os.path.join(OUT, 'products'))))

# ---------- no long dashes anywhere in the site text ----------
def undash(s):
    s = re.sub(r'\s+[—–]\s+', ', ', s)
    return s.replace('—', '-').replace('–', '-')
n = 0
for dp, _, fs in os.walk(OUT):
    for f in fs:
        if f.endswith(('.html', '.js', '.css')):
            fp = os.path.join(dp, f); t = open(fp, encoding='utf-8').read()
            if '—' in t or '–' in t:
                open(fp, 'w', encoding='utf-8').write(undash(t)); n += 1
print('dashes removed from', n, 'files')
# serve the WebP copies of the local photos
for dp, _, fs in os.walk(OUT):
    for f in fs:
        if f.endswith(('.html', '.js', '.css')):
            fp = os.path.join(dp, f); t = open(fp, encoding='utf-8').read(); t2 = t
            for n_ in IMGS: t2 = t2.replace('assets/img/' + n_, 'assets/img/' + n_[:-4] + '.webp')
            if t2 != t: open(fp, 'w', encoding='utf-8').write(t2)
