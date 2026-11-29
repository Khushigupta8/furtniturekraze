import re, json
s = open('template.html', encoding='utf-8').read()
B = open('builder.js', encoding='utf-8').read()
def rep(a, b, count=1):
    global s
    assert s.count(a) >= 1, ('MISSING', a[:80])
    s = s.replace(a, b, count)
def rblock(start, end, new, keep_end=True):
    global s
    i = s.index(start); j = s.index(end, i)
    s = s[:i] + new + (s[j:] if keep_end else s[j+len(end):])

# ---- 3D builder: drop old headboard(), swap buildModel/modelFor for the photo-matched builder
rblock('function headboard(style,W,H,col,o={}){', 'function scrollBoard(', '')
rblock('/* build a model. Units are metres, so AR shows true size. */', '/* ---------- Stage: renderer + orbit ---------- */', B)
s = s.replace('{{SPEC}}', open('spec.json', encoding='utf-8').read())

# ---- environment lighting (reflections + velvet sheen)
ENV = r"""function makeEnv(r){const pm=new THREE.PMREMGenerator(r);const sc=new THREE.Scene();
 const room=new THREE.Mesh(new THREE.BoxGeometry(12,8,12),new THREE.MeshBasicMaterial({color:0x8a7f76,side:THREE.BackSide}));room.position.y=3;sc.add(room);
 const L=(w,h,x,y,z,ry,rx,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.95,.88).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);sc.add(m)};
 L(6,3,0,6.9,0,0,Math.PI/2,3.2);L(3,4,-5.9,3,0,Math.PI/2,0,2.4);L(3,4,5.9,3,2,-Math.PI/2,0,1.5);L(5,3,0,3,5.9,Math.PI,0,1.6);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshBasicMaterial({color:0x6b5d50}));fl.rotation.x=-Math.PI/2;fl.position.y=-1;sc.add(fl);
 const t=pm.fromScene(sc,.04).texture;pm.dispose();return t}
"""
rep('/* ---------- Stage: renderer + orbit ---------- */', ENV + '/* ---------- Stage: renderer + orbit ---------- */')
rep("this.cam=new THREE.PerspectiveCamera(30,1,.05,60);\n    s.add(new THREE.HemisphereLight(0xfff4e6,0x6b5a4a,.75));\n    const key=new THREE.DirectionalLight(0xfff1df,1.25);",
    "this.cam=new THREE.PerspectiveCamera(30,1,.05,60);s.environment=makeEnv(r);\n    s.add(new THREE.HemisphereLight(0xfff4e6,0x6b5a4a,.4));\n    const key=new THREE.DirectionalLight(0xfff1df,1.05);")
# view offset (lets the hero bed sit to the right of the headline) + yaw limits
rep("resize(){const w=this.el.clientWidth||1,h=this.el.clientHeight||1;this.renderer.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.frame()}",
    "resize(){const w=this.el.clientWidth||1,h=this.el.clientHeight||1;this.renderer.setSize(w,h,false);this.cam.aspect=w/h;const sh=this.o.shift&&w>900?this.o.shift:0;if(sh)this.cam.setViewOffset(w,h,-w*sh,0,w,h);else this.cam.clearViewOffset();this.cam.updateProjectionMatrix();this.frame()}")
rep("if(!this.dragging){if(this.o.auto)this.yaw+=dt*this.o.speed*(this.o.dir||1);",
    "if(this.o.sway&&!this.dragging&&this.o.auto){this.swayT=(this.swayT||0)+dt;this.yaw+=((this.o.yaw+Math.sin(this.swayT*.22)*this.o.sway)-this.yaw)*Math.min(1,dt*1.5)}\n    else if(!this.dragging){if(this.o.auto)this.yaw+=dt*this.o.speed*(this.o.dir||1);")
rep("const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;this.yaw-=dx*.009;",
    "const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;this.yaw-=dx*.009;if(this.o.yawMin!=null)this.yaw=Math.min(this.o.yawMax,Math.max(this.o.yawMin,this.yaw));")

