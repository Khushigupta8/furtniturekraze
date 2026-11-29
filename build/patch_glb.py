ui = open('site_ui.js', encoding='utf-8').read()
def rep(a, b):
    global ui
    assert a in ui, ('MISSING', a[:70]); ui = ui.replace(a, b)

# card badge for products with a real model
rep("${has?'':'<span class=\"tag r\">3D render</span>'}", "${has?(p.g?'<span class=\"tag r g3\">Real 3D · AR</span>':''):'<span class=\"tag r\">3D render</span>'}")
# model-viewer tint helpers
rep("/* Place any built model in the room:", """function mvLoaded(mv){return mv.loaded?Promise.resolve():new Promise(r=>mv.addEventListener('load',r,{once:true}))}
function loadImg(u){return new Promise((r,j)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=j;i.src=u})}
async function tintMV(mv,hex){await mvLoaded(mv);const m=mv.model&&mv.model.materials[0];const t=m&&m.pbrMetallicRoughness.baseColorTexture;if(!t||!t.texture)return;
  if(!mv._orig){mv._origURL=await t.texture.source.createThumbnail(2048,2048);mv._orig=await loadImg(mv._origURL)}
  const my=(mv._tq=(mv._tq||0)+1);const url=hex?recolourCanvas(mv._orig,hexRGB(hex)).toDataURL('image/jpeg',.9):mv._origURL;const tex=await mv.createTexture(url);if(my===mv._tq)t.setTexture(tex)}
/* Place any built model in the room:""")

# product page: real model for 360 + AR
rep("""  function refreshModel(force){if(!HAS3D)return;if(mStage&&(curTab==='spin'||force))mStage.setModel(modelFor(p,sel));if(curTab==='ar')prepareAR()}""",
"""  const GLB=p.g?ROOT+p.g:null;let spinMV=null,tinted=false;const fabricHex=()=>tinted&&sel.color?FABRICS[sel.color]:null;
  if(!GLB){$('#illNote').hidden=false;$('#arIll').hidden=false}
  function spinWithGLB(){
    if(!spinMV){spinMV=document.createElement('model-viewer');['camera-controls','auto-rotate'].forEach(a=>spinMV.setAttribute(a,''));spinMV.setAttribute('shadow-intensity','1');spinMV.setAttribute('environment-image','neutral');spinMV.setAttribute('exposure','1.05');spinMV.setAttribute('camera-orbit','-30deg 72deg auto');spinMV.setAttribute('interaction-prompt','none');spinMV.setAttribute('touch-action','pan-y');spinMV.setAttribute('rotation-per-second','24deg');spinMV.style.cssText='width:100%;height:100%;background:transparent';
      $('#mStage').append(spinMV);spinMV.src=GLB;spinMV.alt=p.n+' 3D model';spinMV.addEventListener('camera-change',e=>{if(e.detail.source==='user')$('#hint').style.opacity=0});
      const deg=()=>{if(curTab==='spin'&&spinMV.loaded){const th=spinMV.getCameraOrbit().theta+(spinMV.turntableRotation||0);const d=Math.round(((th*180/Math.PI)%360+360)%360);$('#vRing').style.strokeDashoffset=100.5*(1-d/360);$('#vDeg').textContent=d+'°'}requestAnimationFrame(deg)};requestAnimationFrame(deg)}
    if(tinted)tintMV(spinMV,fabricHex());
  }
  function refreshModel(force){if(!HAS3D)return;if(GLB){if(curTab==='spin'&&spinMV&&tinted)tintMV(spinMV,fabricHex());if(curTab==='ar')prepareAR();return}if(mStage&&(curTab==='spin'||force))mStage.setModel(modelFor(p,sel));if(curTab==='ar')prepareAR()}""")
rep("""    if(t==='spin'){if(!mStage){mStage=new Stage($('#mStage'),{wheel:true,speed:.5});""",
"""    if(t==='spin'&&GLB){loadMV().then(spinWithGLB);return}
    if(t==='spin'){if(!mStage){mStage=new Stage($('#mStage'),{wheel:true,speed:.5});""")
