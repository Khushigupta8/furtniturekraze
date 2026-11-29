/* FurnitureKraze 3D engine: fabrics, photo-matched bed builder, stages, real GLB models, AR helpers */
const FABRICS={'Beige':'#cdb79e','Black':'#26252a','Blue':'#3b5b8c','Brown':'#6b4a33','Cream':'#ece2cf','Crush Black':'#2a2a2e','Crush Cream':'#e8dcc6','Crush Ice':'#d9dee3','Crush Silver':'#b9bcc0','Lusso Blue':'#3e5f8a','Lusso Cream':'#e6dac4','Lusso Green':'#4f6b4f','Lusso Ice':'#dde3e6','Lusso Mink':'#a38f7d','Lusso Pink':'#d9a8a8','Lusso Silver':'#b8b8b8','Lusso Slate':'#5d6770','Marble Oatmeal':'#cbbca5','Marble Platinum':'#bfbcb6','Maurice Black':'#262626','Maurice Charcoal':'#44464a','Maurice Cream':'#e2d6c0','Maurice Mink':'#9c8775','Maurice Teal':'#2f6b6a','Naples Cream':'#e9dfcb','Plush Aubergine':'#4b2a3d','Plush Baby Pink':'#e7c1c4','Plush Black':'#1f1f22','Plush Burgundy':'#6d1f2b','Plush Green':'#2f5a3f','Plush Marine':'#1f3c5a','Plush Mushroom':'#a69886','Plush New Cream':'#ebe1cd','Plush Parliament':'#24445c','Plush Silver':'#c0c0c2','Plush Slate':'#4f5964','Plush Steel':'#7d8790','Plush Turmeric':'#c8962e','Sand':'#d2bf9c','Slate':'#5a636b','Teddy Cream':'#f0e8da','Teddy Dove':'#c9c3ba','Teddy Green':'#7c8a6a','Teddy Grey':'#9a9a9a','Teddy Marine':'#2c4660','Teddy Mink':'#a8957f','Teddy Pink':'#e3bcbc','Teddy Truffle':'#7a6352','Tipton Beige':'#c9b593','Tipton Grey':'#8e9092','Wool Steel':'#6f777e','Yellow':'#d9b53f'};
const CURATED=['Plush Silver','Plush Steel','Maurice Charcoal','Plush Marine','Lusso Blue','Plush Green','Teddy Cream','Beige','Lusso Mink','Plush Baby Pink','Crush Black','Plush Slate','Maurice Teal','Plush Turmeric'];
const TYPE_LABEL={divan:'Divan Bed',ottoman:'Ottoman Bed',upholstered:'Upholstered Bed',ambassador:'Ambassador Bed',wingback:'Wingback Bed',sleigh:'Sleigh Bed',mattress:'Mattress',box:'Ottoman Storage Box',pet:'Pet Divan Bed',headboard:'Headboard',protector:'Bed Care',pillow:'Pillow'};
const GROUPS=[['all','All',null],['divan','Divan',['divan']],['ottoman','Ottoman',['ottoman']],['upholstered','Upholstered',['upholstered','ambassador']],['wingback','Wingback',['wingback']],['sleigh','Sleigh',['sleigh']],['mattress','Mattresses',['mattress']],['box','Storage Boxes',['box']],['pet','Pet Beds',['pet']],['headboard','Headboards',['headboard']],['care','Bed Care',['protector','pillow']]];
const BED_TYPES=['divan','ottoman','upholstered','ambassador','wingback','sleigh','pet','headboard'];
const STD_SIZES=['Single','Small Double','Double','King','Super King'];

