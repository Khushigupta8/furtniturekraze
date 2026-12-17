/* FurnitureKraze, shared UI for every page. Needs fk-data.js and fk-engine.js first. */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAGE=document.body.dataset.page||'';
const CAT_PAGES={all:'shop.html',divan:'divan-beds.html',ottoman:'ottoman-beds.html',upholstered:'upholstered-beds.html',wingback:'wingback-beds.html',sleigh:'sleigh-beds.html',mattress:'mattresses.html',box:'storage-boxes.html',pet:'pet-beds.html',headboard:'headboards.html',care:'bed-care.html'};
const purl=p=>p.dyn?ROOT+'products/item.html?s='+encodeURIComponent(p.s):ROOT+'products/'+p.s+'.html';
const curl=g=>ROOT+(CAT_PAGES[g]||'shop.html');
const byId=id=>CATALOG.find(p=>p.i===id);
const bySlug=s=>CATALOG.find(p=>p.s===s);
const groupOf=t=>(GROUPS.find(g=>g[2]&&g[2].includes(t))||GROUPS[0])[0];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* photos: our own small WebP copies (s 480px, m 960px, l 1500px), falling back to the store's files */
const pimg=(p,i=0,sz='s')=>{if(!p.im.length)return null;i=Math.min(i,p.im.length-1);const u=p.im[i];return p.lc>i?ROOT+'assets/p/'+p.i+'-'+i+'-'+sz+'.webp':/^https?:/.test(u)?u:/^assets\//.test(u)?ROOT+u:IMG_BASE+u};
const pfull=(p,i=0)=>pimg(p,i,'l');
function toast(t){$('#toastT').textContent=t;const el=$('#toast');el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),2600)}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
/* ---------- Supabase (publishable key: safe in the browser, tables are locked down by row level security) ---------- */
const SB={url:'https://ctjyzqxsdtmnydxbfqqr.supabase.co',key:'sb_publishable_Xi_trCmBrzPx1Y8F7T47KQ_m2wIupjH'};
/* emails the shop about a new request (does nothing until alerts are set up; see api/notify.js) */
function notify(kind,id){if(!id)return;try{fetch(ROOT+'api/notify',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,id})}).catch(()=>{})}catch(e){}}
function sbInsert(table,row){return fetch(SB.url+'/rest/v1/'+table,{method:'POST',headers:{apikey:SB.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(row)})}

/* ---------- announcement, split headings, reveal ---------- */
(()=>{const el=$('#marquee');if(!el)return;const live=window.FK_SETTINGS&&Array.isArray(FK_SETTINGS.announcements)?FK_SETTINGS.announcements.filter(Boolean):null;if(live&&!live.length){const bar=el.closest('.announce');if(bar)bar.hidden=true;return}const items=live||['Free UK doorstep delivery','Handmade in the UK, made to order','3-year warranty on every frame','Up to 6 free fabric swatches','Old bed recycling available'];
 el.innerHTML=[...items,...items].map(t=>`<span>${esc(t)}</span>`).join('')})();
$$('[data-split]').forEach(h=>{let i=0;const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const frag=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){frag.append(' ');return}const o=document.createElement('span');o.className='w';const s=document.createElement('span');s.textContent=w;s.style.setProperty('--i',i++);o.append(s);frag.append(o)});c.replaceWith(frag)}else walk(c)})};walk(h);h.classList.add('split')});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -5% 0px'});
function observe(root=document){root.querySelectorAll('[data-reveal],[data-split]').forEach(el=>io.observe(el))}
observe();
function tilt(el,amt=8){if(reduce||matchMedia('(hover:none)').matches)return;el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;el.style.setProperty('--ry',(x-.5)*amt+'deg');el.style.setProperty('--rx',(.5-y)*amt+'deg');el.style.setProperty('--gx',x*100+'%');el.style.setProperty('--gy',y*100+'%')});el.addEventListener('pointerleave',()=>{el.style.setProperty('--ry','0deg');el.style.setProperty('--rx','0deg')})}

/* ---------- product cards ---------- */
const thumbQ=[];let thumbBusy=false;
function pumpThumbs(){if(thumbBusy||!thumbQ.length)return;thumbBusy=true;const run=()=>{const[p,im]=thumbQ.shift();if(im.isConnected)im.src=renderThumb(p);thumbBusy=false;setTimeout(pumpThumbs,160)};(window.requestIdleCallback||setTimeout)(run,{timeout:600})}
const thumbIO=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;thumbIO.unobserve(e.target);const p=byId(+e.target.dataset.render);const im=e.target.querySelector('img');if(thumbCache[p.i]){im.src=thumbCache[p.i];return}thumbQ.push([p,im]);pumpThumbs()}),{rootMargin:'100px'});
function priceHTML(p){return (p.hi>p.p?'<span class="from">From</span> ':'')+`<b>${money(p.p)}</b>`+(p.r?` <s>${money(p.r)}</s>`:'')}
function card(p,n=0){
  const has=p.im.length>0,sizes=sizesFor(p),u=purl(p);
  return `<article class="card" style="--n:${n}">
    <a class="media${has?'':' rendered'}" href="${u}" ${has?'':`data-render="${p.i}"`} aria-label="${esc(p.n)}">
      ${p.save?`<span class="tag">−${p.save}%</span>`:''}${has?(p.g?'<span class="tag r g3">Real 3D · AR</span>':''):'<span class="tag r">3D render</span>'}
      <img src="${has?pimg(p):'data:image/gif;base64,R0lGODlhAQABAAAAACw='}" alt="" loading="lazy" decoding="async" width="480" height="480">
      ${p.im[1]?`<img class="alt" data-src="${pimg(p,1)}" alt="">`:''}
      <span class="glare"></span>
      <span class="qa"><span data-hash="360"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>360°</span><span data-hash="ar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/></svg>AR</span></span>
    </a>
    <div class="body"><span class="cat">${TYPE_LABEL[p.t]}${sizes.length?' · '+sizes.length+' sizes':''}</span><h3><a href="${u}">${esc(p.n)}</a></h3><div class="prices">${priceHTML(p)}</div></div>
    <button class="add" data-add="${p.i}" aria-label="Add ${esc(p.n)} to bag"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></button>
  </article>`;
}
function mountCards(root){root.querySelectorAll('.card .media').forEach(m=>{const alt=m.querySelector('img.alt[data-src]');if(alt)m.addEventListener('pointerenter',()=>{if(!alt.getAttribute('src'))alt.src=alt.dataset.src},{once:true});tilt(m,10);if(m.dataset.render&&HAS3D)thumbIO.observe(m)})}
function defaultSel(p){const s=sizesFor(p);return{size:s.includes('Double')?'Double':s[0]||null,color:colorsFor(p).length?guessColor(p):null,headboard:p.a.Headboard?p.a.Headboard.find(h=>/free/i.test(h))||p.a.Headboard[0]:null,storage:p.a.Storage?p.a.Storage[0]:null}}
document.addEventListener('click',e=>{
  const h=e.target.closest('[data-hash]');if(h){const a=h.closest('a');if(a){e.preventDefault();location.href=a.getAttribute('href')+'#'+h.dataset.hash;return}}
  const add=e.target.closest('[data-add]');if(add){e.preventDefault();const p=byId(+add.dataset.add);addToBag(p,defaultSel(p),1)}
});