# ---- hero room set dressing
ROOM = r"""
/* hero bedroom set (walls, floor, rug, side tables) — stays out of AR exports */
function artTexture(){const c=document.createElement('canvas');c.width=512;c.height=384;const x=c.getContext('2d');x.fillStyle='#efe7dc';x.fillRect(0,0,512,384);
 const blobs=[['#c9a882',150,220,150],['#8f9a86',330,170,120],['#d9c7ae',260,290,170],['#a7795a',380,280,70],['#e8dccb',120,110,90]];
 for(const[c,X,Y,R]of blobs){x.fillStyle=c;x.globalAlpha=.85;x.beginPath();x.ellipse(X,Y,R,R*.72,Math.random(),0,7);x.fill()}
 x.globalAlpha=1;x.strokeStyle='#3a2b20';x.lineWidth=2;x.beginPath();x.moveTo(60,300);x.bezierCurveTo(180,120,300,330,460,90);x.stroke();
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
function addHeroRoom(stage){
  const sc=stage.scene,g=new THREE.Group();const wallM=new THREE.MeshStandardMaterial({color:lin('#e6ddd0'),roughness:.95});
  const Z=-1.3;g.add(M(new THREE.BoxGeometry(10,3.6,.1),wallM,0,1.8,Z-.05));
  const mould=solid('#ece4d8',.85);
  for(let i=-3;i<=3;i++){const cx=i*1.35,w=1.1,y0=.35,y1=2.75;[[cx,y1,w+.04,.04],[cx,y0,w+.04,.04],[cx-w/2,(y0+y1)/2,.04,y1-y0],[cx+w/2,(y0+y1)/2,.04,y1-y0]].forEach(([x,y,a,b])=>g.add(M(boxG(a,b,.03),mould,x,y,Z+.015)))}
  g.add(M(boxG(10,.14,.03),solid('#f1eadf',.7),0,.07,Z+.02));
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(10,7),new THREE.MeshStandardMaterial({map:plankTexture(),roughness:.62,envMapIntensity:.5}));fl.rotation.x=-Math.PI/2;fl.position.z=Z+3.5;fl.receiveShadow=true;g.add(fl);
  const rug=M(new THREE.BoxGeometry(3.4,.012,2.8),fabric('#d4c6b2',.99),0,.006,.35);rug.castShadow=false;g.add(rug);
  const rb=M(new THREE.BoxGeometry(3.25,.014,2.65),fabric('#c3b29b',.99),0,.008,.35);rb.castShadow=false;g.add(rb);
  const art=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.95),new THREE.MeshStandardMaterial({map:artTexture(),roughness:.9}));art.position.set(0,2.35,Z+.04);g.add(art);
  g.add(M(boxG(1.38,1.03,.03),solid('#2e241d',.5),0,2.35,Z+.02));
  const wood=solid('#6e5038',.5),brass=GOLD();
  stage.dressing=[];
  for(const sx of[-1,1]){const n=new THREE.Group();n.add(M(rbox(.5,.52,.4,.02),wood,0,.3,0));n.add(M(boxG(.46,.004,.005),solid('#3d2c1f',.6),0,.31,.201));
    n.add(M(cyl(.012,.04,10),brass,0,.43,.21).rotateX(Math.PI/2));for(const lx of[-1,1])for(const lz of[-1,1])n.add(M(cyl(.012,.06,8),brass,lx*.21,.03,lz*.16));
    n.add(M(new THREE.CylinderGeometry(.05,.08,.34,20),solid('#d8cfc2',.3),0,.73,0));
    const sh=M(new THREE.CylinderGeometry(.13,.18,.22,28,1,true),new THREE.MeshStandardMaterial({color:lin('#fbf3e6'),emissive:lin('#f6d9a8'),emissiveIntensity:.8,side:THREE.DoubleSide}),0,1.0,0);sh.castShadow=false;n.add(sh);
    const pl=new THREE.PointLight(0xffd29a,.35,2.2);pl.position.set(0,.98,0);n.add(pl);
    n.position.set(0,0,Z+.32);n.userData.sx=sx;g.add(n);stage.dressing.push(n)}
  sc.add(g);stage.ground.material.opacity=0;
  stage.placeDressing=W=>stage.dressing.forEach(n=>n.position.x=n.userData.sx*(W/2+.5));
}
"""
rep('/* ---------- boot 3D ---------- */', ROOM + '/* ---------- boot 3D ---------- */')