const money=v=>'£'+(Math.round(v*100)/100).toLocaleString('en-GB',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const img=p=>p.im.length?IMG_BASE+p.im[0]:null;
const clean=s=>s.replace(/\s+/g,' ').replace(/^(Small|Medium|Large|XL)\b.*inches.*$/,'$1').trim();
CATALOG.forEach((p,i)=>{
  p.idx=i;if(/storage box|blanket box|toy box/i.test(p.n))p.t='box';
  for(const k in p.a)p.a[k]=[...new Set(p.a[k].map(clean))];
  if(p.a.Size){p.a.Size=p.a.Size.filter(s=>s!=='Queen'||!p.a.Size.some(x=>/^King/.test(x)))}
  p.hay=(p.n+' '+p.c+' '+TYPE_LABEL[p.t]+' '+p.d).toLowerCase();
  p.save=p.r>p.p?Math.round((1-p.p/p.r)*100):0;
});

function sizesFor(p){
  if(p.a.Size&&p.a.Size.length)return p.a.Size;
  if(BED_TYPES.includes(p.t)&&p.t!=='pet'||p.t==='mattress'||(p.t==='protector'&&/mattress/i.test(p.n)))return STD_SIZES;
  return [];
}
function colorsFor(p){
  if(p.a.Color)return p.a.Color.filter(c=>FABRICS[c]);
  if(['divan','ottoman','upholstered','ambassador','wingback','sleigh','pet','box','headboard'].includes(p.t)){const sc=(SPEC[p.s]||{}).col;return sc&&!CURATED.includes(sc)?[sc,...CURATED]:CURATED}
  return [];
}
function guessColor(p){
  const sc=(SPEC[p.s]||{}).col;if(sc&&FABRICS[sc])return sc;
  const s=(p.n+' '+(p.im[0]||'')).toLowerCase();
  const map=[['charcoal','Maurice Charcoal'],['navy','Plush Marine'],['blue','Lusso Blue'],['forest','Plush Green'],['green','Plush Green'],['taupe','Lusso Mink'],['mink','Lusso Mink'],['cream','Teddy Cream'],['ivory','Teddy Cream'],['beige','Beige'],['pink','Plush Baby Pink'],['black','Crush Black'],['grey','Plush Steel'],['gray','Plush Steel'],['silver','Plush Silver'],['velvet','Plush Slate'],['teal','Maurice Teal'],['mustard','Plush Turmeric']];
  for(const[k,v]of map)if(s.includes(k))return v;
  const list=colorsFor(p);return list.length?list[(p.i||p.idx)%Math.min(list.length,10)]:'Plush Silver';
}
function dimsFor(size,type){
  const s=(size||'').toLowerCase();
  if(type==='box')return [100,45];
  if(type==='pillow'||/pillow/.test(s))return [75,50];
  if(type==='pet'){if(/xl/.test(s))return[125,90];if(/large/.test(s))return[105,80];if(/medium/.test(s))return[85,65];return[70,55]}
  if(/super king/.test(s))return[180,200];if(/king|queen/.test(s))return[150,200];if(/small double/.test(s))return[120,190];if(/double/.test(s))return[135,190];if(/small single/.test(s))return[75,190];if(/single/.test(s))return[90,190];
  return type==='pet'?[70,55]:[135,190];
}
function priceFor(p,sel){
  const sizes=sizesFor(p);let i=Math.max(0,sizes.indexOf(sel.size));let v=p.p;
  if(sizes.length>1){ if(p.hi>p.p)v=p.p+(p.hi-p.p)*i/(sizes.length-1); else if(!['protector','pillow'].includes(p.t)) v=p.p+i*(p.t==='pet'?20:30); else v=p.p+i*5 }
  if(sel.headboard&&/\+£?\s?15/.test(sel.headboard))v+=15;
  if(sel.storage&&/gas lift/i.test(sel.storage))v+=/boards/i.test(sel.storage)?60:/footend/i.test(sel.storage)?90:40;
  return Math.round(v*100)/100;
}
function styleFor(p){
  const n=p.n.toLowerCase();
  if(p.t==='wingback'||/wing/.test(n))return 'wing';
  if(p.t==='sleigh'||/sleigh/.test(n))return 'sleigh';
  if(p.t==='ambassador'||/ambassador/.test(n))return 'ambassador';
  if(/chesterfield|tufted|button|signature classic|victoria/.test(n))return 'chesterfield';
  if(/cloud|honey|comb|cube|block/.test(n))return 'tiles';
  if(/panel|channel|kingston|suva|ribbed|stripe|line/.test(n))return 'channel';
  return ['panel','channel','chesterfield','tiles'][p.i%4];
}

/* ================= 3D ENGINE ================= */
const HAS3D=(()=>{try{const c=document.createElement('canvas');return !!(window.THREE&&(c.getContext('webgl')||c.getContext('experimental-webgl')))}catch(e){return false}})();
const V3=window.THREE?THREE.Vector3:null;
const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();
let WEAVE;
function weave(){
  if(WEAVE)return WEAVE;
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='#808080';x.fillRect(0,0,128,128);
  for(let i=0;i<128;i+=2){x.fillStyle=`rgba(255,255,255,${.05+Math.random()*.06})`;x.fillRect(0,i,128,1);x.fillStyle=`rgba(0,0,0,${.04+Math.random()*.05})`;x.fillRect(i,0,1,128)}
  for(let i=0;i<900;i++){x.fillStyle=`rgba(${Math.random()>.5?255:0},${Math.random()>.5?255:0},${Math.random()>.5?255:0},.05)`;x.fillRect(Math.random()*128,Math.random()*128,1,1)}
  WEAVE=new THREE.CanvasTexture(c);WEAVE.wrapS=WEAVE.wrapT=THREE.RepeatWrapping;WEAVE.repeat.set(6,6);return WEAVE;
}
const matCache={};
function fabric(hex,rough=.93){const k=hex+rough;if(matCache[k])return matCache[k];return matCache[k]=new THREE.MeshStandardMaterial({color:lin(hex),roughness:rough,metalness:0,bumpMap:weave(),bumpScale:.0025,name:'fabric'})}
function solid(hex,rough=.5,metal=0){const k='s'+hex+rough+metal;if(matCache[k])return matCache[k];return matCache[k]=new THREE.MeshStandardMaterial({color:lin(hex),roughness:rough,metalness:metal})}
function shade(hex,f){const c=new THREE.Color(hex);c.multiplyScalar(f);return '#'+c.getHexString()}
const geoCache={};
function rbox(w,h,d,r){
  const key=[w,h,d,r].map(v=>v.toFixed(3)).join();if(geoCache[key])return geoCache[key];
  r=Math.max(.002,Math.min(r,w/2-.001,h/2-.001));const b=Math.min(r*.5,d*.25,.03);
  const W=w-2*b,H=h-2*b;const rr=Math.max(.001,Math.min(r-b,W/2-.001,H/2-.001));
  const s=new THREE.Shape(),x=-W/2,y=-H/2;
  s.moveTo(x+rr,y);s.lineTo(x+W-rr,y);s.quadraticCurveTo(x+W,y,x+W,y+rr);s.lineTo(x+W,y+H-rr);s.quadraticCurveTo(x+W,y+H,x+W-rr,y+H);s.lineTo(x+rr,y+H);s.quadraticCurveTo(x,y+H,x,y+H-rr);s.lineTo(x,y+rr);s.quadraticCurveTo(x,y,x+rr,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:8});
  g.translate(0,0,-(d-2*b)/2);g.computeVertexNormals();return geoCache[key]=g;
}
function M(geo,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m}
const sphere=window.THREE?new THREE.SphereGeometry(1,16,12):null;
function cyl(r,h,seg=14){const k='c'+r+h;return geoCache[k]||(geoCache[k]=new THREE.CylinderGeometry(r,r,h,seg))}

