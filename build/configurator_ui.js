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
    if(next&&gid!=='material_colour'||next&&G[gid].control!=='swatches'){setTimeout(()=>{secs.forEach(s=>open(s,false));const ns=secs.find(s=>s.dataset.group===next.id);open(ns);const r=ns.getBoundingClientRect();if(r.top<80||r.bottom>innerHeight)ns.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})},260)}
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
