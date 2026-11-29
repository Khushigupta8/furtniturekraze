s = open('template.html', encoding='utf-8').read()

CSS = r"""
/* ---------- screenshot-inspired additions ---------- */
.kick{display:inline-flex;align-items:center;gap:10px;font:500 .66rem/1 var(--sans);letter-spacing:.26em;text-transform:uppercase;color:var(--ink-2)}
.kick::before{content:"";width:26px;height:1px;background:var(--gold)}
.center-head{text-align:center;display:grid;justify-items:center;gap:14px;margin-bottom:clamp(30px,5vw,56px)}
.center-head h2{font-size:clamp(2.4rem,5.4vw,4.6rem);letter-spacing:-.03em}
.center-head p{max-width:34rem;color:var(--ink-2)}
.gold-t{color:var(--gold);font-style:normal}
/* coverflow */
.flow{position:relative;height:clamp(420px,52vw,560px);perspective:1600px;overflow:hidden;cursor:grab;touch-action:pan-y;user-select:none}
.flow:active{cursor:grabbing}
.flow-ring{position:absolute;left:50%;top:44%;width:0;height:0;transform-style:preserve-3d}
.flow-card{position:absolute;width:clamp(200px,22vw,280px);left:calc(clamp(200px,22vw,280px)/-2);top:-190px;transform-style:preserve-3d;transition:filter .5s,opacity .5s}
.flow-card .ph{aspect-ratio:4/5;border-radius:16px;overflow:hidden;background:var(--paper-2);box-shadow:0 40px 60px -34px #2a1d1299;-webkit-box-reflect:below 6px linear-gradient(#0000 70%,#0003)}
.flow-card img{width:100%;height:100%;object-fit:cover}
.flow-card .cp{padding:12px 4px 0;text-align:left}
.flow-card .cp b{display:block;font:500 1.12rem/1.2 var(--serif)}
.flow-card .cp small{color:var(--muted);font-size:.78rem}
.flow-card.dim{filter:saturate(.4) brightness(.92);opacity:.55}
.flow-nav{display:flex;justify-content:center;gap:10px;margin-top:6px}
.flow-nav button{width:48px;height:48px;border-radius:50%;border:1px solid var(--rule);background:#fff;transition:all .3s}
.flow-nav button:hover{background:var(--ink);color:#fff;border-color:var(--ink)}
/* watermark showpiece */
.showpiece{position:relative;height:clamp(520px,80vh,760px);overflow:hidden;background:linear-gradient(var(--paper),#ece4da)}
.showpiece .word{position:absolute;left:50%;top:50%;transform:translate(-50%,-62%);font:600 clamp(5rem,22vw,20rem)/.8 var(--serif);letter-spacing:-.04em;white-space:nowrap;color:transparent;-webkit-text-stroke:1.5px #c9b8a3;background:linear-gradient(180deg,#e4d7c7 0%,#f4ede4 70%);-webkit-background-clip:text;background-clip:text;pointer-events:none;user-select:none}
#showCanvas{position:absolute;inset:0}
#showCanvas canvas{width:100%!important;height:100%!important}
.showpiece .plinth{position:absolute;left:50%;bottom:9%;width:min(70%,760px);height:14px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(#00000026,#0000 70%)}
.show-cap{position:absolute;left:var(--gutter);right:var(--gutter);bottom:26px;display:flex;justify-content:space-between;align-items:end;gap:20px;flex-wrap:wrap;z-index:2}
.show-cap h3{font-size:clamp(1.6rem,3vw,2.4rem)}
.show-cap p{max-width:26rem;color:var(--ink-2);font-size:.92rem}
/* reviews */
.reviews{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(24px,5vw,70px);align-items:center}
.rv-photo{position:relative;border-radius:20px;overflow:hidden;aspect-ratio:5/4}
.rv-photo img{width:100%;height:100%;object-fit:cover}
.rv-photo .play{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px;border-radius:50%;background:#fffc;backdrop-filter:blur(8px);display:grid;place-items:center;font:500 .7rem var(--sans);letter-spacing:.14em;animation:pulse 2.4s infinite}
@keyframes pulse{0%{box-shadow:0 0 0 0 #ffffff99}100%{box-shadow:0 0 0 26px #fff0}}
.score{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.score b{font:500 3.4rem/1 var(--serif)}
.stars{color:var(--gold-2);letter-spacing:2px;font-size:1.1rem}
.score small{display:block;color:var(--muted);font-size:.78rem}
.quote{margin:26px 0 22px;font:italic 400 clamp(1.3rem,2.2vw,1.75rem)/1.35 var(--serif);min-height:5.5em;transition:opacity .5s,transform .5s var(--ease)}
.quote.out{opacity:0;transform:translateY(10px)}
.who{display:flex;align-items:center;gap:12px}
.who i{width:42px;height:42px;border-radius:50%;background:var(--sand);display:grid;place-items:center;font:500 .9rem var(--serif);font-style:normal;color:var(--gold)}
.who b{display:block;font-weight:500}
.who small{color:var(--muted)}
.rv-dots{display:flex;gap:6px;margin-top:22px}
.rv-dots button{width:28px;height:3px;border:0;padding:0;background:var(--rule);transition:background .3s,width .3s}
.rv-dots button[aria-current="true"]{background:var(--gold);width:44px}
.placeholder-note{margin-top:14px;font-size:.72rem;color:var(--muted);letter-spacing:.04em}
.fabric-strip{margin-top:clamp(50px,7vw,90px);padding:26px 0;border-block:1px solid var(--rule);overflow:hidden}
.fabric-strip .marquee{animation-duration:30s}
.fabric-strip span{font:500 1.5rem/1 var(--serif);letter-spacing:.02em;color:var(--ink-2);padding:0 34px;gap:14px}
.fabric-strip span::before{content:"";width:22px;height:22px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px #0002}
/* 360 showroom */
.showroom{position:relative;height:clamp(460px,78vh,720px);border-radius:26px;overflow:hidden;background:#d9cbb9}
#roomCanvas{position:absolute;inset:0}
#roomCanvas canvas{width:100%!important;height:100%!important;cursor:grab;touch-action:pan-y}
#roomCanvas canvas:active{cursor:grabbing}
.hot{position:absolute;z-index:3;transform:translate(-50%,-50%);display:flex;align-items:center;gap:8px;border:0;background:none;padding:0;transition:opacity .3s}
.hot i{width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 0 0 6px #ffffff55;display:grid;place-items:center;font-style:normal;font-size:.8rem;color:var(--gold);animation:pulse 2.2s infinite}
.hot span{padding:8px 12px;border-radius:999px;background:#fffffff2;font:500 .76rem var(--sans);white-space:nowrap;box-shadow:0 10px 24px -12px #0006;opacity:0;transform:translateX(-6px);transition:all .35s var(--ease)}
.hot:hover span,.hot:focus-visible span{opacity:1;transform:none}
.room-ui{position:absolute;left:18px;right:18px;bottom:18px;z-index:4;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.room-ui .pill{background:#fffe}
.compass{display:flex;align-items:center;gap:10px;padding:8px 14px;border-radius:999px;background:#fffe;font:500 .74rem var(--sans);letter-spacing:.1em}
.compass svg{width:26px;height:26px;transition:transform .1s linear}
.room-badge{position:absolute;left:18px;top:18px;z-index:4;padding:9px 14px;border-radius:999px;background:#1d1814cc;color:#f6ead8;font:500 .7rem var(--sans);letter-spacing:.18em;text-transform:uppercase;display:flex;gap:8px;align-items:center}
.room-badge::before{content:"";width:7px;height:7px;border-radius:50%;background:#e05a47;animation:blink 1.4s infinite}
@keyframes blink{50%{opacity:.2}}
@media (max-width:1060px){.reviews{grid-template-columns:1fr}}
@media (max-width:640px){.flow-card{top:-160px}.hot span{display:none}.showpiece .word{-webkit-text-stroke:1px #c9b8a3}}
"""
s = s.replace("/* ---------- responsive ---------- */", CSS + "\n/* ---------- responsive ---------- */", 1)