function mattress(W,L,t,opts={}){
  const g=new THREE.Group();
  const top=fabric('#f5f2ec',.95),band=fabric(opts.band||'#cfc8bd',.9);
  g.add(M(rbox(W,t,L,.05),top,0,t/2,0));
  g.add(M(rbox(W+.006,t*.32,L+.006,.04),band,0,t*.32,0));
  if(opts.tufts!==false){const tm=solid('#e3ddd2',.9);const nx=Math.max(2,Math.round(W/.2)),nz=Math.max(2,Math.round(L/.2));
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const s=M(sphere,tm,(i+.5)/nx*W-W/2,t-.002,(j+.5)/nz*L-L/2);s.scale.set(.012,.006,.012);s.castShadow=false;g.add(s)}}
  return g;
}
function pillows(W,y,z,col='#fbf8f2'){
  const g=new THREE.Group(),m=fabric(col,.96);const n=W>1.1?2:1;
  for(let i=0;i<n;i++){const p=M(sphere,m,n===1?0:(i?.25:-.25)*W*1.3,y,z);p.scale.set(Math.min(.34,W/(n*2)-.03),.065,.17);p.rotation.x=-.25;g.add(p)}
  return g;
}
function throwBlanket(W,y,z,col){const m=fabric(col,.97);const g=new THREE.Group();g.add(M(rbox(W+.08,.035,.55,.015),m,0,y,z));g.add(M(rbox(W+.08,.18,.035,.015),m,0,y-.09,z+.27));return g}
function feet(W,L,h,mat,inset=.06,round=false){const g=new THREE.Group();for(const sx of[-1,1])for(const sz of[-1,1]){const f=M(round?cyl(.025,h):rbox(.05,h,.05,.01),mat,sx*(W/2-inset),h/2,sz*(L/2-inset));g.add(f)}return g}