rep("""  $('#vLift').hidden=!['ottoman','box'].includes(p.t);
  $('#vAuto').onclick=e=>{mStage.o.auto=!mStage.o.auto;e.currentTarget.setAttribute('aria-pressed',mStage.o.auto)};""",
"""  $('#vLift').hidden=!!GLB||!['ottoman','box'].includes(p.t);$('#vExplode').hidden=!!GLB;
  $('#vAuto').onclick=e=>{if(GLB){const on=!spinMV.hasAttribute('auto-rotate');spinMV.toggleAttribute('auto-rotate',on);e.currentTarget.setAttribute('aria-pressed',on);return}mStage.o.auto=!mStage.o.auto;e.currentTarget.setAttribute('aria-pressed',mStage.o.auto)};""")
rep("""  $('#vReset').onclick=()=>{mStage.yaw""", """  $('#vReset').onclick=()=>{if(GLB){spinMV.cameraOrbit='-30deg 72deg auto';spinMV.resetTurntableRotation&&spinMV.resetTurntableRotation(0);return}mStage.yaw""")
rep("""      if(key!==glbKey){const m=modelFor(p,sel);m.userData.apply(0,0);const blob=await exportGLB(m);if(glbURL)URL.revokeObjectURL(glbURL);glbURL=URL.createObjectURL(blob);glbKey=key}""",
"""      if(GLB){glbURL=GLB}else if(key!==glbKey){const m=modelFor(p,sel);m.userData.apply(0,0);const blob=await exportGLB(m);if(glbURL)URL.revokeObjectURL(glbURL);glbURL=URL.createObjectURL(blob);glbKey=key}""")
rep("""      mv.alt=p.n+' 3D model';if(mv.src!==glbURL)mv.src=glbURL;else $('#arLoading').hidden=true;""",
"""      mv.alt=p.n+' 3D model';if(mv.getAttribute('src')!==glbURL)mv.setAttribute('src',glbURL);else $('#arLoading').hidden=true;
      if(GLB&&tinted)tintMV(mv,fabricHex());""")
rep("""const k=b.parentElement.dataset.k;sel[k]=b.dataset.v;""", """const k=b.parentElement.dataset.k;sel[k]=b.dataset.v;if(k==='color')tinted=true;""")
rep("""  $('#arLaunch').onclick=()=>{const mv=$('#arView model-viewer');if(mv&&mv.canActivateAR)mv.activateAR();else{toast('Native AR isn’t available here — opening camera preview');openCam(modelFor(p,sel),p.n)}};
  $('#camLaunch').onclick=()=>openCam(modelFor(p,sel),p.n);""",
"""  const camModel=async()=>{if(!GLB)return modelFor(p,sel);const m=await loadGLB(GLB);if(tinted)m.userData.tint(fabricHex());return m};
  $('#arLaunch').onclick=async()=>{const mv=$('#arView model-viewer');if(mv&&mv.canActivateAR)mv.activateAR();else{toast('Native AR isn’t available here — opening camera preview');openCam(await camModel(),p.n)}};
  $('#camLaunch').onclick=async()=>openCam(await camModel(),p.n);""")

# home hero + showpiece use real models
rep("""  const heroP=CATALOG.find(p=>/cidra/i.test(p.n))||CATALOG.find(p=>p.t==='ottoman');
  const heroCols=['Plush Silver','Plush Marine','Plush Green','Teddy Cream','Lusso Mink','Plush Turmeric','Crush Black'];
  let heroCol=(SPEC[heroP.s]||{}).col||'Plush Silver';
  const setHero=()=>{const m=modelFor(heroP,{size:'King',color:heroCol});heroStage.setModel(m);heroStage.placeDressing(m.userData.W);heroStage.target.set(0,.62,-.15);""",
"""  const heroP=CATALOG.find(p=>p.g&&/sienna upholstered bed/i.test(p.n))||CATALOG.find(p=>p.g)||CATALOG.find(p=>p.t==='ottoman');
  const heroCols=['Plush Steel','Plush Marine','Plush Green','Teddy Cream','Lusso Mink','Plush Turmeric','Crush Black'];
  let heroCol=(SPEC[heroP.s]||{}).col||heroCols[0],heroModel=null,heroTinted=false;
  $('#heroLift').hidden=!!heroP.g;if($('.hint-s'))$('.hint-s').textContent=heroP.g?'Real 3D model · drag to look around':'Drag to look around';
  const setHero=async()=>{let m;if(heroP.g){heroModel=heroModel||await loadGLB(ROOT+heroP.g);m=heroModel;if(heroTinted)m.userData.tint(FABRICS[heroCol])}else m=modelFor(heroP,{size:'King',color:heroCol});
    if(heroStage.model!==m)heroStage.setModel(m);heroStage.placeDressing(m.userData.W);heroStage.target.set(0,.62,-.15);""")