# ---- new hero markup
HERO = r"""  <!-- HERO -->
  <section class="hero" aria-labelledby="heroH">
    <div id="heroCanvas" aria-label="3D bedroom with an ottoman bed. Drag to look around."></div>
    <div class="hero-copy">
      <p class="hero-kick" data-reveal>Handmade in the UK — made to order</p>
      <h1 id="heroH" class="split" data-split>Beds made by hand, <em>in your fabric.</em></h1>
      <p class="lede" data-reveal style="--d:.45s">Choose the frame, the size and one of 52 fabrics. Turn it round in 3D, open the storage, then see it on your own bedroom floor before you order.</p>
      <div class="ctas" data-reveal style="--d:.6s">
        <a href="#shop" class="btn gold">Shop the beds</a>
        <a href="#studio" class="link-arrow">Build your own <span>→</span></a>
      </div>
    </div>
    <div class="hero-foot" data-reveal style="--d:.8s">
      <button class="hero-prod" id="heroProd"><span class="hp-k">On the set</span><b id="heroName">Cidra Ottoman Bed</b><span id="heroMeta"></span></button>
      <div class="hero-sw" id="heroSw" role="group" aria-label="Try a fabric"></div>
      <div class="hero-act"><button class="txt-btn" id="heroLift" aria-pressed="false">Lift the storage</button><span class="hint-s">Drag to look around</span></div>
    </div>
  </section>

"""
rblock('  <!-- HERO -->', '  <!-- 3D RIBBON -->', HERO)