/* ---------- bag ---------- */
let bag=store.get('fk-bag',[]).filter(b=>b&&byId(b.id));let promo=store.get('fk-promo',0),promoCode=store.get('fk-promo-code','');if(promo&&!promoCode){promo=0;store.set('fk-promo',0)}
function saveBag(){store.set('fk-bag',bag)}
function bagCount(bump){const n=bag.reduce((s,b)=>s+b.q,0);const el=$('#bagCount');el.textContent=n;el.classList.toggle('on',n>0);if(bump){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}}
function addToBag(p,sel,q){const price=sel._price!=null?sel._price:priceFor(p,sel);const key=[p.i,sel.size,sel.color,sel.headboard,sel.storage,(sel.extra||[]).join(';')].join('|');const ex=bag.find(b=>b.key===key);if(ex)ex.q+=q;else bag.push({key,id:p.i,sel,q,price});saveBag();bagCount(true);renderBag();toast(`${p.n} added to your bag`)}
function renderBag(){
  if(!bag.length){$('#dItems').innerHTML='<div class="d-empty"><p style="font:400 1.7rem var(--serif);color:var(--ink);margin-bottom:8px">Your bag is empty</p><p>Find a bed you love and it will appear here.</p></div>';$('#dFoot').innerHTML=`<a class="btn" href="${ROOT}shop.html" style="justify-content:center">Browse the collection</a>`;return}
  $('#dItems').innerHTML=bag.map((b,i)=>{const p=byId(b.id);const src=p.im.length?pimg(p):(HAS3D?renderThumb(p):'');return `<div class="d-item"><a href="${purl(p)}"><img src="${src}" alt=""></a><div><h4><a href="${purl(p)}" style="text-decoration:none">${esc(p.n)}</a></h4><small>${(b.sel.extra&&b.sel.extra.length?b.sel.extra:[b.sel.size,b.sel.color,b.sel.headboard,b.sel.storage].filter(Boolean)).map(esc).join(' · ')}</small><div class="qty"><button data-dq="${i}" data-d="-1" aria-label="Decrease">−</button><output>${b.q}</output><button data-dq="${i}" data-d="1" aria-label="Increase">+</button></div></div><div style="text-align:right;display:grid;gap:8px;align-content:space-between"><b style="font-weight:500">${money(b.price*b.q)}</b><button class="rm" data-rm="${i}">Remove</button></div></div>`}).join('');
  const sub=bag.reduce((s,b)=>s+b.price*b.q,0),disc=sub*promo;
  $('#dFoot').innerHTML=`<div class="promo"><input id="promoIn" placeholder="Promo code" aria-label="Promo code"><button class="btn ghost sm" id="promoBtn">Apply</button></div>
   <div class="row"><span>Subtotal</span><span>${money(sub)}</span></div>${promo?`<div class="row" style="color:var(--sale)"><span>Promo ${esc(promoCode)} −${Math.round(promo*100)}%</span><span>−${money(disc)}</span></div>`:''}<div class="row"><span>Delivery</span><span style="color:var(--ok)">Free</span></div>
   <div class="row total"><span>Total</span><span>${money(sub-disc)}</span></div><p class="klarna">or 3 interest-free payments of ${money((sub-disc)/3)} with <b>Klarna.</b></p><button class="btn gold" id="checkout" style="justify-content:center">Checkout</button>`;
}
$('#dItems').addEventListener('click',e=>{const d=e.target.closest('[data-dq]');if(d){const b=bag[+d.dataset.dq];b.q=Math.max(1,b.q+ +d.dataset.d)}const r=e.target.closest('[data-rm]');if(r)bag.splice(+r.dataset.rm,1);if(d||r){saveBag();bagCount();renderBag()}});
$('#dFoot').addEventListener('click',e=>{if(e.target.id==='promoBtn'){const v=$('#promoIn').value.trim().toUpperCase();if(!v)return;e.target.disabled=true;fetch(SB.url+'/rest/v1/rpc/check_promo',{method:'POST',headers:{apikey:SB.key,'Content-Type':'application/json'},body:JSON.stringify({p_code:v})}).then(r=>r.ok?r.json():null).then(pct=>{if(pct>0){promo=pct/100;promoCode=v;store.set('fk-promo',promo);store.set('fk-promo-code',v);toast(`Promo applied, ${pct}% off`);renderBag()}else{e.target.disabled=false;toast('That code isn’t valid')}}).catch(()=>{e.target.disabled=false;toast('Couldn’t check that code, please try again')})}if(e.target.id==='checkout')renderCheckout();if(e.target.id==='coBack')renderBag()});
function renderCheckout(){const sub=bag.reduce((s,b)=>s+b.price*b.q,0),disc=sub*promo;
  $('#dFoot').innerHTML=`<form class="co-form" id="coForm"><p class="co-note">Send us your order and we’ll call to confirm delivery and take payment. Total <b>${money(sub-disc)}</b></p>
   <input name="customer_name" required maxlength="200" autocomplete="name" placeholder="Full name" aria-label="Full name">
   <input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="Email address" aria-label="Email address">
   <input name="phone" type="tel" required maxlength="40" autocomplete="tel" placeholder="Phone number" aria-label="Phone number">
   <textarea name="address" required maxlength="1000" rows="2" autocomplete="street-address" placeholder="Delivery address" aria-label="Delivery address"></textarea>
   <input name="postcode" required maxlength="12" autocomplete="postal-code" placeholder="Postcode" aria-label="Postcode">
   <button class="btn gold" style="justify-content:center">Place order request</button><button type="button" class="rm" id="coBack">Back to bag</button></form>`;
  $('#coForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,btn=f.querySelector('.btn');const d=Object.fromEntries(new FormData(f));
   const items=bag.map(b=>{const p=byId(b.id);return{id:b.id,name:p?p.n:'',options:b.sel,qty:b.q,price:b.price}});
   const id=(crypto.randomUUID&&crypto.randomUUID())||undefined;btn.disabled=true;btn.textContent='Sending…';
   try{const r=await sbInsert('orders',{...(id?{id}:{}),...d,items,promo_code:promo?promoCode:null,subtotal:+sub.toFixed(2),discount:+disc.toFixed(2),total:+(sub-disc).toFixed(2)});
    if(!r.ok)throw new Error(r.status);notify('order',id);bag.length=0;saveBag();bagCount();promo=0;promoCode='';store.set('fk-promo',0);store.set('fk-promo-code','');
    $('#dItems').innerHTML=`<div class="d-empty"><p style="font:400 1.7rem var(--serif);color:var(--ink);margin-bottom:8px">Thank you, ${esc(d.customer_name.split(' ')[0])}</p><p>Your order request is in${id?' (ref '+id.slice(0,8).toUpperCase()+')':''}. We’ll be in touch within one working day to confirm.</p></div>`;
    $('#dFoot').innerHTML=`<a class="btn" href="${ROOT}shop.html" style="justify-content:center">Keep browsing</a>`}
   catch(err){btn.disabled=false;btn.textContent='Place order request';toast('Sorry, that didn’t go through. Please try again')}})}
function lockIfOpen(){const any=$('#drawer').classList.contains('on')||$('#search').classList.contains('on');$('#overlay').classList.toggle('on',any);document.body.classList.toggle('locked',$('#drawer').classList.contains('on'))}
function openDrawer(){renderBag();$('#drawer').classList.add('on');$('#drawer').setAttribute('aria-hidden','false');lockIfOpen();setTimeout(()=>$('#dClose').focus(),300)}
function closeDrawer(){$('#drawer').classList.remove('on');$('#drawer').setAttribute('aria-hidden','true');lockIfOpen()}
$('#bagBtn').onclick=openDrawer;$('#dClose').onclick=closeDrawer;bagCount();

/* ---------- search ---------- */
function openSearch(){$('#search').classList.add('on');$('#search').setAttribute('aria-hidden','false');lockIfOpen();renderSearch();setTimeout(()=>$('#sInput').focus(),200)}
function closeSearch(){$('#search').classList.remove('on');$('#search').setAttribute('aria-hidden','true');lockIfOpen()}
function renderSearch(){const q=$('#sInput').value.trim().toLowerCase();const words=q.split(/\s+/).filter(Boolean);const all=CATALOG.filter(p=>words.every(w=>p.hay.includes(w)));const res=all.slice(0,30);
  $('#sRes').innerHTML=(res.length?res.map(p=>`<a href="${purl(p)}"><img src="${p.im.length?pimg(p):LOCAL.hero}" alt="" loading="lazy"><span><b>${esc(p.n)}</b><small>${TYPE_LABEL[p.t]} · ${money(p.p)}</small></span></a>`).join(''):'<p style="color:var(--muted)">No matches.</p>')
   +(q?`<a class="s-all" href="${ROOT}shop.html?q=${encodeURIComponent(q)}">See all ${all.length} results →</a>`:'')}
$('#searchBtn').onclick=openSearch;$('#sClose').onclick=closeSearch;$('#sInput').addEventListener('input',renderSearch);
$('#sInput').addEventListener('keydown',e=>{if(e.key==='Enter'){const q=e.target.value.trim();if(q)location.href=ROOT+'shop.html?q='+encodeURIComponent(q)}});
$('#overlay').onclick=()=>{closeSearch();closeDrawer()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#cam').classList.contains('on'))return closeCam();closeSearch();closeDrawer();setMenu(false)}if(e.key==='/'&&!/input|select|textarea/i.test(document.activeElement.tagName)){e.preventDefault();openSearch()}});
const MENU_ICON=$('#menuBtn').innerHTML,CLOSE_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function setMenu(on){const n=$('#nav');n.classList.toggle('open',on);$('#menuBtn').setAttribute('aria-expanded',on);$('#menuBtn').setAttribute('aria-label',on?'Close menu':'Menu');$('#menuBtn').innerHTML=on?CLOSE_ICON:MENU_ICON;document.body.classList.toggle('locked',on);document.body.classList.toggle('menu-open',on)}
$('#menuBtn').onclick=()=>setMenu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(document.body.classList.contains('menu-open')&&!e.target.closest('#nav,#menuBtn'))setMenu(false)});
$$('#nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
$('#newsForm')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button'),email=f.querySelector('input').value.trim();b.disabled=true;try{const r=await sbInsert('newsletter_subscribers',{email,source:location.pathname});if(r.ok||r.status===409){f.reset();toast(r.ok?'Thanks, you’re on the list':'You’re already on the list')}else toast('Sorry, that didn’t go through. Please try again')}catch(err){toast('Sorry, that didn’t go through. Please try again')}b.disabled=false});

/* ---------- free fabric swatches (requests land in the admin panel) ---------- */
function openSwatch(p,cur){const cols=colorsFor(p);if(!cols.length)return;let dlg=$('#swDlg');if(dlg)dlg.remove();
  dlg=document.createElement('dialog');dlg.id='swDlg';dlg.className='sw-dlg';
  dlg.innerHTML=`<form method="dialog" class="sw-form"><header><h3>Free fabric swatches</h3><button type="button" class="x" data-x aria-label="Close">×</button></header>
   <p class="sw-note">Choose up to 6 fabrics for the <b>${esc(p.n)}</b>. We post them free within the UK.</p>
   <div class="sw-pick">${cols.map(c=>`<label><input type="checkbox" name="f" value="${esc(c)}" ${c===cur?'checked':''}><span class="sw" style="--c:${FABRICS[c]}"></span>${esc(c)}</label>`).join('')}</div>
   <input name="name" required maxlength="200" autocomplete="name" placeholder="Full name" aria-label="Full name">
   <input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="Email address" aria-label="Email address">
   <textarea name="address" required maxlength="1000" rows="2" autocomplete="street-address" placeholder="Postal address" aria-label="Postal address"></textarea>
   <input name="postcode" required maxlength="12" autocomplete="postal-code" placeholder="Postcode" aria-label="Postcode">
   <button class="btn gold" value="send" style="justify-content:center">Send my swatches</button></form>`;
  document.body.append(dlg);dlg.showModal();
  dlg.querySelector('[data-x]').onclick=()=>dlg.close();dlg.addEventListener('close',()=>dlg.remove());
  dlg.querySelector('.sw-pick').addEventListener('change',e=>{const on=dlg.querySelectorAll('[name=f]:checked');if(on.length>6){e.target.checked=false;toast('Up to 6 swatches per order')}});
  dlg.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,fabrics=[...f.querySelectorAll('[name=f]:checked')].map(x=>x.value);
   if(!fabrics.length)return toast('Pick at least one fabric');const btn=f.querySelector('.btn');btn.disabled=true;btn.textContent='Sending…';
   const sid=(crypto.randomUUID&&crypto.randomUUID())||undefined;
   try{const r=await sbInsert('swatch_requests',{...(sid?{id:sid}:{}),name:f.name.value.trim(),email:f.email.value.trim(),address:f.address.value.trim(),postcode:f.postcode.value.trim(),product_slug:p.s,product_name:p.n,fabrics});
    if(!r.ok)throw new Error(r.status);notify('swatch',sid);dlg.close();toast('Thanks, your swatches are on the way')}
   catch(err){btn.disabled=false;btn.textContent='Send my swatches';toast('Sorry, that didn’t go through. Please try again')}})}