function scrollBoard(W,H,col,foot=false){
  const s=new THREE.Shape();const t=.09;
  if(!foot){s.moveTo(0,0);s.lineTo(t,0);s.lineTo(t,H-.16);s.bezierCurveTo(t,H-.02,-.06,H+.02,-.16,H-.06);s.bezierCurveTo(-.22,H-.1,-.18,H-.2,-.1,H-.17);s.bezierCurveTo(-.04,H-.15,0,H-.2,0,H-.3);s.lineTo(0,0);}
  else{s.moveTo(0,0);s.lineTo(t,0);s.lineTo(t,H-.3);s.bezierCurveTo(t,H-.12,.2,H-.06,.24,H-.14);s.bezierCurveTo(.27,H-.2,.2,H-.28,.15,H-.22);s.bezierCurveTo(.08,H-.18,0,H-.25,0,H-.4);s.lineTo(0,0);}
  const g=new THREE.ExtrudeGeometry(s,{depth:W,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:3,curveSegments:16});
  g.translate(0,0,-W/2);const m=M(g,fabric(col));m.rotation.y=Math.PI/2;return m;
}

/* ---------- realistic fabrics ---------- */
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
    m=new THREE.MeshPhysicalMaterial({color:lin(hex),roughness:kind==='crush'?.5:.72,metalness:0,clearcoat:0,bumpMap:kind==='crush'?(TEX.c||(TEX.c=noiseTex('crush'))):weave(),bumpScale:kind==='crush'?.02:.0016,envMapIntensity:.55});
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
        for(let k=0;;k++){const x=x0+(k+(j%2)*.5)*s;if(x>x1+.001)break;if(j>0&&y<h-my-.01){const p=M(pg,m,x,y,zf-.014);p.scale.set(s*.5,v*.98,.02);p.castShadow=false;g.add(p)}}
        for(let k=0;;k++){const x=x0+(k+((j+1)%2)*.5)*s;if(x>x1+.001)break;const b=M(pg,bm,x,y,zf+.004);b.scale.setScalar(o.crystal?.014:.011);b.castShadow=false;g.add(b)}}
    }else{
      const nx=Math.max(2,Math.round((x1-x0)/s)),ny=Math.max(2,Math.round((h-2*my)/s));const sx=(x1-x0)/nx,sy=(h-2*my)/ny;
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const p=M(pg,m,x0+(i+.5)*sx,my+(j+.5)*sy,zf-.014);p.scale.set(sx*.5,sy*.5,.02);p.castShadow=false;g.add(p)}
      for(let i=1;i<nx;i++)for(let j=1;j<ny;j++){const b=M(pg,bm,x0+i*sx,my+j*sy,zf+.004);b.scale.setScalar(.011);b.castShadow=false;g.add(b)}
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
      const mk=(len)=>{if(rail)return panel(rail,len,h,col,kind,{d:.06});const gg=new THREE.Group();gg.add(M(rbox(len,h,.06,.025),m,0,h/2,0));return gg};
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