# ---- new hero CSS (replaces the old arch + chips)
HCSS = r"""/* ---------- hero ---------- */
.hero{position:relative;height:min(94svh,900px);min-height:620px;overflow:hidden;background:#e6ddd0;isolation:isolate}
#heroCanvas{position:absolute;inset:0;z-index:0}
#heroCanvas canvas{width:100%!important;height:100%!important;display:block;cursor:grab}
#heroCanvas canvas:active{cursor:grabbing}
.hero::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(90deg,#efe8dff2 0%,#efe8dfcc 26%,#efe8df00 52%),linear-gradient(0deg,#efe8dfd9 0%,#efe8df00 22%)}
.hero-copy{position:absolute;z-index:2;left:var(--gutter);top:47%;transform:translateY(-50%);width:min(600px,46vw)}
.hero-kick{font-size:.95rem;color:var(--ink-2);margin-bottom:22px;display:flex;gap:12px;align-items:center}
.hero-kick::before{content:"";width:34px;height:1px;background:var(--ink)}
.hero h1{font-size:clamp(3.4rem,7.4vw,7.6rem);line-height:.88;letter-spacing:-.035em;margin:0 0 26px}
.hero h1 em{color:var(--gold)}
.hero p.lede{font-size:1.06rem;line-height:1.55;color:var(--ink-2);max-width:29rem;margin-bottom:34px}
.hero .ctas{display:flex;flex-wrap:wrap;gap:26px;align-items:center}
.link-arrow{text-decoration:none;font-weight:500;display:inline-flex;gap:8px;align-items:center;border-bottom:1px solid var(--ink);padding-bottom:4px}
.link-arrow span{transition:transform .4s var(--ease)}
.link-arrow:hover span{transform:translateX(5px)}
.hero-foot{position:absolute;z-index:2;left:var(--gutter);right:var(--gutter);bottom:22px;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:20px;padding-top:16px;border-top:1px solid #2f2c2d26}
.hero-prod{border:0;background:none;padding:0;text-align:left;display:grid;gap:2px;justify-self:start}
.hero-prod .hp-k{font-size:.78rem;color:var(--muted)}
.hero-prod b{font:400 1.45rem/1.1 var(--serif)}
.hero-prod #heroMeta{font-size:.85rem;color:var(--ink-2)}
.hero-prod:hover b{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
.hero-sw{display:flex;gap:8px;align-items:center}
.hero-sw button{width:26px;height:26px;border-radius:50%;border:0;padding:0;background:var(--c);box-shadow:inset 0 0 0 1px #0002;transition:transform .3s var(--ease)}
.hero-sw button:hover{transform:translateY(-3px)}
.hero-sw button[aria-pressed="true"]{box-shadow:0 0 0 2px #efe8df,0 0 0 3px var(--ink)}
.hero-act{justify-self:end;display:flex;gap:18px;align-items:center}
.txt-btn{border:0;background:none;padding:0 0 3px;border-bottom:1px solid currentColor;font-weight:500}
.hint-s{font-size:.82rem;color:var(--muted)}
.pill{padding:9px 15px;border-radius:999px;border:1px solid var(--rule);background:#fffc;font:500 .84rem var(--sans);transition:all .3s}
.pill:hover,.pill[aria-pressed="true"]{background:var(--night);border-color:var(--night);color:#f6ead8}
@media (max-width:900px){
  .hero{height:auto;min-height:0;display:flex;flex-direction:column}
  #heroCanvas{position:relative;height:58vh;order:-1}
  .hero::before{background:linear-gradient(0deg,#efe8df 0%,#efe8df00 30%);height:58vh;bottom:auto}
  .hero-copy{position:relative;left:auto;top:auto;transform:none;width:auto;padding:6px var(--gutter) 10px;margin-top:-40px}
  .hero-foot{position:relative;left:auto;right:auto;bottom:auto;margin:14px var(--gutter) 26px;grid-template-columns:1fr;justify-items:start}
  .hero-act{justify-self:start}
}

"""
rblock('/* ---------- hero ---------- */', '/* ---------- 3D ribbon ---------- */', HCSS)
for a in ["  .hero{grid-template-columns:1fr;min-height:auto;padding-top:10px}\n","  .hero-stage{max-height:none;order:-1;margin-top:-10px}\n",
          "  .hero h1{font-size:clamp(2.9rem,14vw,4rem)}\n","  .hero .stats{gap:18px}\n","  .chip{font-size:.72rem;padding:7px 12px 7px 7px}\n","  .chip i{width:24px;height:24px}\n","  .chip.c2{right:0}\n"]:
    rep(a, '')

# ---- hero boot
OLD_BOOT_START = "  heroStage=new Stage($('#heroCanvas'),"
OLD_BOOT_END = "  sStage=new Stage($('#studioCanvas'),"
NEW_BOOT = r"""  heroStage=new Stage($('#heroCanvas'),{auto:true,sway:.42,yaw:-.5,yawMin:-1.15,yawMax:1.15,pitch:.2,fit:.82,ground:0,shift:.2,wheel:false});
  addHeroRoom(heroStage);
  const heroP=CATALOG.find(p=>/cidra/i.test(p.n))||CATALOG.find(p=>p.t==='ottoman');
  const heroCols=['Plush Silver','Plush Marine','Plush Green','Teddy Cream','Lusso Mink','Plush Turmeric','Crush Black'];
  let heroCol=(SPEC[heroP.s]||{}).col||'Plush Silver';
  const setHero=()=>{const m=modelFor(heroP,{size:'King',color:heroCol});heroStage.setModel(m);heroStage.placeDressing(m.userData.W);heroStage.target.set(0,.62,-.15);heroStage.dist*=1;
    $('#heroName').textContent=heroP.n;$('#heroMeta').textContent=`${heroCol} · King · from ${money(heroP.p)}`;$$('#heroSw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===heroCol))};
  $('#heroSw').innerHTML=heroCols.map(c=>`<button data-c="${c}" style="--c:${FABRICS[c]}" title="${c}" aria-label="${c}"></button>`).join('');
  $('#heroSw').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){heroCol=b.dataset.c;setHero()}});
  $('#heroProd').onclick=()=>{openProduct(heroP,'spin');sel.color=heroCol;renderOpts();refreshModel(true)};
  setHero();
  heroStage.onInteract=()=>{heroStage.o.auto=false;clearTimeout(heroStage.rt);heroStage.rt=setTimeout(()=>{heroStage.o.auto=true;heroStage.swayT=Math.asin(Math.max(-1,Math.min(1,(heroStage.yaw-heroStage.o.yaw)/heroStage.o.sway)))/.22},3500)};
  $('#heroLift').onclick=e=>{heroStage.manualLift=true;heroStage.openT=heroStage.openT>.5?0:1;e.currentTarget.setAttribute('aria-pressed',heroStage.openT>.5);e.currentTarget.textContent=heroStage.openT>.5?'Close the storage':'Lift the storage'};
"""
rblock(OLD_BOOT_START, OLD_BOOT_END, NEW_BOOT)
rep("$('#heroCanvas').innerHTML=`<img src=\"${LOCAL.hero}\" alt=\"Ottoman bed with storage open\" style=\"position:absolute;inset:8%;width:84%;height:84%;object-fit:cover;border-radius:24px\">`;",
    "$('#heroCanvas').innerHTML=`<img src=\"${LOCAL.hero}\" alt=\"Ottoman bed with storage open\" style=\"position:absolute;inset:0;width:100%;height:100%;object-fit:cover\">`;")