/* ---------- AR + camera preview (shared) ---------- */
let mvReady=null;
function loadMV(){return mvReady||(mvReady=import('https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js'))}
function exportGLB(obj){return new Promise((res,rej)=>{try{const ex=new THREE.GLTFExporter();const clone=obj.clone(true);clone.userData={};clone.traverse(o=>{o.userData={};if(o.isMesh&&o.material&&o.material.bumpMap){o.material=o.material.clone();o.material.bumpMap=null}});ex.parse(clone,r=>res(new Blob([r],{type:'model/gltf-binary'})),{binary:true})}catch(e){rej(e)}})}
function makeMV(host){const mv=document.createElement('model-viewer');['camera-controls','ar','auto-rotate'].forEach(a=>mv.setAttribute(a,''));mv.setAttribute('ar-modes','webxr scene-viewer quick-look');mv.setAttribute('ar-scale','fixed');mv.setAttribute('shadow-intensity','1.05');mv.setAttribute('shadow-softness','0.9');mv.setAttribute('exposure','1.0');mv.setAttribute('camera-orbit','38deg 74deg auto');mv.setAttribute('min-camera-orbit','auto 45deg auto');mv.setAttribute('max-camera-orbit','auto 88deg auto');mv.setAttribute('auto-rotate-delay','0');mv.setAttribute('interaction-prompt','none');mv.setAttribute('touch-action','pan-y');
  const slot=document.createElement('button');slot.slot='ar-button';slot.style.display='none';mv.append(slot);host.prepend(mv);mv.addEventListener('ar-status',e=>{if(e.detail.status==='failed')toast('AR could not start on this device, try the camera preview')});return mv}
function mvLoaded(mv){return mv.loaded?Promise.resolve():new Promise(r=>mv.addEventListener('load',r,{once:true}))}
function loadImg(u){return new Promise((r,j)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=j;i.src=u})}
async function tintMV(mv,hex,ref){await mvLoaded(mv);const m=mv.model&&mv.model.materials[0];const t=m&&m.pbrMetallicRoughness.baseColorTexture;if(!t||!t.texture)return;
  if(!mv._prep)mv._prep=(async()=>{await new Promise(r=>setTimeout(r,500));/* the thumbnail comes back in linear colour; convert to sRGB so colours match what you see */
    const im=await loadImg(await t.texture.source.createThumbnail(2048,2048));const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);
    const id=x.getImageData(0,0,c.width,c.height),dd=id.data,T=new Uint8Array(256);for(let i=0;i<256;i++){const v=i/255;T[i]=Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))}
    for(let i=0;i<dd.length;i+=4){dd[i]=T[dd[i]];dd[i+1]=T[dd[i+1]];dd[i+2]=T[dd[i+2]]}x.putImageData(id,0,0);mv._orig=c;mv._origURL=c.toDataURL('image/jpeg',.92)})();
  await mv._prep;
  const my=(mv._tq=(mv._tq||0)+1);const url=hex?recolourCanvas(mv._orig,hexRGB(hex),ref?hexRGB(ref):null).toDataURL('image/jpeg',.9):mv._origURL;const tex=await mv.createTexture(url);if(my===mv._tq)t.setTexture(tex)}
/* Place any built model in the room: native AR on phones, camera preview elsewhere */
async function arForModel(model,name){
  if(!HAS3D)return;toast('Preparing AR…');
  try{await loadMV();let host=$('#arHidden');if(!host){host=document.createElement('div');host.id='arHidden';host.style.cssText='position:fixed;width:1px;height:1px;left:-10px;top:0;overflow:hidden';document.body.append(host)}
    const mv=host.querySelector('model-viewer')||makeMV(host);model.userData.apply&&model.userData.apply(0,0);const url=URL.createObjectURL(await exportGLB(model));mv.src=url;
    await new Promise(r=>{mv.addEventListener('load',r,{once:true});setTimeout(r,4000)});
    if(mv.canActivateAR)mv.activateAR();else openCam(model,name);
  }catch(e){openCam(model,name)}
}
let camStage=null,camStream=null;
async function openCam(model,name){
  if(!HAS3D)return;$('#cam').classList.add('on');$('#camName').textContent=name||'Your bed';
  if(!camStage){camStage=new Stage($('#camStage'),{auto:false,preserve:true,pitch:.32,yaw:-.5,ground:.35,fit:1.25});camStage.onInteract=()=>$('#reticle').style.display='none';if(!loop.started){loop.started=1;requestAnimationFrame(loop)}}
  camStage.paused=false;const m=model.clone?model:model;camStage.setModel(m);$('#camScale').value=1;camStage.zoom=1;$('#reticle').style.display='';
  m.scale.setScalar(.001);const t0=performance.now();const grow=t=>{const k=Math.min(1,(t-t0)/700);m.scale.setScalar(Math.max(.001,1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(grow)};requestAnimationFrame(grow);
  try{camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});const v=$('#camVideo');v.srcObject=camStream;v.hidden=false;$('#fakeRoom').hidden=true;$('#camMsg').textContent='Drag to turn · slide to resize · tap Save photo'}
  catch(e){$('#camVideo').hidden=true;$('#fakeRoom').hidden=false;$('#camMsg').textContent='Camera unavailable, showing a demo room'}
}
function closeCam(){$('#cam').classList.remove('on');if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null}if(camStage)camStage.paused=true}
$('#camClose').onclick=closeCam;
$('#camScale').oninput=e=>{camStage.zoom=1/ +e.target.value};
$('#camSnap').onclick=()=>{const v=$('#camVideo'),c=document.createElement('canvas'),g=camStage.renderer.domElement;c.width=g.width;c.height=g.height;const x=c.getContext('2d');
  if(!v.hidden&&v.videoWidth){const s=Math.max(c.width/v.videoWidth,c.height/v.videoHeight);x.drawImage(v,(c.width-v.videoWidth*s)/2,(c.height-v.videoHeight*s)/2,v.videoWidth*s,v.videoHeight*s)}else{x.fillStyle='#efe6da';x.fillRect(0,0,c.width,c.height*.58);x.fillStyle='#c9b49a';x.fillRect(0,c.height*.58,c.width,c.height)}
  x.drawImage(g,0,0);const a=document.createElement('a');a.download='my-room-preview.png';a.href=c.toDataURL('image/png');a.click();toast('Photo saved')};
function ring(r,d,s){const deg=s.degrees;const R=$(r),D=$(d);if(R)R.style.strokeDashoffset=100.5*(1-deg/360);if(D)D.textContent=deg+'°'}

/* ---------- scroll: progress, header, parallax + page hooks ---------- */
const mast=$('#mast'),prog=$('#progress');const scrollHooks=[];
function onScroll(){const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;prog.style.transform=`scaleX(${h>0?y/h:0})`;mast.classList.toggle('scrolled',y>20);
  if(!reduce)$$('[data-parallax]').forEach(im=>{const r=im.parentElement.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const k=(r.top+r.height/2-innerHeight/2)/innerHeight;im.style.transform=`translateY(${k*-12}%) scale(1.05)`});
  scrollHooks.forEach(f=>f())}
addEventListener('scroll',()=>requestAnimationFrame(onScroll),{passive:true});addEventListener('resize',onScroll);
function startLoop(){if(HAS3D&&!loop.started){loop.started=1;requestAnimationFrame(loop)}}
const progressOf=el=>{const r=el.getBoundingClientRect();return Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)))};