rep("""$('#heroSw').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){heroCol=b.dataset.c;setHero()}});""",
"""$('#heroSw').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){heroCol=b.dataset.c;heroTinted=true;setHero()}});""")
rep("""  showStage.setModel(buildModel('wingback',{color:FABRICS['Plush Turmeric'],fabric:'Plush Turmeric',size:'King',spec:Object.assign(defaultSpec('wingback','diamond'),{fb:'high',fbp:'diamond',rail:'diamond',hh:1.55})}));""",
"""  const showP=CATALOG.find(p=>p.g&&/imperial velvet/i.test(p.n));
  if(showP){loadGLB(ROOT+showP.g).then(m=>showStage.setModel(m));if($('#showLink'))$('#showLink').href=purl(showP)}
  else showStage.setModel(buildModel('wingback',{color:FABRICS['Plush Turmeric'],fabric:'Plush Turmeric',size:'King',spec:Object.assign(defaultSpec('wingback','diamond'),{fb:'high',fbp:'diamond',rail:'diamond',hh:1.55})}));""")
open('site_ui.js', 'w', encoding='utf-8').write(ui)

b = open('build_site.py', encoding='utf-8').read()
def repb(a, c):
    global b
    assert a in b, ('MISSING', a[:70]); b = b.replace(a, c)
repb("    '/* FurnitureKraze 3D engine: fabrics, photo-matched bed builder, stages, AR export helpers */\\n' + engine + '\\n' + plank + '\\n' + heroroom + '\\n' + showroom)",
     "    '/* FurnitureKraze 3D engine: fabrics, photo-matched bed builder, stages, real GLB models, AR helpers */\\n' + engine + '\\n' + plank + '\\n' + heroroom + '\\n' + showroom + open(os.path.join(SCR, 'glb_engine.js'), encoding='utf-8').read())")
repb('<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js"></script>\n<script>window.ROOT',
     '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js"></script>\n<script>window.ROOT')
repb('<div class="hint" id="hint">', '<p class="ill-note" id="illNote" hidden>Illustrative 3D preview — the photos show the exact bed</p>\n          <div class="hint" id="hint">')
repb('<div class="ar-note" id="arNote">', '<p class="ill-note" id="arIll" hidden>Illustrative model for size and fabric</p>\n          <div class="ar-note" id="arNote">')
repb("catalog = open(os.path.join(SCR, 'catalog.js'), encoding='utf-8').read()",
"""os.makedirs(os.path.join(OUT, 'assets', 'models'), exist_ok=True)
for f in os.listdir(os.path.join(SCR, 'models')):
    if f.endswith('.glb') and not os.path.exists(os.path.join(OUT, 'assets', 'models', f)):
        shutil.copy(os.path.join(SCR, 'models', f), os.path.join(OUT, 'assets', 'models', f))
HAVE = {f[:-4] for f in os.listdir(os.path.join(OUT, 'assets', 'models')) if f.endswith('.glb')}
for p in CAT:
    if re.search(r'storage box|blanket box|toy box', p['n'], re.I): p['t'] = 'box'
    if str(p['i']) in HAVE: p['g'] = 'assets/models/%d.glb' % p['i']
catalog = json.dumps(CAT, ensure_ascii=False, separators=(',', ':'))""")
repb("S_SHOW = section('  <!-- WATERMARK SHOWPIECE -->', '  <!-- STUDIO -->')",
     "S_SHOW = section('  <!-- WATERMARK SHOWPIECE -->', '  <!-- STUDIO -->').replace('The <em>Emperor</em> wingback, in turmeric velvet', 'The <em>Imperial</em> velvet wingback').replace('<p>Scroll to turn it.', '<p><a class=\"link-arrow\" id=\"showLink\" href=\"#\">View this bed <span>→</span></a><br><br>Scroll to turn it.')")
open('build_site.py', 'w', encoding='utf-8').write(b)
print('patched')