# scroll-lift: gentler, only first half of hero
rep("heroStage.openT=Math.min(1,Math.max(0,-hr.top/(hr.height*.5)))", "heroStage.openT=Math.min(1,Math.max(0,-hr.top/(hr.height*.45)))")
# reduce hero frame target override: frame() resets target, keep ours
rep("const rad=this.fr.rad;this.target.set(0,this.fr.cy*.85,this.fr.cz*.2);", "const rad=this.fr.rad;if(!this.o.lockTarget)this.target.set(0,this.fr.cy*.85,this.fr.cz*.2);")
rep("{auto:true,sway:.42,", "{lockTarget:true,auto:true,sway:.42,")

# ---- studio headboard picker
rep('<div><label>Fabric <span id="stColL"></span></label>', '<div><label>Headboard <span id="stHbL"></span></label><div class="seg" id="stHb"></div></div>\n          <div><label>Fabric <span id="stColL"></span></label>')
rep("const studio={type:'ottoman',color:'Plush Silver',size:'Double',style:'chesterfield'};",
    "const studio={type:'ottoman',color:'Plush Silver',size:'Double',style:'diamond'};\nconst HB_STYLES=[['diamond','Buttoned'],['vch','Channelled'],['hch','Horizontal'],['artdeco','Art deco'],['chev','Chevron'],['grid','Grid'],['curve','Curved'],['plain','Plain'],['hex','Honeycomb']];")
rep("  $('#stSize').innerHTML=STD_SIZES", "  $('#stHb').innerHTML=HB_STYLES.map(([k,l])=>`<button data-v=\"${k}\" aria-pressed=\"${k===studio.style}\">${l}</button>`).join('');\n  $('#stSize').innerHTML=STD_SIZES")
rep("$('#stFrameL').textContent=lbl;", "$('#stFrameL').textContent=lbl;$('#stHbL').textContent=HB_STYLES.find(x=>x[0]===studio.style)[1];")
rep("sStage.setModel(buildModel(studio.type,{color:FABRICS[studio.color],size:studio.size,style:studio.style}));",
    "sStage.setModel(buildModel(studio.type,{color:FABRICS[studio.color],fabric:studio.color,size:studio.size,style:studio.style}));")
rep("['#stFrame','#stCol','#stSize'].forEach((id,i)=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;studio[['type','color','size'][i]]=b.dataset.v;",
    "['#stFrame','#stCol','#stSize','#stHb'].forEach((id,i)=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;studio[['type','color','size','style'][i]]=b.dataset.v;")
rep("const m=p?modelFor(p,s):buildModel(studio.type,{color:FABRICS[studio.color],size:studio.size,style:'panel'});",
    "const m=p?modelFor(p,s):buildModel(studio.type,{color:FABRICS[studio.color],fabric:studio.color,size:studio.size,style:studio.style});")