function makeEnv(r){const pm=new THREE.PMREMGenerator(r);const sc=new THREE.Scene();
 const room=new THREE.Mesh(new THREE.BoxGeometry(12,8,12),new THREE.MeshBasicMaterial({color:0x8a7f76,side:THREE.BackSide}));room.position.y=3;sc.add(room);
 const L=(w,h,x,y,z,ry,rx,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.95,.88).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);sc.add(m)};
 L(6,3,0,6.9,0,0,Math.PI/2,1.8);L(3,4,-5.9,3,0,Math.PI/2,0,1.3);L(3,4,5.9,3,2,-Math.PI/2,0,.8);L(5,3,0,3,5.9,Math.PI,0,.9);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshBasicMaterial({color:0x6b5d50}));fl.rotation.x=-Math.PI/2;fl.position.y=-1;sc.add(fl);
 const t=pm.fromScene(sc,.04).texture;pm.dispose();return t}
/* ---------- Stage: renderer + orbit ---------- */
const STAGES=[];
class Stage{
  constructor(el,o={}){
    this.el=el;this.o=Object.assign({auto:true,speed:.35,yaw:-.7,pitch:.38,interactive:true,fit:1.0,preserve:false,ground:.22,clear:null},o);
    const r=this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:this.o.preserve});
    r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
    r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.92;
    if(this.o.clear)r.setClearColor(this.o.clear,1);
    el.appendChild(r.domElement);
    const s=this.scene=new THREE.Scene();
    this.cam=new THREE.PerspectiveCamera(30,1,.05,60);s.environment=makeEnv(r);
    s.add(new THREE.HemisphereLight(0xfff4e6,0x6b5a4a,.4));
    const key=new THREE.DirectionalLight(0xfff1df,1.05);key.position.set(2.6,4.4,2.8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.5,far:14});key.shadow.radius=6;key.shadow.bias=-.0008;s.add(key);
    const fill=new THREE.DirectionalLight(0xdfe8ff,.35);fill.position.set(-3,2,-1);s.add(fill);
    const rim=new THREE.DirectionalLight(0xffe0b8,.5);rim.position.set(-1,3,-4);s.add(rim);
    this.ground=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.ShadowMaterial({opacity:this.o.ground}));this.ground.rotation.x=-Math.PI/2;this.ground.receiveShadow=true;s.add(this.ground);
    this.pivot=new THREE.Group();s.add(this.pivot);
    this.yaw=this.o.yaw;this.pitch=this.o.pitch;this.zoom=1;this.target=new THREE.Vector3(0,.45,0);this.dist=4;
    this.open=0;this.openT=0;this.ex=0;this.exT=0;this.visible=true;this.dragging=false;this.lastT=performance.now();this.spinVel=0;
    if(this.o.interactive)this.bindPointer();
    new ResizeObserver(()=>this.resize()).observe(el);this.resize();
    new IntersectionObserver(e=>{this.visible=e[0].isIntersecting},{rootMargin:'100px'}).observe(el);
    STAGES.push(this);
  }
  bindPointer(){
    const c=this.renderer.domElement;const pts=new Map();let pinch0=0,zoom0=1;
    c.style.touchAction='pan-y';
    c.addEventListener('pointerdown',e=>{pts.set(e.pointerId,e);c.setPointerCapture(e.pointerId);this.dragging=true;this.spinVel=0;this.onInteract&&this.onInteract();
      if(pts.size===2){const[a,b]=[...pts.values()];pinch0=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);zoom0=this.zoom}});
    c.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId);pts.set(e.pointerId,e);
      if(pts.size===2){const[a,b]=[...pts.values()];const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);this.zoom=Math.min(1.8,Math.max(.55,zoom0*pinch0/d));return}
      const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;this.yaw-=dx*.009;if(this.o.yawMin!=null)this.yaw=Math.min(this.o.yawMax,Math.max(this.o.yawMin,this.yaw));this.spinVel=-dx*.009;this.pitch=Math.min(this.o.maxPitch||1.25,Math.max(.05,this.pitch+dy*.006))});
    const up=e=>{pts.delete(e.pointerId);if(!pts.size)this.dragging=false};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
    c.addEventListener('wheel',e=>{if(!this.o.wheel)return;e.preventDefault();this.zoom=Math.min(1.8,Math.max(.55,this.zoom*(1+e.deltaY*.001)))},{passive:false});
    c.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')this.yaw+=.2;if(e.key==='ArrowRight')this.yaw-=.2});c.tabIndex=0;
  }
  resize(){const w=this.el.clientWidth||1,h=this.el.clientHeight||1;this.renderer.setSize(w,h,false);this.cam.aspect=w/h;const sh=this.o.shift&&w>900?this.o.shift:0;if(sh)this.cam.setViewOffset(w,h,-w*sh,0,w,h);else this.cam.clearViewOffset();this.cam.updateProjectionMatrix();this.frame()}
  setModel(m){
    if(this.model){this.pivot.remove(this.model)}
    this.model=m;this.fr=null;this.pivot.add(m);m.userData.apply(0,0);
    this.frame();m.userData.apply(this.open,this.ex);
  }
  frame(){
    if(!this.model)return;if(!this.fr){const box=new THREE.Box3().setFromObject(this.model);const size=box.getSize(new THREE.Vector3());const c=box.getCenter(new THREE.Vector3());this.fr={rad:size.length()/2,cy:c.y,cz:c.z}}
    const rad=this.fr.rad*((this.o.mfit&&this.el.clientWidth<700)?this.o.mfit:1);if(!this.o.lockTarget)this.target.set(0,this.fr.cy*.85,this.fr.cz*.2);
    const fov=this.cam.fov*Math.PI/180;const fitH=rad/Math.sin(fov/2);const fitW=fitH/Math.min(1,this.cam.aspect);this.dist=Math.max(fitH,fitW)*1.12*this.o.fit;
  }
  tick(t){
    const dt=Math.min(.05,(t-this.lastT)/1000);this.lastT=t;
    if(this.o.sway&&!this.dragging&&this.o.auto){this.swayT=(this.swayT||0)+dt;this.yaw+=((this.o.yaw+Math.sin(this.swayT*.22)*this.o.sway)-this.yaw)*Math.min(1,dt*1.5)}
    else if(!this.dragging){if(this.o.auto)this.yaw+=dt*this.o.speed*(this.o.dir||1);else if(Math.abs(this.spinVel)>.0005){this.yaw+=this.spinVel;this.spinVel*=.93}}
    this.open+=(this.openT-this.open)*Math.min(1,dt*4);this.ex+=(this.exT-this.ex)*Math.min(1,dt*3.5);
    if(this.model)this.model.userData.apply(this.open,this.ex);
    const d=this.dist*this.zoom*(1+this.ex*.25+this.open*.22);const cp=Math.cos(this.pitch);
    this.cam.position.set(this.target.x+Math.sin(this.yaw)*cp*d,this.target.y+Math.sin(this.pitch)*d,this.target.z+Math.cos(this.yaw)*cp*d);
    this.cam.lookAt(this.target.x,this.target.y+this.ex*.25,this.target.z);
    if(this.onTick)this.onTick();
    this.renderer.render(this.scene,this.cam);
  }
  get degrees(){return Math.round(((-this.yaw*180/Math.PI)%360+360)%360)}
}
function loop(t){for(const s of STAGES)if(s.visible&&!s.paused)s.tick(t);requestAnimationFrame(loop)}