FLOW = r"""
  <!-- BESTSELLERS COVERFLOW -->
  <section class="sec" style="padding-top:0" aria-labelledby="flowH">
    <div class="wrap">
      <div class="center-head"><span class="kick" data-reveal>Bestsellers</span><h2 id="flowH" class="split" data-split><span class="gold-t">Loved</span> beds that define our style</h2><p data-reveal>Drag the carousel or use the arrows. Tap any bed to see it in 360° and AR.</p></div>
    </div>
    <div class="flow" id="flow" data-reveal="scale"><div class="flow-ring" id="flowRing"></div></div>
    <div class="flow-nav"><button id="flowPrev" aria-label="Previous">←</button><button id="flowNext" aria-label="Next">→</button></div>
  </section>
"""
s = s.replace("  <!-- FEATURE -->", FLOW + "\n  <!-- FEATURE -->", 1)

SHOW = r"""
  <!-- WATERMARK SHOWPIECE -->
  <section class="showpiece" id="showpiece" aria-labelledby="showH">
    <div class="word" aria-hidden="true">Bespoke</div>
    <div id="showCanvas" aria-label="Wingback bed turning as you scroll"></div>
    <div class="plinth"></div>
    <div class="show-cap"><div><span class="kick">Handmade to order</span><h3 id="showH" style="margin-top:10px">The <em>Wingback</em>, in any fabric</h3></div><p>Scroll to turn it. Every frame is cut, padded and upholstered by hand in the UK, in your size and your choice of 52 fabrics.</p></div>
  </section>
"""
s = s.replace("  <!-- STUDIO -->", SHOW + "\n  <!-- STUDIO -->", 1)