# showroom/showpiece/hero builders: pass fabric names so velvet/boucle kinds apply
s = re.sub(r"buildModel\(t,\{color:FABRICS\[c\],size:'King',style:st\}\)", "buildModel(t,{color:FABRICS[c],fabric:c,size:'King',style:st})", s)
rep("buildModel('wingback',{color:FABRICS['Lusso Mink'],size:'King',style:'wing'})", "buildModel('wingback',{color:FABRICS['Plush Turmeric'],fabric:'Plush Turmeric',size:'King',spec:Object.assign(defaultSpec('wingback','diamond'),{fb:'high',fbp:'diamond',rail:'diamond',hh:1.55})})")
rep("<h3 id=\"showH\" style=\"margin-top:10px\">The <em>Wingback</em>, in any fabric</h3>", "<h3 id=\"showH\" style=\"margin-top:10px\">The <em>Emperor</em> wingback, in turmeric velvet</h3>")
rep("const picks=[['ottoman','Plush Steel','chesterfield'],['wingback','Teddy Cream','wing'],['sleigh','Plush Marine','sleigh'],['ambassador','Maurice Charcoal','ambassador']];",
    "const picks=[['ottoman','Plush Steel','diamond'],['wingback','Teddy Cream','diamond'],['sleigh','Plush Marine','diamond'],['ambassador','Maurice Charcoal','diamond']];")
# showroom renderer gets env too
rep("const sc=new THREE.Scene();sc.background=lin('#e8dccd');", "const sc=new THREE.Scene();sc.environment=makeEnv(r);sc.background=lin('#e8dccd');")

# ---- de-template the page: type, labels, buttons, grain
rep('<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@300;400;500;600&display=swap" rel="stylesheet">',
    '<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@400;500;600&display=swap" rel="stylesheet">')
rep('--serif:"Cormorant Garamond",Georgia,serif; --sans:"Jost",system-ui,-apple-system,"Segoe UI",sans-serif;',
    '--serif:"Instrument Serif",Georgia,serif; --sans:"Inter Tight",system-ui,-apple-system,"Segoe UI",sans-serif;')
rep('.eyebrow{font:500 .72rem/1 var(--sans);letter-spacing:.28em;text-transform:uppercase;color:var(--gold)}',
    '.eyebrow{font:500 .92rem/1.2 var(--sans);letter-spacing:-.005em;color:var(--ink-2);display:inline-flex;gap:10px;align-items:center}\n.eyebrow::before{content:"";width:22px;height:1px;background:currentColor;opacity:.6}\nbody::after{content:"";position:fixed;inset:0;z-index:300;pointer-events:none;opacity:.05;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")}')
rep('.kick{display:inline-flex;align-items:center;gap:10px;font:500 .66rem/1 var(--sans);letter-spacing:.26em;text-transform:uppercase;color:var(--ink-2)}',
    '.kick{display:inline-flex;align-items:center;gap:10px;font:500 .92rem/1 var(--sans);color:var(--ink-2)}')
rep('font:500 .82rem/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;overflow:hidden;isolation:isolate;',
    'font:500 .95rem/1 var(--sans);letter-spacing:-.005em;overflow:hidden;isolation:isolate;')
rep('.btn.sm{padding:11px 18px;font-size:.72rem}', '.btn.sm{padding:11px 18px;font-size:.86rem}')