/* thumbnails for products without photos */
let thumbStage;const thumbCache={};
function renderThumb(p){
  if(thumbCache[p.i])return thumbCache[p.i];
  if(!thumbStage){const d=document.createElement('div');d.style.cssText='position:fixed;left:-9999px;top:0;width:520px;height:520px';document.body.appendChild(d);thumbStage=new Stage(d,{auto:false,interactive:false,preserve:true,yaw:-.75,pitch:.42,fit:.95});thumbStage.paused=true;}
  thumbStage.setModel(modelFor(p,{size:sizesFor(p)[2]||sizesFor(p)[0],color:guessColor(p)}));thumbStage.lastT=performance.now();thumbStage.tick(performance.now());
  return thumbCache[p.i]=thumbStage.renderer.domElement.toDataURL('image/png');
}


function plankTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');for(let i=0;i<8;i++){const h=24+Math.random()*10;x.fillStyle=`hsl(30,${28+Math.random()*10}%,${52+Math.random()*8}%)`;x.fillRect(0,i*64,512,64);for(let k=0;k<40;k++){x.strokeStyle=`rgba(80,50,30,${Math.random()*.12})`;x.beginPath();const y=i*64+Math.random()*64;x.moveTo(0,y);x.bezierCurveTo(170,y+4,340,y-4,512,y+2);x.stroke()}x.fillStyle='#0002';x.fillRect(0,i*64,512,1.5);x.fillRect((i*137)%512,i*64,1.5,64)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}

