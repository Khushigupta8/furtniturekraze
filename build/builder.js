/* ---------- realistic fabrics ---------- */
const SPEC={{SPEC}};
function fabricKind(n){n=n||'';if(/teddy/i.test(n))return 'boucle';if(/crush/i.test(n))return 'crush';if(/plush|lusso|naples|maurice|velvet/i.test(n))return 'velvet';return 'weave'}
function noiseTex(kind){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,256,256);
  if(kind==='boucle'){for(let i=0;i<5200;i++){const r=1+Math.random()*2.6;x.fillStyle=`rgba(${Math.random()>.5?255:0},${Math.random()>.5?255:0},${Math.random()>.5?255:0},${.18+Math.random()*.22})`;x.beginPath();x.arc(Math.random()*256,Math.random()*256,r,0,7);x.fill()}}
  else{for(let i=0;i<260;i++){const g=x.createRadialGradient(0,0,0,0,0,30);const v=Math.random()>.5?255:0;g.addColorStop(0,`rgba(${v},${v},${v},.22)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.save();x.translate(Math.random()*256,Math.random()*256);x.rotate(Math.random()*3);x.scale(1+Math.random()*2.5,.4+Math.random()*.6);x.fillStyle=g;x.fillRect(-30,-30,60,60);x.restore()}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='boucle'?10:3,kind==='boucle'?10:3);return t;
}
const TEX={};
function fab(hex,kind='velvet'){
  const k='f'+hex+kind;if(matCache[k])return matCache[k];let m;
  if(kind==='velvet'||kind==='crush'){
    m=new THREE.MeshPhysicalMaterial({color:lin(hex),roughness:kind==='crush'?.5:.72,metalness:0,clearcoat:0,bumpMap:kind==='crush'?(TEX.c||(TEX.c=noiseTex('crush'))):weave(),bumpScale:kind==='crush'?.02:.0016,envMapIntensity:.9});
    m.sheen=new THREE.Color(hex).lerp(new THREE.Color('#ffffff'),kind==='crush'?.55:.4).convertSRGBToLinear();
  }else if(kind==='boucle'){m=new THREE.MeshStandardMaterial({color:lin(hex),roughness:1,bumpMap:TEX.b||(TEX.b=noiseTex('boucle')),bumpScale:.03,envMapIntensity:.6})}
  else m=new THREE.MeshStandardMaterial({color:lin(hex),roughness:.92,bumpMap:weave(),bumpScale:.004,envMapIntensity:.7});
  m.name='fabric';return matCache[k]=m;
}
const boxG=(a,b,c)=>{const k='b'+a.toFixed(3)+'|'+b+'|'+c;return geoCache[k]||(geoCache[k]=new THREE.BoxGeometry(a,b,c))};
function clipLine(px,py,dx,dy,x0,x1,y0,y1){let t0=-1e9,t1=1e9;for(const[p,dd,lo,hi]of[[px,dx,x0,x1],[py,dy,y0,y1]]){if(Math.abs(dd)<1e-9){if(p<lo||p>hi)return null;continue}let a=(lo-p)/dd,b=(hi-p)/dd;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b)}return t1>t0+.02?[px+dx*t0,py+dy*t0,px+dx*t1,py+dy*t1]:null}
function groove(g,seg,z,mat){if(!seg)return;const[x1,y1,x2,y2]=seg;const len=Math.hypot(x2-x1,y2-y1);const m=new THREE.Mesh(boxG(len,.014,.012),mat);m.position.set((x1+x2)/2,(y1+y2)/2,z);m.rotation.z=Math.atan2(y2-y1,x2-x1);g.add(m)}
const GOLD=()=>solid('#c9a45c',.28,1);
const CRYSTAL=()=>{const k='crystal';return matCache[k]||(matCache[k]=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.04,metalness:1,envMapIntensity:2.2}))};

/* An upholstered panel with a pattern on its front (+z) face. Bottom at y=0, centred on x. */
function panel(pat,w,h,hex,kind,o={}){
  const g=new THREE.Group(),m=fab(hex,kind),dk=fab(shade(hex,.55),kind),D=o.d||.11,zf=D/2;
  const btnM=o.crystal?CRYSTAL():fab(shade(hex,.62),kind);
  const back=(r=.035,mat=m)=>g.add(M(rbox(w,h,D,r),mat,0,h/2,0));
  if(pat==='vch'||pat==='artdeco'||pat==='puff'){
    const cw=pat==='puff'?.21:pat==='artdeco'?Math.max(.13,w/9):.13;const n=Math.max(3,Math.round(w/cw));const c=w/n,mid=(n-1)/2;
    const bh=pat==='artdeco'?h*.62:h*.97;g.add(M(rbox(w,bh,.05,.02),dk,0,bh/2,-D/2+.02));
    for(let i=0;i<n;i++){const hh=pat==='artdeco'?h*(1-.12*Math.round(Math.abs(i-mid))):h;const dd=pat==='puff'?D*1.5:D;g.add(M(rbox(c-.007,hh,dd,(c-.007)*.49),m,-w/2+c*(i+.5),hh/2,(dd-D)/2))}
  }else if(pat==='hch'){
    const n=Math.max(2,Math.round(h/.15)),r=h/n;g.add(M(rbox(w,h,.05,.02),dk,0,h/2,-D/2+.02));
    for(let j=0;j<n;j++)g.add(M(rbox(w,r-.007,D,(r-.007)*.49),m,0,r*(j+.5),0));
  }else if(pat==='diamond'||pat==='grid'){
    back(.03);const s=o.s||.15,v=pat==='grid'?s:.11,mx=.06,my=.06,x0=-w/2+mx,x1=w/2-mx;
    const pg=sphere,bm=btnM;
    if(pat==='diamond'){
      for(let j=0;my+j*v<=h-my+.001;j++){const y=my+j*v;
        for(let k=0;;k++){const x=x0+(k+(j%2)*.5)*s;if(x>x1+.001)break;if(j>0&&y<h-my-.01){const p=M(pg,m,x,y,zf-.006);p.scale.set(s*.54,v*1.04,.034);p.castShadow=false;g.add(p)}}
        for(let k=0;;k++){const x=x0+(k+((j+1)%2)*.5)*s;if(x>x1+.001)break;const b=M(pg,bm,x,y,zf+.016);b.scale.setScalar(o.crystal?.014:.011);b.castShadow=false;g.add(b)}}
    }else{
      const nx=Math.max(2,Math.round((x1-x0)/s)),ny=Math.max(2,Math.round((h-2*my)/s));const sx=(x1-x0)/nx,sy=(h-2*my)/ny;
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const p=M(pg,m,x0+(i+.5)*sx,my+(j+.5)*sy,zf-.006);p.scale.set(sx*.53,sy*.53,.034);p.castShadow=false;g.add(p)}
      for(let i=1;i<nx;i++)for(let j=1;j<ny;j++){const b=M(pg,bm,x0+i*sx,my+j*sy,zf+.014);b.scale.setScalar(.011);b.castShadow=false;g.add(b)}
    }
  }else if(pat==='diag'||pat==='chev'||pat==='fan'){
    back(.04);const X0=-w/2+.035,X1=w/2-.035,Y0=.035,Y1=h-.035,z=zf+.002,st=.16;
    if(pat==='diag'){const k=Math.SQRT1_2;for(let off=-(w+h);off<=w+h;off+=st)groove(g,clipLine(-k*off,h/2+k*off,k,k,X0,X1,Y0,Y1),z,dk)}
    else if(pat==='chev'){for(let y=-w;y<=h+w;y+=st){groove(g,clipLine(0,y,-1,1,X0,0,Y0,Y1),z,dk);groove(g,clipLine(0,y,1,1,0,X1,Y0,Y1),z,dk)}}
    else{for(let a=14;a<=166;a+=13){const r=a*Math.PI/180;groove(g,clipLine(0,Y0+.01,Math.cos(r),Math.sin(r),X0,X1,Y0,Y1),z,dk)}}
  }else if(pat==='squares'){
    const nx=w>1.25?3:2,ny=2,tw=w/nx,th=h/ny;g.add(M(rbox(w,h,.05,.02),dk,0,h/2,-D/2+.02));
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)g.add(M(rbox(tw-.014,th-.014,D*1.15,.06),m,-w/2+tw*(i+.5),th*(j+.5),D*.075));
  }else if(pat==='curve'){
    const sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(-w/2,h-.26);sh.bezierCurveTo(-w/2,h-.02,-w/4,h,0,h);sh.bezierCurveTo(w/4,h,w/2,h-.02,w/2,h-.26);sh.lineTo(w/2,0);sh.lineTo(-w/2,0);
    const geo=new THREE.ExtrudeGeometry(sh,{depth:D-.06,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:5,curveSegments:24});geo.translate(0,0,-(D-.06)/2);g.add(M(geo,m));
  }else if(pat==='hex'){
    back(.02,dk);const r=.105,cw=r*Math.sqrt(3),rh=r*1.5,hm=fab(hex,kind);const geo=geoCache.hex||(geoCache.hex=new THREE.CylinderGeometry(r*.93,r*.93,.07,6));
    for(let j=0;r+j*rh<=h-r*.6;j++)for(let k=-12;k<=12;k++){const x=k*cw+(j%2)*cw/2;if(Math.abs(x)>w/2-r*.8)continue;const c=M(geo,hm,x,r+j*rh,zf+.02);c.rotation.x=Math.PI/2;c.rotation.y=Math.PI/6;g.add(c)}
    o.trim=1;
  }else if(pat==='border'){
    back(.03);const b=.09;[[0,h-b/2,w,b],[0,b/2,w,b],[-w/2+b/2,h/2,b,h],[w/2-b/2,h/2,b,h]].forEach(([x,y,ww,hh])=>g.add(M(rbox(ww,hh,D+.04,.035),m,x,y,.02)));
    const n=Math.round((w-2*b)/.12),c=(w-2*b)/n;for(let i=0;i<n;i++)g.add(M(rbox(c-.006,h-2*b-.01,D*.6,(c-.006)*.45),m,-w/2+b+c*(i+.5),h/2,-D*.1));
  }else back(.05);
  if(o.trim){const gm=GOLD(),t=.016;[[0,h-t/2,w+.01,t],[0,t/2,w+.01,t],[-w/2,h/2,t,h],[w/2,h/2,t,h]].forEach(([x,y,ww,hh])=>g.add(M(boxG(ww,hh,D+.03),gm,x,y,.01)))}
  return g;
}
function bedding(W,L,mt,hex,kind,y,pet){
  const g=new THREE.Group(),white=fabric('#f7f4ef',.97),cream=fabric('#ece5d9',.97),acc=fab(shade(hex,.82),kind);
  if(pet){const c=M(sphere,fabric('#efe6d8'),0,y+mt+.03,.02);c.scale.set(W*.4,.06,L*.34);g.add(c);return g}
  const dl=L*.64,dz=L/2-dl/2+.03,top=y+mt;
  g.add(M(rbox(W+.1,.06,dl,.03),white,0,top+.03,dz));
  for(const s of[-1,1])g.add(M(rbox(.03,mt+.07,dl,.014),white,s*(W/2+.05),top-mt/2+.02,dz));
  g.add(M(rbox(W+.1,mt+.07,.03,.014),white,0,top-mt/2+.02,L/2+.045));
  const roll=M(cyl(.04,W+.1,18),cream,0,top+.07,dz-dl/2+.02);roll.rotation.z=Math.PI/2;g.add(roll);
  g.add(M(rbox(W+.16,.075,.44,.03),acc,0,top+.075,L/2-.3));
  for(const s of[-1,1])g.add(M(rbox(.03,mt+.1,.44,.014),acc,s*(W/2+.085),top-mt/2+.04,L/2-.3));
  const n=W>1.05?2:1,pw=Math.min(.36,(W-.08)/(2*n));
  for(let i=0;i<n;i++){const x=n===1?0:(i?1:-1)*W*.23;
    const p=M(sphere,white,x,top+.09,-L/2+.2);p.scale.set(pw,.075,.17);p.rotation.x=-.5;g.add(p);
    const p2=M(sphere,cream,x,top+.12,-L/2+.3);p2.scale.set(pw*.92,.07,.15);p2.rotation.x=-.6;g.add(p2);
    const cu=M(sphere,acc,x*.82,top+.16,-L/2+.42);cu.scale.set(.19,.17,.055);cu.rotation.x=-.32;g.add(cu)}
  if(W>1.3){const b=M(cyl(.07,.5,20),acc,0,top+.09,-L/2+.5);b.rotation.z=Math.PI/2;g.add(b)}
  return g;
}
function defaultSpec(type,style){
  const hb={chesterfield:'diamond',channel:'vch',tiles:'squares',panel:'plain',wing:'diamond',sleigh:'diamond',ambassador:'diamond',vch:'vch',diamond:'diamond'}[style]||style||'diamond';
  return{hb,hh:type==='wingback'?1.5:type==='ambassador'?1.55:type==='pet'?.62:1.3,wing:type==='wingback'?1:0,
    fb:type==='sleigh'?'sleigh':type==='ambassador'?'amb':['upholstered','wingback'].includes(type)?'low':'none',
    base:type==='ottoman'?'ottoman':['divan','pet'].includes(type)?'divan':type==='ambassador'?'ambassador':type==='sleigh'?'legs':'frame',
    rail:type==='ambassador'?'diamond':'plain'};
}
function specFor(p){const sp=Object.assign(defaultSpec(p.t,styleFor(p)),SPEC[p.s]||{});if(p.t==='pet'){sp.hh=Math.min(sp.hh,.62);sp.base='divan';sp.wing=0}return sp}

/* build a model. Units are metres, so AR shows true size. */
function buildModel(type,o={}){
  const col=o.color||'#c0c0c2',kind=o.kind||fabricKind(o.fabric);
  const sp=o.spec||defaultSpec(type,o.style);
  const [wc,lc]=dimsFor(o.size,type);let W=wc/100,L=lc/100;
  const root=new THREE.Group();root.name=type;
  const parts=[];const P=(obj,ey=0,ez=0,ex=0)=>{obj.userData.base=obj.position.clone();obj.userData.ex=new THREE.Vector3(ex,ey,ez);parts.push(obj);root.add(obj);return obj};
  const wood=solid('#3a2b20',.55),chrome=solid('#d8d6d2',.25,.9),dark=solid('#2b2420',.8);
  let lid=null,lidMax=.85;const crystal=!!sp.crystal;
  if(type==='mattress'||type==='protector'&&!/pillow/i.test(o.name||'')){
    P(M(rbox(W,.05,L,.03),fabric('#b9b1a5'),0,.025,0),0);
    const springs=new THREE.Group();const sm=solid('#9aa0a6',.35,.8);const nx=Math.round(W/.11),nz=Math.round(L/.11);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const c=M(cyl(.035,.12,10),sm,(i+.5)/nx*(W-.06)-(W-.06)/2,.12,(j+.5)/nz*(L-.06)-(L-.06)/2);c.castShadow=false;springs.add(c)}
    const pocket=M(rbox(W-.02,.13,L-.02,.02),new THREE.MeshStandardMaterial({color:lin('#efe9de'),roughness:.9,transparent:true,opacity:.28}),0,.12,0);pocket.castShadow=false;springs.add(pocket);
    P(springs,.18);
    P(M(rbox(W-.01,.04,L-.01,.02),solid('#e9d9a8',.95),0,.205,0),.36);
    P(M(rbox(W-.01,.03,L-.01,.015),solid('#9ec3d6',.6),0,.24,0),.52);
    const topQ=mattress(W,.05,L,{band:'#d9d2c6'});topQ.children[0].geometry=rbox(W,.05,L,.03);topQ.children[0].position.y=.025;topQ.children[1].geometry=rbox(W+.006,.02,L+.006,.01);topQ.children[1].position.y=.01;
    topQ.children.slice(2).forEach(c=>c.position.y=.05);topQ.position.y=.255;P(topQ,.7);
    if(type==='protector'){const cv=M(rbox(W+.02,.29,L+.02,.05),new THREE.MeshStandardMaterial({color:lin('#ffffff'),roughness:.6,transparent:true,opacity:.35}),0,.145,0);cv.castShadow=false;P(cv,.95);P(pillows(W*.9,.34,-L/2+.25),1.1);}
  }else if(type==='pillow'||type==='protector'){
    const pm=fabric('#fbf8f2',.96);for(let i=0;i<2;i++){const p=M(sphere,pm,0,.09+i*.16,i*.03);p.scale.set(.37,.075,.25);p.rotation.y=i*.12;P(p,.15*i)}
  }else if(type==='box'){
    const bw=1.0,bh=.42,bd=.44,m=fab(col,kind),pat=sp.hb||'plain';
    P(feet(bw,bd,.05,wood,.05));
    const shell=new THREE.Group();shell.add(M(rbox(bw,.03,bd,.01),dark,0,.065,0));
    const wh=bh-.1;
    const front=sp.front?panel(sp.front,bw,wh,col,kind,{d:.05}):M(rbox(bw,wh,.05,.02),m,0,wh/2,0);front.position.set(0,.05,bd/2-.025);shell.add(front);
    shell.add(M(rbox(bw,wh,.05,.02),m,0,.05+wh/2,-bd/2+.025));
    for(const s of[-1,1])shell.add(M(rbox(.05,wh,bd,.02),m,s*(bw/2-.025),.05+wh/2,0));
    shell.add(M(rbox(bw-.12,.12,bd-.12,.04),fabric('#e8e0d2'),0,.13,0));
    P(shell);
    lid=new THREE.Group();lid.position.set(0,.05+wh,-bd/2);
    const top=panel(pat==='vch'?'vch':pat,bw+.01,bd+.01,col,kind,{d:.1,s:.12});top.rotation.x=-Math.PI/2;top.position.set(0,.05,bd+.005);lid.add(top);
    P(lid,.25);lidMax=1.15;W=bw;L=bd;
  }else if(type==='headboard'){
    const H=.95;const hb=panel(sp.hb,W+.12,H,col,kind,{crystal});hb.position.set(0,.45,0);P(hb);
    for(const s of[-1,1])P(M(rbox(.05,1.35,.03,.01),chrome,s*(W/2-.15),.67,-.08));
    const ghost=M(rbox(W,.5,L,.05),new THREE.MeshStandardMaterial({color:lin('#e6ddd0'),roughness:1,transparent:true,opacity:.3}),0,.25,L/2+.07);ghost.castShadow=false;P(ghost,0,.25);
    L=.2;
  }else{
    const isPet=type==='pet',m=fab(col,kind),base=sp.base;
    const legH=base==='legs'?.15:base==='divan'||base==='ottoman'?.05:.07;
    const railH=isPet?.2:base==='ambassador'?.42:base==='ottoman'?.33:.3;
    const mt=isPet?.14:.25;let topY;
    const legM=sp.legs==='gold'?GOLD():wood;
    if(base==='ottoman'){
      P(feet(W,L,legH,wood));
      const shell=new THREE.Group(),y=legH,h=railH;
      const rail=sp.rail&&sp.rail!=='plain'?sp.rail:null;
      const mk=(len)=>rail?panel(rail,len,h,col,kind,{d:.06}):M(rbox(len,h,.06,.025),m,0,h/2,0);
      const fr=mk(W);fr.position.set(0,y,L/2-.03);shell.add(fr);const bk=M(rbox(W,h,.06,.025),m,0,y+h/2,-L/2+.03);shell.add(bk);
      for(const s of[-1,1]){const sd=mk(L);sd.rotation.y=s*Math.PI/2;sd.position.set(s*(W/2-.03),y,0);shell.add(sd)}
      shell.add(M(rbox(W-.12,.02,L-.12,.005),dark,0,y+.02,0));
      const bl=['#e9e1d4','#c9b8a3','#9a9590'];for(let i=0;i<3;i++)shell.add(M(rbox(W*.38,.07,.45,.03),fabric(bl[i]),(i%2?.2:-.2)*W,y+.07+i*.065,L*.1-i*.2));
      P(shell);
      lid=new THREE.Group();lid.position.set(0,y+h,-L/2);
      lid.add(M(rbox(W+.01,.04,L+.01,.02),m,0,.02,L/2));
      const mat=mattress(W-.04,L-.04,mt);mat.position.set(0,.04,L/2);lid.add(mat);
      const bd=bedding(W-.04,L-.04,mt,col,kind,.04,false);bd.position.z=L/2;lid.add(bd);
      for(const s of[-1,1]){const st=M(cyl(.008,.38),chrome,s*(W/2-.08),-.12,.25);st.rotation.x=1.1;lid.add(st)}
      P(lid,.35);topY=y+h;if(sp.lift)root.userData.lift=1;
    }else if(base==='divan'){
      P(feet(W,L,legH,dark,.08,true));
      const rail=sp.rail&&sp.rail!=='plain'?sp.rail:null;
      if(rail){const core=M(rbox(W-.1,railH,L-.1,.02),m,0,legH+railH/2,0);P(core);
        const fr=panel(rail,W,railH,col,kind,{d:.06});fr.position.set(0,legH,L/2-.03);P(fr);
        for(const s of[-1,1]){const sd=panel(rail,L,railH,col,kind,{d:.06});sd.rotation.y=s*Math.PI/2;sd.position.set(s*(W/2-.03),legH,0);P(sd,0,0,s*.1)}}
      else P(M(rbox(W,railH,L,.035),m,0,legH+railH/2,0));
      if(!isPet)for(const s of[-1,1]){P(M(rbox(.012,railH*.6,L*.36,.01),fab(shade(col,.8),kind),s*(W/2+.004),legH+railH*.5,L*.2),0,0,s*.04);P(M(rbox(.012,.02,.12,.008),chrome,s*(W/2+.013),legH+railH*.5,L*.2),0,0,s*.06)}
      topY=legH+railH;
      P(mattress(W-.01,L-.01,mt).translateY(topY),.32);
      P(bedding(W-.01,L-.01,mt,col,kind,topY,isPet),.6);
    }else{
      const rail=sp.rail||'plain',RH=railH;
      if(base==='legs'){for(const sx of[-1,1])for(const sz of[-1,1]){const lg=M(new THREE.CylinderGeometry(.03,.018,legH,16),legM,sx*(W/2+.02),legH/2,sz*(L/2));P(lg)}}
      else P(feet(W+.1,L+.08,legH,wood,.06));
      for(const s of[-1,1]){const sd=panel(rail,L+.08,RH,col,kind,{d:.09,crystal});sd.rotation.y=s*Math.PI/2;sd.position.set(s*(W/2+.045),legH,.02);P(sd,0,0,s*.14)}
      P(M(rbox(W,.03,L,.01),wood,0,legH+RH-.09,0));
      topY=legH+RH-.075;
      P(mattress(W-.02,L-.02,mt).translateY(topY),.35);
      P(bedding(W-.02,L-.02,mt,col,kind,topY),.65);
      if(sp.fb==='sleigh'){const fb=scrollBoard(W+.14,.66,col,true);fb.traverse(x=>{if(x.isMesh)x.material=m});fb.position.set(0,legH*.6,L/2+.05);P(fb,0,.28)}
      else if(sp.fb!=='high'){const ft=panel(sp.fb==='amb'?rail:rail,W+.18,RH,col,kind,{d:.09,crystal});ft.position.set(0,legH,L/2+.065);P(ft,0,.28)}
    }
    if(sp.fb==='high'){const fh=sp.fbh||.6;const fb=panel(sp.fbp||sp.hb,W+.18,fh,col,kind,{d:.11,crystal,trim:sp.trim});fb.position.set(0,0,L/2+.075);P(fb,0,.3)}
    // headboard
    const H=sp.hh||1.3,hbW=W+(sp.base==='ambassador'?.3:.16);
    const hbg=new THREE.Group();
    if(sp.fb==='sleigh'&&sp.hb==='plain'){const hb=scrollBoard(W+.14,H,col,false);hb.traverse(x=>{if(x.isMesh)x.material=m});hbg.add(hb)}
    else{hbg.add(panel(sp.hb,hbW,H,col,kind,{d:.13,crystal,trim:sp.trim}));
      if(sp.base==='ambassador')hbg.add(M(rbox(hbW+.06,H+.04,.08,.04),fab(shade(col,.9),kind),0,(H+.04)/2,-.09));}
    if(sp.wing){for(const s of[-1,1]){const wg=M(rbox(.17,H*.96,.48,.07),m,s*(hbW/2+.065),H*.48,.19);wg.rotation.y=-s*.1;hbg.add(wg);
      if(sp.hb==='vch'||sp.hb==='diamond'){const strip=M(rbox(.012,H*.9,.4,.006),fab(shade(col,.6),kind),s*(hbW/2+.155),H*.48,.19);strip.rotation.y=-s*.1;hbg.add(strip)}}}
    hbg.position.set(0,0,-L/2-.075);P(hbg,0,-.32);
  }
  root.userData.parts=parts;root.userData.lid=lid;root.userData.lidMax=lidMax;root.userData.W=W;root.userData.L=L;
  root.userData.apply=(open,explode)=>{
    if(lid)lid.rotation.x=-open*lidMax;
    for(const p of parts){p.position.copy(p.userData.base).addScaledVector(p.userData.ex,explode)}
  };
  return root;
}
function modelFor(p,sel){
  const t=p.t==='protector'&&/pillow/i.test(p.n)?'pillow':p.t;
  const name=sel.color||guessColor(p);
  return buildModel(t,{color:FABRICS[name],fabric:name,size:sel.size,spec:specFor(p),name:p.n});
}