/* ---------- step-by-step bed configurator (same data and rules as the live store) ---------- */
function makeConfigurator(host,C,hooks){
  const G={};C.groups.forEach(g=>G[g.id]=g);const sel={};
  const val=(gid,vid)=>(G[gid].values||[]).find(v=>v.id===vid);
  const test=(c,s)=>{const a=s[c.field];if(c.op==='is_not')return a!==c.value;if(c.op==='any_of')return[].concat(c.value).includes(a);return a===c.value};
  const evalRule=(r,s)=>!r||!r.conditions||!r.conditions.length?true:(r.type==='any'?r.conditions.some(c=>test(c,s)):r.conditions.every(c=>test(c,s)));
  function visible(){let vis=C.groups.slice();for(let i=0;i<10;i++){const sc={};vis.forEach(g=>{if(sel[g.id]!==undefined)sc[g.id]=sel[g.id]});const nx=C.groups.filter(g=>evalRule(g.show_if,sc));if(nx.length===vis.length&&nx.every((g,k)=>g.id===vis[k].id))return nx;vis=nx}return vis}
  const priceOf=v=>{if(v.price_by&&v.price_by.field){const d=sel[v.price_by.field];return d===undefined||v.price_by.map[d]===undefined?0:+v.price_by.map[d]||0}return +v.price||0};
  const calc=()=>{let t=0;const lines=[];visible().forEach(g=>{const v=sel[g.id]&&val(g.id,sel[g.id]);if(!v)return;const pr=priceOf(v);t+=pr;lines.push({g:g.id,title:g.title,label:v.label,price:pr})});return{total:C.base+t,lines}};
  const tag=p=>p>0?'+'+money(p):'Included';
  const icon=v=>v.icon&&window.BBC_ICONS&&BBC_ICONS[v.icon]?`<span class="bbc-ic">${BBC_ICONS[v.icon]}</span>`:'';
  function optHTML(g,v){
    if(v.divider)return `<p class="bbc-fam">${esc(v.label)}</p>`;
    const id=`o-${g.id}-${v.id}`;
    if(g.control==='swatches')return `<button class="bbc-sw" data-g="${g.id}" data-v="${esc(v.id)}" id="${id}" aria-pressed="false" title="${esc(v.label)}"><span class="bbc-swi">${v.sw?`<img src="${ROOT+v.sw}" alt="" loading="lazy">`:''}</span><span class="bbc-swl">${esc(v.label)}</span></button>`;
    return `<button class="bbc-o ${g.control==='tiles'?'tile':g.control==='toggle'?'tog':'card'}" data-g="${g.id}" data-v="${esc(v.id)}" id="${id}" aria-pressed="false">${icon(v)}<span class="bbc-ot"><b>${esc(v.label)}</b>${v.desc?`<small>${esc(v.desc)}</small>`:''}</span><span class="bbc-op" data-op></span></button>`;
  }
  host.innerHTML=`<div class="bbc">
    <div class="bbc-prog"><div class="bbc-bar"><i id="bbcFill"></i></div><span><b id="bbcDone">0</b> of <b id="bbcTot">0</b> options chosen</span></div>
    ${C.groups.map((g,i)=>`<section class="bbc-g" data-group="${g.id}">
      <button class="bbc-h" type="button" aria-expanded="${i===0}"><span class="bbc-n">${i+1}</span><span class="bbc-tt"><small>${esc(g.title)}</small><b data-chosen>${esc(g.label)}</b></span><span class="bbc-gp" data-gp hidden></span><span class="bbc-tick" aria-hidden="true">✓</span><span class="bbc-chev" aria-hidden="true"></span></button>
      <div class="bbc-body"${i===0?'':' hidden'}>${g.help?`<p class="bbc-help">${esc(g.help)}</p>`:''}${g.warn?`<p class="bbc-warn">${esc(g.warn)}</p>`:''}
        <div class="bbc-opts ${g.control}">${g.values.map(v=>optHTML(g,v)).join('')}</div></div>
    </section>`).join('')}
    <div class="bbc-sum"><button type="button" class="bbc-sumh" aria-expanded="false">Your bed <span class="bbc-chev"></span></button><ul class="bbc-sl" hidden></ul><div class="bbc-total"><span>Total</span><b id="bbcTotal"></b></div></div>
    <p class="bbc-notice" id="bbcNotice" hidden></p></div>`;
  const secs=[...host.querySelectorAll('.bbc-g')];
  const open=(sec,on=true)=>{sec.querySelector('.bbc-h').setAttribute('aria-expanded',on);sec.querySelector('.bbc-body').hidden=!on};
  function render(){
    const vis=visible(),vset=new Set(vis.map(g=>g.id));let n=0;
    secs.forEach(sec=>{const id=sec.dataset.group,g=G[id],shown=vset.has(id);if(!shown&&sel[id])delete sel[id];sec.hidden=!shown;if(!shown)return;n++;sec.querySelector('.bbc-n').textContent=n;
      const v=sel[id]&&val(id,sel[id]);sec.classList.toggle('done',!!v);sec.querySelector('[data-chosen]').textContent=v?v.label:g.label;const gp=sec.querySelector('[data-gp]');gp.hidden=!v;if(v){gp.textContent=tag(priceOf(v));gp.classList.toggle('free',priceOf(v)<=0)}
      sec.querySelectorAll('[data-v]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===sel[id]);const o=b.querySelector('[data-op]');if(o){const vv=val(id,b.dataset.v);const pr=priceOf(vv);o.textContent=tag(pr);o.classList.toggle('free',pr<=0)}})});
    const req=vis.filter(g=>g.required),done=req.filter(g=>sel[g.id]).length;
    $('#bbcFill').style.width=(req.length?done/req.length*100:0)+'%';$('#bbcDone').textContent=done;$('#bbcTot').textContent=req.length;
    const r=calc();$('#bbcTotal').textContent=money(r.total);
    host.querySelector('.bbc-sl').innerHTML=r.lines.map(l=>`<li><span>${esc(l.title)}</span><span>${esc(l.label)}</span><span class="${l.price>0?'':'free'}">${tag(l.price)}</span></li>`).join('');
    hooks.onChange&&hooks.onChange(r);
  }
  host.addEventListener('click',e=>{
    const h=e.target.closest('.bbc-h');if(h){const sec=h.closest('.bbc-g');const on=h.getAttribute('aria-expanded')!=='true';secs.forEach(s=>open(s,false));open(sec,on);return}
    const sh=e.target.closest('.bbc-sumh');if(sh){const l=host.querySelector('.bbc-sl');l.hidden=!l.hidden;sh.setAttribute('aria-expanded',!l.hidden);return}
    const b=e.target.closest('[data-v]');if(!b)return;const gid=b.dataset.g;sel[gid]=b.dataset.v;render();
    hooks.onPick&&hooks.onPick(gid,val(gid,b.dataset.v),b);
    // auto-advance to the next unanswered step
    const vis=visible();const next=vis.find(g=>g.required&&!sel[g.id]);const cur=b.closest('.bbc-g');
    if(next&&G[gid].control!=='swatches'){setTimeout(()=>{secs.forEach(s=>open(s,false));const ns=secs.find(s=>s.dataset.group===next.id);open(ns);const r=ns.getBoundingClientRect();if(r.top<80||r.bottom>innerHeight)ns.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})},260)}
    else if(!next)setTimeout(()=>open(cur,false),260);
  });
  render();
  return{sel,G,val,calc,visible,missing:()=>visible().filter(g=>g.required&&!sel[g.id]),
    nudge(){const m=this.missing();if(!m.length)return false;const n=$('#bbcNotice');n.textContent='Please choose: '+m.map(g=>g.title).join(', ');n.hidden=false;const s=secs.find(x=>x.dataset.group===m[0].id);secs.forEach(x=>open(x,false));open(s);s.classList.remove('nudge');void s.offsetWidth;s.classList.add('nudge');s.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});return true},
    summary(){return this.calc().lines.map(l=>l.title+': '+l.label)},render};
}
/* average colour of a swatch photo (what the live store uses to tint the 3D model) */
const swatchAvg={};
function swatchColour(src){return swatchAvg[src]||(swatchAvg[src]=loadImg(src).then(im=>{const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(im,0,0,24,24);const d=x.getImageData(0,0,24,24).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];n++}return '#'+[r,g,b].map(v=>Math.round(v/n).toString(16).padStart(2,'0')).join('')}))}

/* =================== PAGES =================== */
const pages={};