REV = r"""
  <!-- REVIEWS -->
  <section class="sec" aria-labelledby="rvH">
    <div class="wrap">
      <div class="center-head"><span class="kick" data-reveal>Testimonials</span><h2 id="rvH" class="split" data-split>Here's what <span class="gold-t">warm words</span> our customers say</h2></div>
      <div class="reviews">
        <div class="rv-photo" data-reveal="scale"><img src="{{IMG:lookbook-storage.jpg}}" alt="Ottoman bed with blankets stored underneath" loading="lazy" style="object-position:50% 60%"><span class="play">360°</span></div>
        <div data-reveal style="--d:.1s">
          <div class="score"><b>4.8</b><div><span class="stars">★★★★★</span><small>Average rating</small></div></div>
          <p class="quote" id="quote"></p>
          <div class="who"><i id="whoI"></i><div><b id="whoN"></b><small id="whoP"></small></div></div>
          <div class="rv-dots" id="rvDots"></div>
          <p class="placeholder-note">Sample reviews for the mockup — swap in real customer reviews before launch.</p>
        </div>
      </div>
    </div>
    <div class="fabric-strip" aria-label="Fabric ranges"><div class="marquee" id="fabricStrip"></div></div>
  </section>
"""
s = s.replace("  <!-- PLANNER -->", REV + "\n  <!-- PLANNER -->", 1)

ROOM = r"""
  <!-- 360 SHOWROOM -->
  <section class="sec" style="padding-top:0" id="showroom" aria-labelledby="roomH">
    <div class="wrap">
      <div class="center-head"><span class="kick" data-reveal>Virtual showroom</span><h2 id="roomH" class="split" data-split>Create an even <span class="gold-t">greater</span> experience</h2><p data-reveal>Step inside our 360° showroom. Drag to look around, then tap a hotspot to open that bed.</p></div>
      <div class="showroom" data-reveal="scale">
        <div id="roomCanvas" aria-label="360 degree virtual showroom. Drag to look around."></div>
        <div id="hots"></div>
        <span class="room-badge">360° live</span>
        <div class="room-ui"><button class="pill" id="roomAuto" aria-pressed="true">Auto-pan</button><div class="compass"><svg viewBox="0 0 26 26" id="compass"><circle cx="13" cy="13" r="12" fill="none" stroke="#0002"/><path d="M13 3l3 10h-6z" fill="#92703c"/><path d="M13 23l-3-10h6z" fill="#cbbca5"/></svg><span id="roomDeg">0°</span></div></div>
      </div>
    </div>
  </section>
"""
s = s.replace("  <!-- USP -->", ROOM + "\n  <!-- USP -->", 1)

