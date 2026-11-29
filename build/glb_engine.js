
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