/* hero bedroom set (walls, floor, rug, side tables), stays out of AR exports */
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

function initShowroom(){
  const el=$('#roomCanvas');const r=new THREE.WebGLRenderer({antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(r.domElement);
  const sc=new THREE.Scene();sc.environment=makeEnv(r);sc.background=lin('#e8dccd');sc.fog=new THREE.Fog(0xe8dccd,9,18);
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
  const picks=[['ottoman','Plush Steel','diamond'],['wingback','Teddy Cream','diamond'],['sleigh','Plush Marine','diamond'],['ambassador','Maurice Charcoal','diamond']];
  const spots=[[0,-1,0],[1,0,-Math.PI/2],[-1,0,Math.PI/2],[0,1,Math.PI]];
  const hots=[];
  picks.forEach(([t,c,st],k)=>{
    if(k===3)return; // window wall stays clear
    const m=buildModel(t,{color:FABRICS[c],fabric:c,size:'King',style:st});m.userData.apply(0,0);
    const g=new THREE.Group();g.add(m);const L=m.userData.L;m.position.z=-S/2+L/2+.22;
    const rug=M(new THREE.BoxGeometry(2.6,.01,2.2),fabric(k%2?'#d8c9b4':'#b7a58e',.98),0,.005,-S/2+L*.75+.2);rug.castShadow=false;g.add(rug);
    for(const sx of[-1,1]){const ns=M(rbox(.5,.5,.42,.03),solid('#7a5a3e',.55),sx*1.25,.25,-S/2+.45);g.add(ns);const lb=M(new THREE.CylinderGeometry(.06,.09,.32,16),solid('#cdbfae',.4),sx*1.25,.66,-S/2+.45);g.add(lb);const sh=M(new THREE.CylinderGeometry(.13,.17,.2,20,1,true),new THREE.MeshStandardMaterial({color:lin('#fbf3e6'),emissive:lin('#f2d7aa'),emissiveIntensity:.5,side:THREE.DoubleSide}),sx*1.25,.92,-S/2+.45);g.add(sh)}
    const[dx,dz,ry]=spots[k];g.rotation.y=-ry;sc.add(g);
    const prod=CATALOG.find(p=>p.t===t&&p.im.length&&/bed/i.test(p.n))||CATALOG.find(p=>p.t===t);
    const pos=new THREE.Vector3(0,1.25,-S/2+1.2).applyAxisAngle(new THREE.Vector3(0,1,0),-ry);
    hots.push({pos,p:prod});
  });
  const hostEl=$('#hots');hostEl.innerHTML=hots.map((h,i)=>`<a class="hot" href="${purl(h.p)}" data-h="${i}"><i>+</i><span>${h.p.n} · ${money(h.p.p)}</span></a>`).join('');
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


/* ---------- real product models (GLB from the live store) ---------- */
function hexRGB(h){const c=new THREE.Color(h);return[c.r*255,c.g*255,c.b*255]}
/* Recolour only the upholstery: pixels whose colour matches the bed's own fabric (ref), not the white/grey bedding */
function recolourCanvas(src,col,ref){
  const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(src,0,0);
  const im=x.getImageData(0,0,w,h),d=im.data;const lum=(r,g,b)=>(.299*r+.587*g+.114*b)/255;
  const chroma=(r,g,b)=>{const s=r+g+b+1;return[r/s,g/s]};
  // reference fabric colour: given (from the product photo) or the most common saturated colour in the texture
  const sat=(r,g,b)=>{const mx=Math.max(r,g,b);return mx?(mx-Math.min(r,g,b))/mx:0};
  // fabric = most common colour in the texture, ignoring near-white bedding
  const bins={};for(let i=0;i<d.length;i+=32){const r=d[i],g=d[i+1],b=d[i+2];if(lum(r,g,b)>.86&&sat(r,g,b)<.16)continue;const k=(r>>5)+','+(g>>5)+','+(b>>5);bins[k]=(bins[k]||0)+1}
  const top=Object.entries(bins).sort((a,b)=>b[1]-a[1])[0];const R=top?top[0].split(',').map(v=>(+v<<5)+16):(ref||[128,128,128]);
  // refine: average texture pixels close to the reference
  const rc=chroma(...R),rl=lum(...R);let sr=0,sg=0,sb=0,n=0;
  const close=(r,g,b,cl,lo,hi)=>{const L=lum(r,g,b);if(L<lo||L>hi)return false;const q=chroma(r,g,b);return Math.hypot(q[0]-cl[0],q[1]-cl[1])<.065};
  for(let i=0;i<d.length;i+=16){const r=d[i],g=d[i+1],b=d[i+2];if(close(r,g,b,rc,rl*.25,sat(...R)<.14?Math.min(.85,rl*1.35+.05):Math.min(.97,rl*1.8+.08))){sr+=r;sg+=g;sb+=b;n++}}
  const F=n?[sr/n,sg/n,sb/n]:R,fc=chroma(...F),fl=Math.max(.04,lum(...F)),neutral=(Math.max(...F)-Math.min(...F))/(Math.max(...F)+1)<.12;
  const lo=fl*.22,hi=neutral?Math.min(.9,fl*1.45+.05):Math.min(.97,fl*1.9+.1);
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(!close(r,g,b,fc,lo,hi))continue;const k=Math.min(1.3,lum(r,g,b)/fl)*.92;d[i]=Math.min(255,col[0]*k);d[i+1]=Math.min(255,col[1]*k);d[i+2]=Math.min(255,col[2]*k)}
  x.putImageData(im,0,0);return c;
}
const glbCache={};
function loadGLB(url){
  if(!glbCache[url])glbCache[url]=new Promise((res,rej)=>{const l=new THREE.GLTFLoader();const dr=new THREE.DRACOLoader();dr.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');l.setDRACOLoader(dr);
    l.load(url,async g=>{let m0=null;try{m0=await g.parser.getDependency('material',0)}catch(e){}res({scene:g.scene,m0})},undefined,rej)});
  return glbCache[url].then(cloneGLB);
}
/* Wrap a loaded scene: floor at y=0, centred; tint() recolours the fabric */
function cloneGLB(g){
  const src=g.scene.clone(true);const holder=new THREE.Group();
  const mats=new Map();src.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;const k=o.material;if(!mats.has(k))mats.set(k,k.clone());o.material=mats.get(k);o.material.envMapIntensity=.85}});
  const fabricMat=g.m0?mats.get(g.m0):null;
  const box=new THREE.Box3().setFromObject(src),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
  let s=1;if(size.x<.6||size.x>2.6)s=1.6/size.x;src.scale.setScalar(s);src.position.set(-c.x*s,-box.min.y*s,-c.z*s);holder.add(src);
  const orig=fabricMat&&fabricMat.map?fabricMat.map:null;
  holder.userData={parts:[],lid:null,W:size.x*s,L:size.z*s,glb:true,apply(){},tint(hex,ref){if(!orig||!fabricMat)return;
    if(!hex){fabricMat.map=orig;fabricMat.needsUpdate=true;return}
    const cv=recolourCanvas(orig.image,hexRGB(hex),ref?hexRGB(ref):null);const t=new THREE.CanvasTexture(cv);t.flipY=orig.flipY;t.encoding=orig.encoding;t.wrapS=orig.wrapS;t.wrapT=orig.wrapT;fabricMat.map=t;fabricMat.needsUpdate=true}};
  return holder;
}