JS = r"""
/* ---------- coverflow ---------- */
(()=>{const items=CATALOG.filter(p=>p.im.length&&['ottoman','wingback','divan','sleigh','ambassador','upholstered'].includes(p.t)).sort((a,b)=>b.save-a.save).slice(0,12);
 const ring=$('#flowRing'),N=items.length,step=360/N;let rot=0,target=0,drag=null;
 ring.innerHTML=items.map((p,i)=>`<div class="flow-card" data-open="${p.i}" style="transform:rotateY(${i*step}deg) translateZ(var(--R))"><div class="ph"><img src="${img(p)}" alt="${p.n}" loading="lazy"></div><div class="cp"><b>${p.n}</b><small>${TYPE_LABEL[p.t]} · ${money(p.p)}${p.r?' · was '+money(p.r):''}</small></div></div>`).join('');
 const cards=[...ring.children];
 const setR=()=>{const w=cards[0].offsetWidth||260;ring.style.setProperty('--R',Math.round(w/2/Math.tan(Math.PI/N)*1.12)+'px')};setR();addEventListener('resize',setR);
 const flow=$('#flow');let moved=0;
 flow.addEventListener('pointerdown',e=>{drag={x:e.clientX,t:target};moved=0});
 addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;moved=Math.abs(dx);target=drag.t+dx*.25});
 addEventListener('pointerup',()=>{if(!drag)return;drag=null;target=Math.round(target/step)*step});
 flow.addEventListener('click',e=>{if(moved>6){e.stopPropagation();e.preventDefault()}},true);
 $('#flowPrev').onclick=()=>target=Math.round(target/step)*step+step;$('#flowNext').onclick=()=>target=Math.round(target/step)*step-step;
 let last=performance.now(),idle=0;
 const tick=t=>{const dt=t-last;last=t;if(!drag){idle+=dt;if(idle>3500&&!reduce){target-=step;idle=0}}else idle=0;rot+=(target-rot)*.08;ring.style.transform=`translateZ(calc(var(--R) * -1)) rotateY(${rot}deg)`;
  const front=((Math.round(-rot/step)%N)+N)%N;cards.forEach((c,i)=>c.classList.toggle('dim',i!==front));requestAnimationFrame(tick)};requestAnimationFrame(tick);
})();

/* ---------- reviews ---------- */
(()=>{const R=[['The ottoman has swallowed every spare duvet we own and the velvet looks even better than the photos.','Sarah T.','Athens Ottoman Bed · Plush Steel'],['Being able to spin the bed and see it in our room on my phone made the decision so easy.','James R.','Wingback Bed · Teddy Cream'],['Arrived on the day promised, assembled in minutes, and the mattress is the best sleep I have had in years.','Priya K.','Luma 3000 Pocket Mattress']];
 let i=0;const dots=$('#rvDots');dots.innerHTML=R.map((_,j)=>`<button aria-label="Review ${j+1}"></button>`).join('');
 const show=j=>{i=j;const q=$('#quote');q.classList.add('out');setTimeout(()=>{q.textContent='“'+R[i][0]+'”';$('#whoN').textContent=R[i][1];$('#whoP').textContent=R[i][2];$('#whoI').textContent=R[i][1][0];q.classList.remove('out')},300);[...dots.children].forEach((d,k)=>d.setAttribute('aria-current',k===i))};
 dots.addEventListener('click',e=>{const b=e.target.closest('button');if(b)show([...dots.children].indexOf(b))});show(0);setInterval(()=>show((i+1)%R.length),6000);
 const ranges=['Plush','Crush','Lusso','Maurice','Naples','Teddy','Tipton','Marble','Wool'];const col={Plush:'#7d8790',Crush:'#b9bcc0',Lusso:'#a38f7d',Maurice:'#2f6b6a',Naples:'#e9dfcb',Teddy:'#f0e8da',Tipton:'#c9b593',Marble:'#cbbca5',Wool:'#6f777e'};
 $('#fabricStrip').innerHTML=[...ranges,...ranges,...ranges,...ranges].map(r=>`<span style="--c:${col[r]}">${r}</span>`).join('');
})();

/* ---------- 360 showroom ---------- */
function plankTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');for(let i=0;i<8;i++){const h=24+Math.random()*10;x.fillStyle=`hsl(30,${28+Math.random()*10}%,${52+Math.random()*8}%)`;x.fillRect(0,i*64,512,64);for(let k=0;k<40;k++){x.strokeStyle=`rgba(80,50,30,${Math.random()*.12})`;x.beginPath();const y=i*64+Math.random()*64;x.moveTo(0,y);x.bezierCurveTo(170,y+4,340,y-4,512,y+2);x.stroke()}x.fillStyle='#0002';x.fillRect(0,i*64,512,1.5);x.fillRect((i*137)%512,i*64,1.5,64)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function initShowroom(){
  const el=$('#roomCanvas');const r=new THREE.WebGLRenderer({antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(r.domElement);
  const sc=new THREE.Scene();sc.background=lin('#e8dccd');sc.fog=new THREE.Fog(0xe8dccd,9,18);
  const cam=new THREE.PerspectiveCamera(70,1,.05,40);cam.position.set(0,1.45,0);
  const S=9,H=3.2;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(S,S),new THREE.MeshStandardMaterial({map:plankTexture(),roughness:.7}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;sc.add(floor);
  const wallM=new THREE.MeshStandardMaterial({color:lin('#efe6da'),roughness:.95,side:THREE.BackSide});const walls=new THREE.Mesh(new THREE.BoxGeometry(S,H,S),wallM);walls.position.y=H/2;walls.receiveShadow=true;sc.add(walls);
  const trim=solid('#d9ccbb',.8);[[0,-S/2+.02,0],[0,S/2-.02,Math.PI],[S/2-.02,0,-Math.PI/2],[-S/2+.02,0,Math.PI/2]].forEach(([x,z,ry])=>{const m=M(new THREE.BoxGeometry(S,.12,.03),trim,x,.06,z);m.rotation.y=ry;sc.add(m)});
  // windows with light
  const winM=new THREE.MeshBasicMaterial({color:0xfffbf2});[[-1.6],[1.6]].forEach(([x])=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.9),winM);w.position.set(x,1.75,S/2-.03);w.rotation.y=Math.PI;sc.add(w);const f=M(new THREE.BoxGeometry(1.42,2.02,.05),solid('#f7f2ea',.6),x,1.75,S/2-.05);sc.add(f);const bar=M(new THREE.BoxGeometry(.04,1.9,.06),solid('#f7f2ea',.6),x,1.75,S/2-.06);sc.add(bar)});
  sc.add(new THREE.HemisphereLight(0xfff6ea,0x9c8670,.7));
  const sun=new THREE.DirectionalLight(0xfff0d8,1.0);sun.position.set(1.5,5,3.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:14});sun.shadow.radius=5;sc.add(sun);
  const pl=new THREE.PointLight(0xffd9a8,.5,9);pl.position.set(0,2.9,0);sc.add(pl);
  const lamp=M(new THREE.CylinderGeometry(.35,.45,.3,24,1,true),new THREE.MeshStandardMaterial({color:lin('#f3e6d0'),emissive:lin('#f7dcb0'),emissiveIntensity:.6,side:THREE.DoubleSide}),0,2.9,0);sc.add(lamp);
  // beds on three walls
  const picks=[['ottoman','Plush Steel','chesterfield'],['wingback','Teddy Cream','wing'],['sleigh','Plush Marine','sleigh'],['ambassador','Maurice Charcoal','ambassador']];
  const spots=[[0,-1,0],[1,0,-Math.PI/2],[-1,0,Math.PI/2],[0,1,Math.PI]];
  const hots=[];
  picks.forEach(([t,c,st],k)=>{
    if(k===3)return; // window wall stays clear
    const m=buildModel(t,{color:FABRICS[c],size:'King',style:st});m.userData.apply(t==='ottoman'?.55:0,0);
    const g=new THREE.Group();g.add(m);const L=m.userData.L;m.position.z=-S/2+L/2+.22;
    const rug=M(new THREE.BoxGeometry(2.6,.01,2.2),fabric(k%2?'#d8c9b4':'#b7a58e',.98),0,.005,-S/2+L*.75+.2);rug.castShadow=false;g.add(rug);
    for(const sx of[-1,1]){const ns=M(rbox(.5,.5,.42,.03),solid('#7a5a3e',.55),sx*1.25,.25,-S/2+.45);g.add(ns);const lb=M(new THREE.CylinderGeometry(.06,.09,.32,16),solid('#cdbfae',.4),sx*1.25,.66,-S/2+.45);g.add(lb);const sh=M(new THREE.CylinderGeometry(.13,.17,.2,20,1,true),new THREE.MeshStandardMaterial({color:lin('#fbf3e6'),emissive:lin('#f2d7aa'),emissiveIntensity:.5,side:THREE.DoubleSide}),sx*1.25,.92,-S/2+.45);g.add(sh)}
    const[dx,dz,ry]=spots[k];g.rotation.y=-ry;sc.add(g);
    const prod=CATALOG.find(p=>p.t===t&&p.im.length)||CATALOG.find(p=>p.t===t);
    const pos=new THREE.Vector3(0,1.25,-S/2+1.2).applyAxisAngle(new THREE.Vector3(0,1,0),-ry);
    hots.push({pos,p:prod});
  });
  const hostEl=$('#hots');hostEl.innerHTML=hots.map((h,i)=>`<button class="hot" data-open="${h.p.i}" data-h="${i}"><i>+</i><span>${h.p.n} · ${money(h.p.p)}</span></button>`).join('');
  const hotEls=[...hostEl.children];
  let yaw=0,pitch=-.08,auto=true,drag=null,vis=false;
  const c=r.domElement;
  c.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch};c.setPointerCapture(e.pointerId);auto=false;$('#roomAuto').setAttribute('aria-pressed','false')});
  c.addEventListener('pointermove',e=>{if(!drag)return;yaw=drag.yaw+(e.clientX-drag.x)*.005;pitch=Math.max(-.6,Math.min(.5,drag.pitch+(e.clientY-drag.y)*.004))});
  const up=()=>drag=null;c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  $('#roomAuto').onclick=e=>{auto=!auto;e.currentTarget.setAttribute('aria-pressed',auto)};
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(el);
  const size=()=>{const w=el.clientWidth,h=el.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<600?80:66;cam.updateProjectionMatrix()};new ResizeObserver(size).observe(el);size();
  const v=new THREE.Vector3();let last=performance.now();
  const frame=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;requestAnimationFrame(frame);if(!vis)return;if(auto&&!reduce)yaw+=dt*.12;
    cam.rotation.set(0,0,0);cam.rotation.order='YXZ';cam.rotation.y=yaw;cam.rotation.x=pitch;r.render(sc,cam);
    const deg=Math.round(((-yaw*180/Math.PI)%360+360)%360);$('#roomDeg').textContent=deg+'°';$('#compass').style.transform=`rotate(${-deg}deg)`;
    const w=el.clientWidth,h=el.clientHeight;hots.forEach((hh,i)=>{v.copy(hh.pos).project(cam);const on=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;const b=hotEls[i];b.style.opacity=on?1:0;b.style.pointerEvents=on?'auto':'none';b.style.left=(v.x*.5+.5)*w+'px';b.style.top=(-v.y*.5+.5)*h+'px'})};
  requestAnimationFrame(frame);
}

/* ---------- watermark showpiece ---------- */
let showStage;
function initShowpiece(){
  showStage=new Stage($('#showCanvas'),{auto:false,interactive:false,yaw:-1.2,pitch:.22,fit:.78,ground:.16});
  showStage.setModel(buildModel('wingback',{color:FABRICS['Lusso Mink'],size:'King',style:'wing'}));
  addEventListener('scroll',()=>{const r=$('#showpiece').getBoundingClientRect();const k=Math.min(1,Math.max(0,1-(r.top+r.height)/(innerHeight+r.height)));showStage.yaw=-1.6+k*2.6;showStage.pitch=.12+k*.25;$('#showpiece .word').style.transform=`translate(calc(-50% + ${(k-.5)*-120}px),-62%)`},{passive:true});
}
"""
s = s.replace("/* ---------- boot 3D ---------- */", JS + "\n/* ---------- boot 3D ---------- */", 1)
s = s.replace("  layerStage.setModel(buildModel('mattress',{size:'Double'}));\n", "  layerStage.setModel(buildModel('mattress',{size:'Double'}));\n  initShowpiece();initShowroom();\n", 1)
# nav link to showroom
s = s.replace('<a href="#planner">Size Planner</a>', '<a href="#showroom">360° Showroom</a>', 1)
open('template.html', 'w', encoding='utf-8').write(s)
for k in ['BESTSELLERS COVERFLOW','WATERMARK SHOWPIECE','REVIEWS -->','360 SHOWROOM','initShowroom();','coverflow ----']:
    print(k, k in s)