rep('.marquee span::before{content:"✦";color:var(--gold-3);font-size:.7rem}', '.marquee span::before{content:"/";color:#ffffff40}')
rep('.announce{background:var(--night);color:#efe2cf;font:400 .78rem/1 var(--sans);letter-spacing:.08em;', '.announce{background:var(--night);color:#efe2cf;font:400 .82rem/1 var(--sans);letter-spacing:0;')
rep('.col small{display:block;font-size:.72rem;letter-spacing:.2em;text-transform:uppercase;opacity:.8;margin-top:6px}', '.col small{display:block;font-size:.88rem;opacity:.85;margin-top:6px}')
rep('.card .cat{font:500 .66rem var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}', '.card .cat{font:400 .8rem var(--sans);color:var(--muted)}')
rep('.card h3{font:500 1.28rem/1.15 var(--serif);letter-spacing:0}', '.card h3{font:400 1.42rem/1.1 var(--serif);letter-spacing:-.01em}')
rep('.tag{position:absolute;top:12px;left:12px;z-index:2;padding:6px 10px;border-radius:999px;font:600 .66rem/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;background:var(--sale);color:#fff}',
    '.tag{position:absolute;top:12px;left:12px;z-index:2;padding:6px 9px;border-radius:6px;font:600 .74rem/1 var(--sans);background:#fff;color:var(--sale)}')
rep('.qa span{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:10px 6px;border-radius:999px;background:#fffffff0;font:600 .68rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;',
    '.qa span{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:10px 6px;border-radius:999px;background:#fffffff0;font:600 .78rem/1 var(--sans);')
rep('.m-tabs button{border:0;background:transparent;padding:9px 16px;border-radius:999px;font:500 .74rem var(--sans);letter-spacing:.1em;text-transform:uppercase;',
    '.m-tabs button{border:0;background:transparent;padding:9px 16px;border-radius:999px;font:500 .86rem var(--sans);')
rep('.panel label,.opt-label{display:flex;justify-content:space-between;font:500 .72rem var(--sans);letter-spacing:.18em;text-transform:uppercase;color:#b9aa98;margin-bottom:10px}',
    '.panel label,.opt-label{display:flex;justify-content:space-between;font:500 .84rem var(--sans);color:#b9aa98;margin-bottom:10px}')
rep('.dim-tag{position:absolute;left:24px;top:22px;z-index:2;font:500 .75rem var(--sans);letter-spacing:.16em;text-transform:uppercase;color:#cdbfae}',
    '.dim-tag{position:absolute;left:24px;top:22px;z-index:2;font:400 .9rem var(--sans);color:#cdbfae}')
rep('.look figcaption small{display:block;font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;opacity:.7;margin-top:6px}', '.look figcaption small{display:block;font-size:.86rem;opacity:.75;margin-top:6px}')
rep('.look .shop-look{border:1px solid #fff8;background:#fff2;backdrop-filter:blur(6px);color:#fff;border-radius:999px;padding:9px 14px;font:500 .7rem var(--sans);letter-spacing:.12em;text-transform:uppercase;white-space:nowrap}',
    '.look .shop-look{border:1px solid #fff8;background:#fff2;backdrop-filter:blur(6px);color:#fff;border-radius:999px;padding:9px 14px;font:500 .84rem var(--sans);white-space:nowrap}')
rep('<span class="play">360°</span>', '')
rep('<span class="room-badge">360° live</span>', '<span class="room-badge">Showroom · drag to look around</span>')
rep('.room-badge::before{content:"";width:7px;height:7px;border-radius:50%;background:#e05a47;animation:blink 1.4s infinite}', '')
rep('.room-badge{position:absolute;left:18px;top:18px;z-index:4;padding:9px 14px;border-radius:999px;background:#1d1814cc;color:#f6ead8;font:500 .7rem var(--sans);letter-spacing:.18em;text-transform:uppercase;',
    '.room-badge{position:absolute;left:18px;top:18px;z-index:4;padding:9px 14px;border-radius:999px;background:#1d1814cc;color:#f6ead8;font:500 .84rem var(--sans);')
rep('#loader span{font:500 .7rem var(--sans);letter-spacing:.35em;text-transform:uppercase;opacity:.7}', '#loader span{font:400 1.3rem var(--serif);opacity:.8}')
# feature/section copy: less generic
rep('<h2 id="featH" class="split" data-split>Comfort, <em>handmade</em></h2>', '<h2 id="featH" class="split" data-split>Built slowly. <em>Slept on</em> for years.</h2>')
rep('<p class="eyebrow" style="color:var(--gold-3)" data-reveal>Made to order</p>', '')
open('template.html', 'w', encoding='utf-8').write(s)
print('patched')