/* ---------- HOME ---------- */
pages.home=()=>{
  // ribbon
  const pick=CATALOG.filter(p=>p.im.length&&['ottoman','wingback','divan','upholstered','ambassador','sleigh'].includes(p.t)).sort((a,b)=>b.save-a.save).slice(0,16);
  const html=pick.map(p=>`<a href="${purl(p)}"><figure><img src="${pimg(p)}" alt="${esc(p.n)}" loading="lazy"><figcaption><span>${esc(p.n)}</span><b>${money(p.p)}</b></figcaption></figure></a>`).join('');
  $('#ribbon').innerHTML=html+html;
  // collections
  const defs=[['ottoman','Ottoman Beds','Lift-up storage',LOCAL.hero],['divan','Divan Beds','Drawers & headboards',null],['wingback','Wingback Beds','Statement headboards',null],['upholstered','Upholstered Beds','Soft, tailored frames',LOCAL.layered],['mattress','Mattresses','Pocket-sprung & memory',null],['box','Storage Boxes','Blanket & toy boxes',null]];
  const colRows=defs.map(([g,t,s,im],i)=>{const types=GROUPS.find(x=>x[0]===g)[2];const items=CATALOG.filter(p=>types.includes(p.t));const src=im||pimg(items.find(p=>p.im.length),0,'m');return{g,t,s,src,n:items.length,i}});
  $('#cols').innerHTML=`<ol class="cidx">${colRows.map(r=>`<li><a class="crow" data-reveal style="--d:${r.i*.06}s" href="${curl(r.g)}" data-i="${r.i}"><span class="cn">${String(r.i+1).padStart(2,'0')}</span><span class="ct">${r.t}</span><span class="cs">${r.s}</span><span class="cc">${r.n} styles</span><img class="cth" src="${r.src}" alt="" loading="lazy"></a></li>`).join('')}</ol><figure class="cprev" data-reveal><img id="cprevImg" src="${colRows[0].src}" alt=""><figcaption><span id="cprevN">01</span><span id="cprevT">${colRows[0].t}</span></figcaption></figure>`;
  (()=>{const im=$('#cprevImg');let cur=0,tm;const show=i=>{if(i===cur)return;cur=i;const r=colRows[i];im.classList.add('swap');clearTimeout(tm);tm=setTimeout(()=>{im.src=r.src;$('#cprevN').textContent=String(i+1).padStart(2,'0');$('#cprevT').textContent=r.t;const on=()=>im.classList.remove('swap');if(im.complete)on();else im.onload=on},180)};
   $$('#cols .crow').forEach(a=>{const i=+a.dataset.i;a.addEventListener('mouseenter',()=>show(i));a.addEventListener('focus',()=>show(i))});
   colRows.forEach(r=>{const x=new Image();x.src=r.src})})();
  observe($('#cols'));
  // coverflow
  (()=>{const items=CATALOG.filter(p=>p.im.length&&['ottoman','wingback','divan','sleigh','ambassador','upholstered'].includes(p.t)).sort((a,b)=>b.save-a.save).slice(0,12);
   const ringEl=$('#flowRing'),N=items.length,step=360/N;let rot=0,target=0,drag=null;
   ringEl.innerHTML=items.map((p,i)=>`<a class="flow-card" href="${purl(p)}" style="transform:rotateY(${i*step}deg) translateZ(var(--R))"><div class="ph"><img src="${pimg(p,0,'m')}" alt="${esc(p.n)}" loading="lazy" draggable="false"></div><div class="cp"><b>${esc(p.n)}</b><small>${TYPE_LABEL[p.t]} · ${money(p.p)}${p.r?' · was '+money(p.r):''}</small></div></a>`).join('');
   const cards=[...ringEl.children];const flow=$('#flow');const mobile=()=>innerWidth<=640;
   const setR=()=>{const w=cards[0].offsetWidth||260;ringEl.style.setProperty('--R',Math.round(w/2/Math.tan(Math.PI/N)*1.12)+'px')};setR();addEventListener('resize',setR);
   let moved=0;flow.addEventListener('pointerdown',e=>{if(mobile())return;drag={x:e.clientX,t:target};moved=0});
   addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;moved=Math.abs(dx);target=drag.t+dx*.25});
   addEventListener('pointerup',()=>{if(!drag)return;drag=null;target=Math.round(target/step)*step});
   flow.addEventListener('click',e=>{if(moved>6){e.stopPropagation();e.preventDefault();moved=0}},true);
   $('#flowPrev').onclick=()=>target=Math.round(target/step)*step+step;$('#flowNext').onclick=()=>target=Math.round(target/step)*step-step;
   let last=performance.now(),idle=0;
   const tick=t=>{const dt=t-last;last=t;if(!mobile()){if(!drag){idle+=dt;if(idle>3500&&!reduce){target-=step;idle=0}}else idle=0;rot+=(target-rot)*.08;ringEl.style.transform=`translateZ(calc(var(--R) * -1)) rotateY(${rot}deg)`;
    const front=((Math.round(-rot/step)%N)+N)%N;cards.forEach((c,i)=>c.classList.toggle('dim',i!==front))}requestAnimationFrame(tick)};requestAnimationFrame(tick)})();
  // reviews + fabric strip
  (()=>{const R=window.FK_REVIEWS||[];if(!R.length){const sec=$('#quote')&&$('#quote').closest('section');if(sec)sec.hidden=true}else{
   let i=0;const dots=$('#rvDots');dots.innerHTML=R.map((_,j)=>`<button aria-label="Review ${j+1}"></button>`).join('');
   const show=j=>{i=j;const q=$('#quote');q.classList.add('out');setTimeout(()=>{q.textContent='“'+R[i][0]+'”';$('#whoN').textContent=R[i][1];$('#whoP').textContent=R[i][2];$('#whoI').textContent=R[i][1][0];q.classList.remove('out')},300);[...dots.children].forEach((d,k)=>d.setAttribute('aria-current',k===i))};
   dots.addEventListener('click',e=>{const b=e.target.closest('button');if(b)show([...dots.children].indexOf(b))});show(0);if(R.length>1)setInterval(()=>show((i+1)%R.length),6000)}
   const ranges=['Plush','Crush','Lusso','Maurice','Naples','Teddy','Tipton','Marble','Wool'];const col={Plush:'#7d8790',Crush:'#b9bcc0',Lusso:'#a38f7d',Maurice:'#2f6b6a',Naples:'#e9dfcb',Teddy:'#f0e8da',Tipton:'#c9b593',Marble:'#cbbca5',Wool:'#6f777e'};
   $('#fabricStrip').innerHTML=[...ranges,...ranges,...ranges,...ranges].map(r=>`<span style="--c:${col[r]}">${r}</span>`).join('')})();
  if(!HAS3D){$('#heroCanvas').innerHTML=`<img src="${LOCAL.hero}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`;return}
  // hero room
  const heroStage=new Stage($('#heroCanvas'),{lockTarget:true,mfit:1.32,auto:true,sway:.42,yaw:-.5,yawMin:-1.15,yawMax:1.15,pitch:.2,fit:.82,ground:0,shift:.2,wheel:false});
  addHeroRoom(heroStage);
  const heroP=CATALOG.find(p=>p.g&&/sienna upholstered bed/i.test(p.n))||CATALOG.find(p=>p.g)||CATALOG.find(p=>p.t==='ottoman');
  const heroCols=['Plush Steel','Plush Marine','Plush Green','Teddy Cream','Lusso Mink','Plush Turmeric','Crush Black'];
  let heroCol=(SPEC[heroP.s]||{}).col||heroCols[0],heroModel=null,heroTinted=false;
  $('#heroLift').hidden=!!heroP.g;if($('.hint-s'))$('.hint-s').textContent=heroP.g?'Real 3D model · drag to look around':'Drag to look around';
  const setHero=async()=>{let m;if(heroP.g){heroModel=heroModel||await loadGLB(ROOT+heroP.g);m=heroModel;if(heroTinted)m.userData.tint(FABRICS[heroCol],FABRICS[(SPEC[heroP.s]||{}).col])}else m=modelFor(heroP,{size:'King',color:heroCol});
    if(heroStage.model!==m)heroStage.setModel(m);heroStage.placeDressing(m.userData.W);heroStage.target.set(0,.62,-.15);
    $('#heroName').textContent=heroP.n;$('#heroMeta').textContent=`${heroCol} · King · from ${money(heroP.p)}`;$$('#heroSw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===heroCol))};
  $('#heroSw').innerHTML=heroCols.map(c=>`<button data-c="${c}" style="--c:${FABRICS[c]}" title="${c}" aria-label="${c}"></button>`).join('');
  $('#heroSw').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){heroCol=b.dataset.c;heroTinted=true;setHero()}});
  $('#heroProd').href=purl(heroP);$('#heroProd').addEventListener('click',()=>store.set('fk-pre',{s:heroP.s,color:heroCol}));
  setHero();
  heroStage.onInteract=()=>{heroStage.o.auto=false;clearTimeout(heroStage.rt);heroStage.rt=setTimeout(()=>{heroStage.o.auto=true;heroStage.swayT=Math.asin(Math.max(-1,Math.min(1,(heroStage.yaw-heroStage.o.yaw)/heroStage.o.sway)))/.22},3500)};
  $('#heroLift').onclick=e=>{heroStage.manualLift=true;heroStage.openT=heroStage.openT>.5?0:1;e.currentTarget.setAttribute('aria-pressed',heroStage.openT>.5);e.currentTarget.textContent=heroStage.openT>.5?'Close the storage':'Lift the storage'};
  scrollHooks.push(()=>{if(!heroStage.manualLift){const hr=$('.hero').getBoundingClientRect();heroStage.openT=Math.min(1,Math.max(0,-hr.top/(hr.height*.45)))}});
  const whenNear=(el,fn)=>{const o=new IntersectionObserver(es=>{if(es[0].isIntersecting){o.disconnect();fn()}},{rootMargin:'400px'});o.observe(el)};
  whenNear($('#showpiece'),()=>{
  const showStage=new Stage($('#showCanvas'),{auto:false,interactive:false,yaw:-1.2,pitch:.22,fit:1.0,ground:.16});
  const showP=CATALOG.find(p=>p.g&&/imperial velvet/i.test(p.n));
  if(showP){loadGLB(ROOT+showP.g).then(m=>showStage.setModel(m));if($('#showLink'))$('#showLink').href=purl(showP)}
  else showStage.setModel(buildModel('wingback',{color:FABRICS['Plush Turmeric'],fabric:'Plush Turmeric',size:'King',spec:Object.assign(defaultSpec('wingback','diamond'),{fb:'high',fbp:'diamond',rail:'diamond',hh:1.55})}));
  scrollHooks.push(()=>{const r=$('#showpiece').getBoundingClientRect();const k=Math.min(1,Math.max(0,1-(r.top+r.height)/(innerHeight+r.height)));showStage.yaw=-1.6+k*2.6;showStage.pitch=.12+k*.25;$('#showpiece .word').style.transform=`translate(calc(-50% + ${(k-.5)*-120}px),-62%)`});
  onScroll()});
  whenNear($('#layers'),()=>{
  const layerStage=new Stage($('#layersCanvas'),{auto:false,interactive:false,yaw:-.9,pitch:.35,fit:.9,ground:.18});
  layerStage.setModel(buildModel('mattress',{size:'Double'}));
  scrollHooks.push(()=>{const lp=progressOf($('#layers'));layerStage.exT=Math.min(1,lp*1.6);layerStage.yaw=-.9+lp*1.4;layerStage.pitch=.35+lp*.25;const li=Math.min(4,Math.floor(lp*5.5));$$('#layerList li').forEach((el,i)=>el.classList.toggle('on',lp>0.02&&i===4-li||lp>.9))});
  onScroll()});
  startLoop();
};

