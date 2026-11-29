import re
s=open('template.html',encoding='utf-8').read()
R=[
("const sphere=new THREE.SphereGeometry(1,16,12);","const sphere=window.THREE?new THREE.SphereGeometry(1,16,12):null;"),
# cache framing radius
("""  frame(){
    if(!this.model)return;const box=new THREE.Box3().setFromObject(this.model);const size=box.getSize(new THREE.Vector3());const c=box.getCenter(new THREE.Vector3());
    const rad=size.length()/2;this.target.set(0,c.y*.85,c.z*.2);""","""  frame(){
    if(!this.model)return;if(!this.fr){const box=new THREE.Box3().setFromObject(this.model);const size=box.getSize(new THREE.Vector3());const c=box.getCenter(new THREE.Vector3());this.fr={rad:size.length()/2,cy:c.y,cz:c.z}}
    const rad=this.fr.rad;this.target.set(0,this.fr.cy*.85,this.fr.cz*.2);"""),
("this.model=m;this.pivot.add(m);m.userData.apply(this.open,this.ex);","this.model=m;this.fr=null;this.pivot.add(m);m.userData.apply(0,0);"),
("m.traverse(o=>{if(o.isMesh){o.castShadow=o.castShadow!==false}});this.frame();","this.frame();m.userData.apply(this.open,this.ex);"),
# cam grow
("m.scale.setScalar(.0001);const t0=performance.now();const grow=t=>{const k=Math.min(1,(t-t0)/700);m.scale.setScalar(1-Math.pow(1-k,3)*-1-0+0||(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(grow)};requestAnimationFrame(grow);",
 "m.scale.setScalar(.001);const t0=performance.now();const grow=t=>{const k=Math.min(1,(t-t0)/700);m.scale.setScalar(Math.max(.001,1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(grow)};requestAnimationFrame(grow);"),
# studio AR race
("if(p){openProduct(p,'ar');sel.color=studio.color;sel.size=sizesFor(p).includes(studio.size)?studio.size:sel.size;renderOpts();prepareAR()}",
 "if(p){openProduct(p,'photos');sel.color=studio.color;sel.size=sizesFor(p).includes(studio.size)?studio.size:sel.size;renderOpts();showTab('ar')}"),
# planner labels
("""  cl.textContent=Math.round(side*100)+' cm';cl.style.left=(side*40-20)+'px';cl.style.top=(bl*40+10)+'px';
  cr.textContent=Math.round(side*100)+' cm';cr.style.left=(rw*80-side*40-20)+'px';cr.style.top=(bl*40+10)+'px';
  cf.textContent=Math.round(foot*100)+' cm';cf.style.left=(rw*40-20)+'px';cf.style.top=((bl+.125)*80+foot*40)+'px';""",
"""  cl.textContent=Math.round(side*100)+' cm';cl.style.left=(side*40-20)+'px';cl.style.top=(10+bl*40)+'px';
  cr.textContent=Math.round(side*100)+' cm';cr.style.left=(rw*80-side*40-20)+'px';cr.style.top=(10+bl*40)+'px';
  cf.textContent=Math.max(0,Math.round(foot*100))+' cm';cf.style.left=(rw*40-20)+'px';cf.style.top=(10+bl*80+Math.max(foot,0)*40-8)+'px';"""),
(".floor::before{left:0;right:0;top:0;height:150px;transform:rotateX(-90deg);",".floor::before{left:0;right:0;top:0;height:150px;transform:rotateX(90deg);"),
("transform-origin:left;transform:rotateY(90deg);background:linear-gradient(90deg,#e6d9ca,#f1e8de)}","transform-origin:left;transform:rotateY(-90deg);background:linear-gradient(90deg,#e6d9ca,#f1e8de)}"),
(".fbed .head{position:absolute;left:-3px;right:-3px;top:-8px;height:8px;background:var(--gold);transform-origin:bottom;transform:rotateX(-90deg) translateY(0);height:90px;top:-90px}",
 ".fbed .head{position:absolute;left:-3px;right:-3px;top:-90px;height:90px;background:var(--gold);transform-origin:bottom;transform:rotateX(-90deg)}"),
("$('#plShop').onclick=()=>{state.q=plan.size==='Super King'?'':'';state.group='all';","$('#plShop').onclick=()=>{state.q='';$('#q').value='';state.group='divan';"),
# col heading semantics
(".col h3{font-size:clamp(1.8rem,3vw,2.6rem)}",".col .h3{display:block;font:400 clamp(1.8rem,3vw,2.6rem)/1 var(--serif);letter-spacing:-.02em}"),
("<span class=\"cap\"><span><h3>${t}</h3>","<span class=\"cap\"><span><span class=\"h3\">${t}</span>"),
# guard thumbs without webgl
("const src=p.im.length?IMG_BASE+p.im[i]:renderThumb(p);","const src=p.im.length?IMG_BASE+p.im[i]:(HAS3D?renderThumb(p):LOCAL.hero);"),
("<img src=\"${p.im.length?IMG_BASE+p.im[0]:''}\" alt=\"\" loading=\"lazy\"><span><b>","<img src=\"${p.im.length?IMG_BASE+p.im[0]:(HAS3D?renderThumb(p):LOCAL.hero)}\" alt=\"\" loading=\"lazy\"><span><b>"),
("setTimeout(()=>$('#loader').remove(),1200)}","setTimeout(()=>$('#loader')?.remove(),1200)}"),
("const CURATED=['Plush Silver','Plush Steel','Maurice Charcoal','Plush Marine','Plush Green','Teddy Cream','Lusso Mink','Plush Baby Pink','Crush Black','Plush Turmeric'];",
 "const CURATED=['Plush Silver','Plush Steel','Maurice Charcoal','Plush Marine','Lusso Blue','Plush Green','Teddy Cream','Beige','Lusso Mink','Plush Baby Pink','Crush Black','Plush Slate','Maurice Teal','Plush Turmeric'];"),
("const clean=s=>s.replace(/\s+/g,' ').replace('+\ufffd','+£').replace('+?','+£').trim();",
 "const clean=s=>s.replace(/\s+/g,' ').replace(/^(Small|Medium|Large|XL)\b.*inches.*$/,'$1').trim();"),
("@media (max-width:1060px){","header.mast:has(nav.open){backdrop-filter:none;-webkit-backdrop-filter:none}\n@media (max-width:1060px){"),
]
for a,b in R:
    assert s.count(a)==1,('MISSING',a[:70])
    s=s.replace(a,b)
open('template.html','w',encoding='utf-8').write(s)
print('ok')
