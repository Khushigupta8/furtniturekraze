b = open('build_site.py', encoding='utf-8').read()
old_wm = '<span class="brand-type"><span class="brand-the">Furniture</span><span class="brand-name">Kraze</span></span>'
assert b.count(old_wm) == 2, b.count(old_wm)
b = b.replace(old_wm, '<span class="wm">Furniture<b>Kraze</b></span>')
b = b.replace('<img src="{R}assets/fk-mark.svg" alt="" width="44" height="44">\n      <span class="wm">', '<img src="{R}assets/fk-mark.svg" alt="" width="40" height="40">\n      <span class="wm">')
# mobile drawer gets a heading + the bed-style links stay visible inside it
a = '''          <div class="dd-col"><b>By style</b>{bed_links}<a href="{R}shop.html">Shop all</a></div>'''
assert a in b
open('build_site.py', 'w', encoding='utf-8').write(b)

u = open('site_ui.js', encoding='utf-8').read()
a = "$('#menuBtn').onclick=()=>{const n=$('#nav');n.classList.toggle('open');$('#menuBtn').setAttribute('aria-expanded',n.classList.contains('open'));document.body.classList.toggle('locked',n.classList.contains('open'))};"
assert a in u
u = u.replace(a, """const MENU_ICON=$('#menuBtn').innerHTML,CLOSE_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function setMenu(on){const n=$('#nav');n.classList.toggle('open',on);$('#menuBtn').setAttribute('aria-expanded',on);$('#menuBtn').setAttribute('aria-label',on?'Close menu':'Menu');$('#menuBtn').innerHTML=on?CLOSE_ICON:MENU_ICON;document.body.classList.toggle('locked',on);document.body.classList.toggle('menu-open',on)}
$('#menuBtn').onclick=()=>setMenu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(document.body.classList.contains('menu-open')&&!e.target.closest('#nav,#menuBtn'))setMenu(false)});
$$('#nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));""")
a = "document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#cam').classList.contains('on'))return closeCam();closeSearch();closeDrawer()}"
assert a in u
u = u.replace(a, "document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#cam').classList.contains('on'))return closeCam();closeSearch();closeDrawer();setMenu(false)}")
open('site_ui.js', 'w', encoding='utf-8').write(u)

css = r'''
/* =================== header =================== */
.announce{font-size:.78rem}
.announce .marquee span{padding:9px 22px}
header.mast{position:sticky;top:0;z-index:100;background:var(--paper);box-shadow:0 1px 0 var(--rule)}
header.mast .in,header.mast.scrolled .in{padding:12px var(--gutter);gap:28px}
header.mast.scrolled{background:color-mix(in srgb,var(--paper) 90%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.wordmark{gap:10px;flex:none}
.wordmark img{width:40px;height:40px}
.wm{font:400 1.6rem/1 var(--serif);letter-spacing:-.015em;white-space:nowrap;color:var(--ink)}
.wm b{font-weight:400;font-style:italic;color:var(--gold)}
footer .wm{color:#fff}
nav.main{gap:clamp(14px,2vw,30px)}
nav.main>a,nav.main .dd>a{font-size:.93rem;font-weight:500}
.hact{gap:2px}
.menu-dim{display:none}
@media (max-width:1060px){
  header.mast .in,header.mast.scrolled .in{padding:10px 16px;gap:10px}
  .wordmark img{width:34px;height:34px}
  .wm{font-size:1.35rem}
  .hact{margin-left:auto}
  .icon-btn{width:40px;height:40px}
  /* slide-in menu */
  nav.main{display:flex;position:fixed;top:0;right:0;bottom:0;left:auto;width:min(86vw,360px);z-index:99;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:0;margin:0;padding:80px 26px 30px;background:var(--paper);box-shadow:-30px 0 60px -30px #0007;overflow-y:auto;transform:translateX(105%);visibility:hidden;transition:transform .45s var(--ease-out),visibility 0s .45s}
  nav.main.open{transform:none;visibility:visible;transition:transform .45s var(--ease-out);padding-top:80px}
  nav.main>a,nav.main .dd>a{font:400 1.7rem/1.1 var(--serif);padding:14px 0;border-bottom:1px solid var(--rule)}
  nav.main a::after{display:none}
  nav.main .dd{flex-direction:column;align-items:stretch}
  nav.main.open .dd-menu,nav.main .dd-menu{position:static;display:block;opacity:1;visibility:visible;transform:none;padding:10px 0 6px;border:0;box-shadow:none;background:none}
  nav.main .dd-menu .dd-col{display:flex;flex-wrap:wrap;gap:8px;white-space:normal}
  nav.main .dd-menu .dd-col b,nav.main .dd-menu .dd-feat,nav.main .dd-menu .dd-col+.dd-col{display:none}
  nav.main .dd-menu .dd-col a{font-size:.85rem;padding:7px 12px;border:1px solid var(--rule);border-radius:999px;color:var(--ink)}
  body.menu-open::after{content:"";position:fixed;inset:0;z-index:98;background:#1d181480}
  body.menu-open header.mast{z-index:120}
  body.menu-open .hact{position:relative;z-index:101}
  nav.main.open a{font-family:var(--serif)}
}
@media (max-width:640px){
  .announce{font-size:.72rem}
  .announce .marquee span{padding:7px 16px}
  .wm{font-size:1.25rem}
}
'''
open('site_extra.css', 'a', encoding='utf-8').write(css)
print('ok')