/* ---------- SHOP / CATEGORY ---------- */
pages.shop=()=>{
  const params=new URLSearchParams(location.search);
  const state={group:document.body.dataset.group||'all',q:params.get('q')||'',sort:'featured',shown:24};
  if(state.q)$('#q').value=state.q;
  $('#chips').innerHTML=GROUPS.map(([k,l,t])=>`<a href="${curl(k)}" aria-current="${state.group===k?'page':'false'}">${l}<sup>${t?CATALOG.filter(p=>t.includes(p.t)).length:CATALOG.length}</sup></a>`).join('');
  $('#chips [aria-current="page"]')?.scrollIntoView({inline:'center',block:'nearest'});
  function filtered(){
    const g=GROUPS.find(x=>x[0]===state.group);let list=CATALOG.filter(p=>!g[2]||g[2].includes(p.t));
    if(state.q){const words=state.q.toLowerCase().split(/\s+/).filter(Boolean);list=list.filter(p=>words.every(w=>p.hay.includes(w)))}
    const s=state.sort;if(s==='low')list=[...list].sort((a,b)=>a.p-b.p);if(s==='high')list=[...list].sort((a,b)=>b.p-a.p);if(s==='save')list=[...list].sort((a,b)=>b.save-a.save);if(s==='az')list=[...list].sort((a,b)=>a.n.localeCompare(b.n));
    if(s==='featured'){const order=['ottoman','divan','wingback','upholstered','ambassador','sleigh','mattress','box','pet','headboard','pillow','protector'];list=[...list].sort((a,b)=>order.indexOf(a.t)-order.indexOf(b.t)||(b.im.length?1:0)-(a.im.length?1:0))}
    return list}
  function render(reset=true){const list=filtered();if(reset)state.shown=24;const show=list.slice(0,state.shown);
    $('#grid').innerHTML=show.length?show.map((p,i)=>card(p,reset?i%12:Math.max(0,i-(state.shown-24)))).join(''):'<p class="empty">No products match. Try “ottoman”, “velvet” or “mattress”.</p>';
    $('#count').textContent=`Showing ${show.length} of ${list.length} products`+(state.q?` for “${state.q}”`:'');$('#more').parentElement.hidden=list.length<=state.shown;mountCards($('#grid'))}
  $('#q').addEventListener('input',e=>{state.q=e.target.value.trim();render()});
  $('#sort').addEventListener('change',e=>{state.sort=e.target.value;render()});
  $('#more').addEventListener('click',()=>{state.shown+=24;render(false)});
  render();
};

/* ---------- PRODUCT ---------- */
pages.product=()=>{
  const p=bySlug(document.body.dataset.slug);if(!p)return;
  let sel=defaultSel(p),qty=1,curTab='photos',mStage=null,glbURL=null,glbKey='';
  const pre=store.get('fk-pre',null);if(pre&&pre.s===p.s){if(pre.color)sel.color=pre.color;store.set('fk-pre',null)}
  const rec=store.get('fk-recent',[]).filter(s=>s!==p.s);rec.unshift(p.s);store.set('fk-recent',rec.slice(0,12));
  // gallery
  let setPhoto=function(i){const src=p.im.length?pfull(p,i):(HAS3D?renderThumb(p):LOCAL.hero);const im=$('#mImg');im.style.opacity=0;setTimeout(()=>{im.src=src;im.onload=()=>im.style.opacity=1;if(im.complete)im.style.opacity=1},120);$$('#thumbs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))};
  $('#thumbs').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)setPhoto(+b.dataset.i)});
  $('#mMain').addEventListener('click',()=>$('#mMain').classList.toggle('zoom'));
  $('#mMain').addEventListener('pointermove',e=>{if(!$('#mMain').classList.contains('zoom'))return;const r=e.currentTarget.getBoundingClientRect();$('#mImg').style.transformOrigin=`${(e.clientX-r.left)/r.width*100}% ${(e.clientY-r.top)/r.height*100}%`});
  if(!p.im.length)setPhoto(0);
  // options
  const optSeg=(label,key,values)=>`<div class="opt"><div class="opt-label">${label} <span data-l="${key}">${esc(sel[key])}</span></div><div class="seg" data-k="${key}">${values.map(v=>`<button aria-pressed="${v===sel[key]}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></div>`;
  function renderOpts(){let h='';const sizes=sizesFor(p),cols=colorsFor(p);
    if(sizes.length)h+=optSeg('Size','size',sizes);
    if(cols.length)h+=`<div class="opt"><div class="opt-label">Fabric <span data-l="color">${esc(sel.color)}</span></div><div class="swatches" data-k="color">${cols.map(c=>`<button class="sw" style="--c:${FABRICS[c]}" title="${c}" aria-label="${c}" aria-pressed="${c===sel.color}" data-v="${c}"></button>`).join('')}</div><button class="txt-btn sm-link" id="swatchBtn" type="button">Order free swatches</button></div>`;
    if(p.a.Headboard)h+=`<div class="opt"><div class="opt-label">Headboard</div><select data-k="headboard">${p.a.Headboard.map(v=>`<option ${v===sel.headboard?'selected':''}>${esc(v)}</option>`).join('')}</select></div>`;
    if(p.a.Storage)h+=`<div class="opt"><div class="opt-label">Base &amp; storage</div><select data-k="storage">${p.a.Storage.map(v=>`<option ${v===sel.storage?'selected':''}>${esc(v)}</option>`).join('')}</select></div>`;
    ['Firmness','Springs','Depth'].forEach(k=>{if(p.a[k])h+=`<div class="opt"><div class="opt-label">${k} <span>${esc(p.a[k].join(', '))}</span></div></div>`});
    $('#mOpts').innerHTML=h;updatePrice();renderSpecs()}
  function updatePrice(){const v=priceFor(p,sel);const was=p.r?p.r+(v-p.p):0;$('#mPrice').innerHTML=`<b>${money(v)}</b>${was>v?`<s>${money(was)}</s><span class="save">Save ${money(was-v)}</span>`:''}`;$('#mKlarna').innerHTML=`or 3 interest-free payments of ${money(v/3)} with <b>Klarna.</b>`;$('#sbPrice').textContent=money(v)}
  $('#mOpts').addEventListener('click',e=>{if(e.target.id==='swatchBtn'){openSwatch(p,sel.color);return}const b=e.target.closest('[data-v]');if(!b)return;const k=b.parentElement.dataset.k;sel[k]=b.dataset.v;if(k==='color')tinted=true;b.parentElement.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b));const l=$(`[data-l="${k}"]`);if(l)l.textContent=sel[k];updatePrice();renderSpecs();refreshModel()});
  $('#mOpts').addEventListener('change',e=>{const k=e.target.dataset.k;if(k){sel[k]=e.target.value;updatePrice()}});
  $('#qMinus').onclick=()=>{qty=Math.max(1,qty-1);$('#qVal').textContent=qty};$('#qPlus').onclick=()=>{qty++;$('#qVal').textContent=qty};
  const doAdd=()=>{if(conf){if(conf.nudge())return;$('#bbcNotice').hidden=true;addToBag(p,{...sel,extra:conf.summary(),_price:conf.calc().total},qty)}else addToBag(p,{...sel},qty)};
  $('#mAdd').onclick=doAdd;$('#sbAdd').onclick=doAdd;
  // specs table
  function renderSpecs(){const sizes=sizesFor(p);const sp=specFor(p);const bed=!['mattress','protector','pillow','box'].includes(p.t);
    let rows=sizes.map(s=>{const[w,l]=dimsFor(s,p.t);return `<tr${s===sel.size?' class="on"':''}><td>${esc(s)}</td><td>${w} × ${l} cm</td>${bed?`<td>${w+16} × ${l+15} cm</td>`:''}</tr>`}).join('');
    const facts=[];if(bed&&p.t!=='headboard')facts.push(['Headboard height',`approx. ${Math.round((sp.hh||1.3)*100)} cm from the floor`]);
    if(sel.color)facts.push(['Fabric',sel.color]);facts.push(['Made','Handmade to order in the UK']);facts.push(['Warranty','3 years']);
    if(p.t==='ottoman')facts.push(['Storage','Gas-lift ottoman base']);if(p.a.Firmness)facts.push(['Firmness',p.a.Firmness.join(', ')]);if(p.a.Springs)facts.push(['Springs',p.a.Springs.join(', ')]);
    $('#pSpecs').innerHTML=(sizes.length?`<table class="spec-t"><thead><tr><th>Size</th><th>${bed?'Mattress size':'Dimensions'}</th>${bed?'<th>Overall (approx.)</th>':''}</tr></thead><tbody>${rows}</tbody></table>`:'')
      +`<dl class="facts">${facts.map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`}
  // media tabs: photos / 360 / AR
  $$('.m-tabs [data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  function showTab(t){
    if(!HAS3D&&t!=='photos'){toast('3D needs WebGL, which this browser has turned off');t='photos'}
    curTab=t;$$('.m-tabs [data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));
    $('#photoView').classList.toggle('on',t==='photos');$('#spinView').classList.toggle('on',t==='spin');$('#arView').classList.toggle('on',t==='ar');
    if(mStage)mStage.paused=t!=='spin';
    if(t==='spin'){$('#hint').classList.remove('gone');clearTimeout(showTab.h);showTab.h=setTimeout(()=>$('#hint').classList.add('gone'),3200)}
    if(t==='spin'&&GLB){loadMV().then(spinWithGLB);return}
    if(t==='spin'){if(!mStage){mStage=new Stage($('#mStage'),{wheel:true,speed:.5,pitch:.32,maxPitch:.75,mfit:1.3});mStage.onInteract=()=>{$('#hint').style.opacity=0;mStage.o.auto=false;$('#vAuto').setAttribute('aria-pressed','false')};mStage.onTick=()=>ring('#vRing','#vDeg',mStage);startLoop()}
      mStage.paused=false;refreshModel(true);requestAnimationFrame(()=>mStage.resize())}
    if(t==='ar')prepareAR();
  }
  const GLB=p.g?(/^https?:/.test(p.g)?p.g:ROOT+p.g):null;let spinMV=null,tinted=false;const fabricHex=()=>tinted&&sel.color?FABRICS[sel.color]:null;const REF=FABRICS[(SPEC[p.s]||{}).col]||null;
  if(!GLB){$('#illNote').hidden=false;$('#arIll').hidden=false}
  function spinWithGLB(){
    if(!spinMV){spinMV=document.createElement('model-viewer');['camera-controls','auto-rotate'].forEach(a=>spinMV.setAttribute(a,''));spinMV.setAttribute('shadow-intensity','1.05');spinMV.setAttribute('shadow-softness','0.9');spinMV.setAttribute('exposure','1.0');spinMV.setAttribute('camera-orbit','38deg 74deg auto');spinMV.setAttribute('min-camera-orbit','auto 45deg auto');spinMV.setAttribute('max-camera-orbit','auto 88deg auto');spinMV.setAttribute('field-of-view','28deg');spinMV.setAttribute('auto-rotate-delay','0');spinMV.setAttribute('interaction-prompt','none');spinMV.setAttribute('touch-action','pan-y');spinMV.setAttribute('rotation-per-second','24deg');spinMV.style.cssText='width:100%;height:100%;background:transparent';
      $('#mStage').append(spinMV);spinMV.src=GLB;spinMV.alt=p.n+' 3D model';spinMV.addEventListener('camera-change',e=>{if(e.detail.source==='user')$('#hint').style.opacity=0});
      const deg=()=>{if(curTab==='spin'&&spinMV.loaded){const th=spinMV.getCameraOrbit().theta+(spinMV.turntableRotation||0);const d=Math.round(((th*180/Math.PI)%360+360)%360);$('#vRing').style.strokeDashoffset=100.5*(1-d/360);$('#vDeg').textContent=d+'°'}requestAnimationFrame(deg)};requestAnimationFrame(deg)}
    if(tinted)tintMV(spinMV,fabricHex(),REF).catch(e=>console.warn('tint',e));
  }
  function refreshModel(force){if(!HAS3D)return;if(GLB){if(curTab==='spin'&&spinMV&&tinted)tintMV(spinMV,fabricHex(),REF).catch(e=>console.warn('tint',e));if(curTab==='ar')prepareAR();return}if(mStage&&(curTab==='spin'||force))mStage.setModel(modelFor(p,sel));if(curTab==='ar')prepareAR()}
  $('#vLift').hidden=!!GLB||!['ottoman','box'].includes(p.t);$('#vExplode').hidden=!!GLB;
  $('#vAuto').onclick=e=>{if(GLB){const on=!spinMV.hasAttribute('auto-rotate');spinMV.toggleAttribute('auto-rotate',on);e.currentTarget.setAttribute('aria-pressed',on);return}mStage.o.auto=!mStage.o.auto;e.currentTarget.setAttribute('aria-pressed',mStage.o.auto)};
  $('#vLift').onclick=e=>{mStage.openT=mStage.openT?0:1;e.currentTarget.setAttribute('aria-pressed',!!mStage.openT)};
  $('#vExplode').onclick=e=>{mStage.exT=mStage.exT?0:1;e.currentTarget.setAttribute('aria-pressed',!!mStage.exT)};
  $('#vReset').onclick=()=>{if(GLB){spinMV.cameraOrbit='38deg 74deg auto';spinMV.resetTurntableRotation&&spinMV.resetTurntableRotation(0);return}mStage.yaw=-.7;mStage.pitch=.38;mStage.zoom=1;mStage.openT=0;mStage.exT=0;$('#vLift').setAttribute('aria-pressed','false');$('#vExplode').setAttribute('aria-pressed','false')};
  async function prepareAR(){
    const view=$('#arView');const key=sel.size+'|'+sel.color;$('#arLoading').hidden=false;
    try{await loadMV();
      if(GLB){glbURL=GLB}else if(key!==glbKey){const m=modelFor(p,sel);m.userData.apply(0,0);const blob=await exportGLB(m);if(glbURL)URL.revokeObjectURL(glbURL);glbURL=URL.createObjectURL(blob);glbKey=key}
      let mv=view.querySelector('model-viewer');
      if(!mv){mv=makeMV(view);mv.addEventListener('load',()=>{$('#arLoading').hidden=true;$('#arNote').textContent=mv.canActivateAR?'Ready, tap “View in your room” to place it on your floor at true size.':'Shown at true size. Open this page on a phone to place it in your room, or try the camera preview.'})}
      mv.alt=p.n+' 3D model';if(mv.getAttribute('src')!==glbURL)mv.setAttribute('src',glbURL);else $('#arLoading').hidden=true;
      if(GLB&&tinted)tintMV(mv,fabricHex(),REF).catch(e=>console.warn('tint',e));
    }catch(err){$('#arLoading').textContent='3D viewer could not load, check your connection';console.warn(err)}}
  const camModel=async()=>{if(!GLB)return modelFor(p,sel);const m=await loadGLB(GLB);if(tinted)m.userData.tint(fabricHex(),REF);return m};
  $('#arLaunch').onclick=async()=>{const mv=$('#arView model-viewer');if(mv&&mv.canActivateAR)mv.activateAR();else{toast('Native AR isn’t available here, opening camera preview');openCam(await camModel(),p.n)}};
  $('#camLaunch').onclick=async()=>openCam(await camModel(),p.n);
  // related, pairings, recently viewed
  const grp=groupOf(p.t);const same=CATALOG.filter(x=>x!==p&&groupOf(x.t)===grp).sort((a,b)=>Math.abs(a.p-p.p)-Math.abs(b.p-p.p)).slice(0,4);
  $('#related').innerHTML=same.map((x,i)=>card(x,i)).join('');mountCards($('#related'));
  const isBed=['divan','ottoman','upholstered','ambassador','wingback','sleigh'].includes(p.t);
  const pair=(isBed?CATALOG.filter(x=>x.t==='mattress'&&x.im.length).slice(0,3).concat(CATALOG.filter(x=>x.t==='box'&&x.im.length).slice(0,1))
    :CATALOG.filter(x=>['ottoman','wingback','divan'].includes(x.t)&&x.im.length).sort((a,b)=>b.save-a.save).slice(0,4));
  $('#pairH').innerHTML=isBed?'Complete the <em>bed</em>':'Beds to <em>go with it</em>';
  $('#pair').innerHTML=pair.map((x,i)=>card(x,i)).join('');mountCards($('#pair'));
  const recent=rec.slice(1,5).map(bySlug).filter(Boolean);
  if(recent.length){$('#recentSec').hidden=false;$('#recent').innerHTML=recent.map((x,i)=>card(x,i)).join('');mountCards($('#recent'))}
  // sticky buy bar on phones
  new IntersectionObserver(e=>$('#stickyBuy').classList.toggle('on',!e[0].isIntersecting&&e[0].boundingClientRect.top<0)).observe($('#mAdd'));
  const PC=(()=>{try{return JSON.parse($('#pcfg').textContent)}catch(e){return{}}})();let conf=null;
  if(PC.bbc){
    sel={size:null,color:null,headboard:null,storage:null};
    conf=makeConfigurator($('#mOpts'),PC.bbc,{
      onChange(r){const was=p.r?r.total+(p.r-p.p):0;$('#mPrice').innerHTML=`<b>${money(r.total)}</b>${was>r.total?`<s>${money(was)}</s><span class="save">Save ${money(was-r.total)}</span>`:''}`;$('#mKlarna').innerHTML=`or 3 interest-free payments of ${money(r.total/3)} with <b>Klarna.</b>`;$('#sbPrice').textContent=money(r.total)},
      onPick(gid,v){if(gid==='frame_size'){sel.size=v.label;renderSpecs()}if(gid==='material_colour'){sel.color=v.label;pickFabric(v)}if(gid==='base_type')sel.storage=v.label;if(gid==='headboard_height')sel.headboard=v.label}});
    renderSpecs();
  }else renderOpts();
  /* fabric pick: recolour the first photo (live-store engine + mask) and tint the 3D model with the swatch colour */
  let recState=null,recURL=null;
  async function pickFabric(v){
    if(!v.sw)return;const src=ROOT+v.sw;tinted=true;
    swatchColour(src).then(hex=>{FABRICS[v.label]=hex;refreshModel()}).catch(()=>{});
    if(!PC.bbr||!window.BBRecolour)return;
    if(curTab!=='photos')return;
    const im=$('#mImg');$('#mMain').classList.add('working');
    try{
      if(!recState)recState=Promise.all([BBRecolour.loadImage(/^https?:/.test(PC.bbr.image)?PC.bbr.image:ROOT+PC.bbr.image),BBRecolour.loadImage(ROOT+PC.bbr.mask)]).then(r=>BBRecolour.prepare(r[0],r[1]));
      const my=(pickFabric.n=(pickFabric.n||0)+1);const[st,sw]=await Promise.all([recState,BBRecolour.loadImage(src)]);if(my!==pickFabric.n)return;
      const cv=BBRecolour.render(st,sw);recURL=cv.toDataURL('image/jpeg',.92);
      $$('#thumbs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===0));im.style.opacity=1;im.src=recURL;
      const t0=$('#thumbs [data-i="0"] img');if(t0)t0.src=recURL;
      let bd=$('#recBadge');if(!bd){bd=document.createElement('span');bd.id='recBadge';bd.className='rec-badge';$('#mMain').append(bd)}bd.innerHTML='<i></i>Preview: '+esc(v.label);bd.hidden=false;
    }catch(e){console.warn('recolour',e)}finally{$('#mMain').classList.remove('working')}
  }
  const _setPhoto=setPhoto;setPhoto=i=>{if(i===0&&recURL){$('#mImg').src=recURL;$$('#thumbs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===0));if($('#recBadge'))$('#recBadge').hidden=false;return}if($('#recBadge'))$('#recBadge').hidden=true;_setPhoto(i)};
  const h=location.hash.replace('#','');showTab(h==='360'?'spin':h==='ar'?'ar':'photos');
};

/* ---------- STUDIO ---------- */
pages.studio=()=>{
  const studio={type:'ottoman',color:'Plush Silver',size:'Double',style:'diamond'};
  const HB_STYLES=[['diamond','Buttoned'],['vch','Channelled'],['hch','Horizontal'],['artdeco','Art deco'],['chev','Chevron'],['grid','Grid'],['curve','Curved'],['plain','Plain'],['hex','Honeycomb']];
  const STUDIO_TYPES=[['ottoman','Ottoman'],['divan','Divan'],['wingback','Wingback'],['sleigh','Sleigh'],['ambassador','Ambassador'],['upholstered','Panel']];
  let sStage;const model=()=>buildModel(studio.type,{color:FABRICS[studio.color],fabric:studio.color,size:studio.size,style:studio.style});
  const typesFor=t=>t==='upholstered'?['upholstered']:[t];
  function update(rebuild=true){
    const lbl=STUDIO_TYPES.find(x=>x[0]===studio.type)[1];
    $('#stFrameL').textContent=lbl;$('#stHbL').textContent=HB_STYLES.find(x=>x[0]===studio.style)[1];$('#stColL').textContent=studio.color;$('#stSizeL').textContent=studio.size;
    const[w,l]=dimsFor(studio.size,studio.type);$('#stDim').textContent=`${w} × ${l} cm`;$('#stType').textContent=TYPE_LABEL[studio.type];$('#stName').textContent=`${studio.color} ${TYPE_LABEL[studio.type]}`;
    const items=CATALOG.filter(p=>typesFor(studio.type).includes(p.t));const min=Math.min(...items.map(p=>p.p));$('#stPrice').textContent='From '+money(min+STD_SIZES.indexOf(studio.size)*30);$('#stFrom').textContent=`${items.length} ${lbl.toLowerCase()} styles in the collection`;
    $('#stShop').href=curl(studio.type==='ambassador'?'upholstered':studio.type);
    $('#stLift').hidden=studio.type!=='ottoman';
    // closest real products for this headboard style
    const match=items.filter(p=>specFor(p).hb===studio.style&&p.im.length).concat(items.filter(p=>p.im.length)).filter((v,i,a)=>a.indexOf(v)===i).slice(0,4);
    $('#stMatch').innerHTML=match.map((x,i)=>card(x,i)).join('');mountCards($('#stMatch'));
    if(rebuild&&sStage)sStage.setModel(model());
  }
  $('#stFrame').innerHTML=STUDIO_TYPES.map(([k,l])=>`<button data-v="${k}" aria-pressed="${k===studio.type}">${l}</button>`).join('');
  $('#stCol').innerHTML=Object.keys(FABRICS).map(c=>`<button class="sw" style="--c:${FABRICS[c]}" title="${c}" aria-label="${c}" aria-pressed="${c===studio.color}" data-v="${c}"></button>`).join('');
  $('#stHb').innerHTML=HB_STYLES.map(([k,l])=>`<button data-v="${k}" aria-pressed="${k===studio.style}">${l}</button>`).join('');
  $('#stSize').innerHTML=STD_SIZES.map(s=>`<button data-v="${s}" aria-pressed="${s===studio.size}">${s}</button>`).join('');
  ['#stFrame','#stCol','#stSize','#stHb'].forEach((id,i)=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;studio[['type','color','size','style'][i]]=b.dataset.v;b.parentElement.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(i===0&&studio.type!=='ottoman'&&sStage){sStage.openT=0;$('#stLift').setAttribute('aria-pressed','false')}update()}));
  if(HAS3D){sStage=new Stage($('#studioCanvas'),{mfit:1.12,speed:.3,wheel:false,ground:.45,fit:.95});sStage.onTick=()=>ring('#stRing','#stDeg',sStage);sStage.onInteract=()=>{sStage.o.auto=false;$('#stAuto').setAttribute('aria-pressed','false')};startLoop()}
  else $('#studioCanvas').innerHTML='<p style="padding:80px 30px;color:#cdbfae">The 3D studio needs WebGL, which is turned off in this browser.</p>';
  $('#stAuto').onclick=e=>{sStage.o.auto=!sStage.o.auto;e.currentTarget.setAttribute('aria-pressed',sStage.o.auto)};
  $('#stLift').onclick=e=>{sStage.openT=sStage.openT?0:1;e.currentTarget.setAttribute('aria-pressed',!!sStage.openT)};
  $('#stExplode').onclick=e=>{sStage.exT=sStage.exT?0:1;e.currentTarget.setAttribute('aria-pressed',!!sStage.exT)};
  $('#stAR').onclick=()=>arForModel(model(),`${studio.color} ${TYPE_LABEL[studio.type]}`);
  update();
};

/* ---------- LOOKBOOK ---------- */
pages.lookbook=()=>{
  const looks=[[LOCAL.layered,'Layered Neutrals','Soft upholstery','upholstered'],[LOCAL.storage,'Calm with Storage','Ottoman beds','ottoman'],[LOCAL.airy,'Light and Airy','Divan beds','divan'],[LOCAL.oak,'Warm Oak','Panel beds','upholstered'],[LOCAL.country,'Country Calm','Wingback beds','wingback']];
  const extra=CATALOG.filter(p=>p.im.length&&['wingback','sleigh','ambassador'].includes(p.t)).slice(0,3).map(p=>[pimg(p,0,'m'),p.n,TYPE_LABEL[p.t],p.t==='ambassador'?'upholstered':p.t,purl(p)]);
  $('#htrack').innerHTML=[...looks,...extra].map(([s,t,c,g,u])=>`<figure class="look"><img src="${s}" alt="${esc(t)}" loading="lazy"><figcaption><span><b>${esc(t)}</b><small>${c}</small></span><a class="shop-look" href="${u||curl(g)}">Shop</a></figcaption></figure>`).join('');
  scrollHooks.push(()=>{const hp=progressOf($('#lookbook'));const tr=$('#htrack');tr.style.transform=`translateX(${-hp*Math.max(0,tr.scrollWidth-innerWidth)}px)`;$('#hprog').style.transform=`scaleX(${hp})`});
  const moods=[['Velvet & brass','Deep plush velvets with gold details','wingback',/emperor|alias|sienna|royal/i],['Quiet neutrals','Cream bouclé and soft oatmeal','upholstered',/ciao|century|krissy|daisy|maya/i],['Bold colour','Navy, pink and turmeric statement beds','upholstered',/glasgow|leicester upholstered bed|cloud|texas|san diego/i]];
  $('#moods').innerHTML=moods.map(([t,d,g,re])=>{const items=CATALOG.filter(p=>re.test(p.n)&&p.im.length).slice(0,4);return `<section class="mood" data-reveal><div class="mood-h"><h2>${t}</h2><p>${d}</p><a class="link-arrow" href="${curl(g)}">Shop ${TYPE_LABEL[g].toLowerCase()}s <span>→</span></a></div><div class="grid">${items.map((x,i)=>card(x,i)).join('')}</div></section>`}).join('');
  mountCards($('#moods'));observe($('#moods'));
};

/* ---------- SHOWROOM ---------- */
pages.showroom=()=>{if(HAS3D)initShowroom()};

/* ---------- loader + boot ---------- */
function ready(){if(ready.done)return;ready.done=1;document.documentElement.classList.add('ready');const l=$('#loader');if(l){l.classList.add('done');setTimeout(()=>l.remove(),1200)}$$('.hero [data-reveal],.hero [data-split],.page-head [data-reveal],.page-head [data-split]').forEach(e=>e.classList.add('in-view'))}
if(pages[PAGE])pages[PAGE]();
onScroll();
if(document.readyState==='complete')setTimeout(ready,300);else addEventListener('load',()=>setTimeout(ready,200));setTimeout(ready,1800);
