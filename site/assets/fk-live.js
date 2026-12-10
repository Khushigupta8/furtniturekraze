/* FurnitureKraze live data: applies what the admin panel saves (products, prices, photos, hidden items,
   announcement bar, reviews) on top of the built-in catalogue, then starts the page scripts.
   Order on every page: fk-data.js (built-in catalogue) -> fk-live.js -> scripts listed in data-load. */
(function () {
  var me = document.currentScript;
  var ROOT_ = window.ROOT || '';
  var LOAD = (me && me.dataset.load ? me.dataset.load : 'fk-engine.js fk-ui.js').split(/\s+/).filter(Boolean);
  var SB_URL = 'https://ctjyzqxsdtmnydxbfqqr.supabase.co', SB_KEY = 'sb_publishable_Xi_trCmBrzPx1Y8F7T47KQ_m2wIupjH';
  var CACHE_KEY = 'fk-live-v1', FRESH_MS = 20000, TIMEOUT_MS = 3500;

  function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY)) } catch (e) { return null } }
  function writeCache(d) { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: d })) } catch (e) {} }
  function withTimeout(pr, ms) { return Promise.race([pr, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')) }, ms) })]) }
  function getJSON(r) { if (!r.ok) throw new Error(r.status); return r.json() }
  function fetchLive() {
    // edge-cached copy on Vercel first, then Supabase directly (local preview, or if the edge function is down)
    return withTimeout(fetch(ROOT_ + 'api/storefront').then(getJSON), TIMEOUT_MS).then(function (d) {
      if (!d || !d.products) throw new Error('bad');
      return d;
    }).catch(function () {
      return withTimeout(fetch(SB_URL + '/rest/v1/rpc/storefront', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' }).then(getJSON), TIMEOUT_MS);
    });
  }

  var TL = {divan:'Divan Bed',ottoman:'Ottoman Bed',upholstered:'Upholstered Bed',ambassador:'Ambassador Bed',wingback:'Wingback Bed',sleigh:'Sleigh Bed',mattress:'Mattress',box:'Ottoman Storage Box',pet:'Pet Divan Bed',headboard:'Headboard',protector:'Bed Care',pillow:'Pillow'};
  var CATP = {divan:['divan-beds.html','Divan Beds'],ottoman:['ottoman-beds.html','Ottoman Beds'],upholstered:['upholstered-beds.html','Upholstered Beds'],ambassador:['upholstered-beds.html','Upholstered Beds'],wingback:['wingback-beds.html','Wingback Beds'],sleigh:['sleigh-beds.html','Sleigh Beds'],mattress:['mattresses.html','Mattresses'],box:['storage-boxes.html','Storage Boxes'],pet:['pet-beds.html','Pet Beds'],headboard:['headboards.html','Headboards'],protector:['bed-care.html','Bed Care'],pillow:['bed-care.html','Bed Care']};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var abs = function (u) { return /^https?:/.test(u) ? u : /^assets\//.test(u) ? ROOT_ + u : IMG_BASE + u };

  function merge(d) {
    if (!d || typeof CATALOG === 'undefined') return;
    var hidden = {}; (d.hidden || []).forEach(function (id) { hidden[id] = 1 });
    for (var i = CATALOG.length - 1; i >= 0; i--) if (hidden[CATALOG[i].i]) CATALOG.splice(i, 1);
    var byId = {}; CATALOG.forEach(function (p) { byId[p.i] = p });
    var fresh = [];
    (d.products || []).forEach(function (r) {
      var p = byId[r.i];
      if (!p) { p = { i: r.i, s: r.s, im: [], lc: 0, f: [], a: {}, hi: 0, dyn: true }; fresh.push(p) }
      p._p0 = p._p0 != null ? p._p0 : p.p; p._t0 = p._t0 || p.t; p._d0 = p._d0 != null ? p._d0 : p.d; p._im0 = p._im0 || p.im;
      p.n = r.n; p.t = r.t; p.c = r.c || p.c || ''; p.p = +r.p || 0; p.r = r.r != null ? +r.r : 0; p.d = r.d || '';
      if (r.hi != null) p.hi = +r.hi;
      if (r.im) { p.im = r.im.slice(); p.lc = 0; p.f = []; p.imx = 1 }
      if (r.a) p.a = JSON.parse(JSON.stringify(r.a));
      if (r.g) p.g = r.g;
      if (!p.s) p.s = r.s;
    });
    // newest admin-added products lead the shop
    for (var k = fresh.length - 1; k >= 0; k--) CATALOG.unshift(fresh[k]);
    window.FK_SETTINGS = d.settings || {};
    window.FK_REVIEWS = d.reviews || [];
  }

  /* product pages: the HTML was generated from the built-in catalogue, so refresh the parts the admin can change */
  function productPage() {
    var b = document.body; if (b.dataset.page !== 'product') return;
    if (!b.dataset.slug) { var q = new URLSearchParams(location.search).get('s'); if (q) b.dataset.slug = q }
    var p = CATALOG.find(function (x) { return x.s === b.dataset.slug });
    var main = document.querySelector('.product-page');
    if (!p) {
      if (main) main.innerHTML = '<div style="padding:80px 0;text-align:center;display:grid;gap:14px;justify-items:center"><h1 style="font-size:clamp(2rem,5vw,3rem)">This product is no longer available</h1><p style="color:var(--ink-2)">It may have sold out or been replaced. Have a look at the rest of the collection.</p><a class="btn" href="' + ROOT_ + 'shop.html">Shop all beds</a></div>';
      document.querySelectorAll('.p-more,.sticky-buy').forEach(function (e) { e.remove() });
      document.title = 'Product unavailable | FurnitureKraze';
      return;
    }
    document.title = p.n + ' | FurnitureKraze';
    var set = function (sel, fn) { var e = document.querySelector(sel); if (e) fn(e) };
    set('#pName', function (e) { e.textContent = p.n });
    set('.crumbs [aria-current]', function (e) { e.textContent = p.n });
    set('.sticky-buy b', function (e) { e.textContent = p.n });
    set('#mImg', function (e) { e.alt = p.n });
    if (p.dyn || p.t !== p._t0) {
      var cp = CATP[p.t] || ['shop.html', 'Shop'];
      set('.p-info .eyebrow', function (e) { e.textContent = TL[p.t] || '' });
      set('.crumbs a:nth-of-type(2)', function (e) { e.href = ROOT_ + cp[0]; e.textContent = cp[1] });
      set('#relH', function (e) { var a = e.parentElement.querySelector('.link-arrow'); if (a) { a.href = ROOT_ + cp[0]; a.firstChild.textContent = 'All ' + cp[1].toLowerCase() + ' ' } });
    }
    if (p.dyn || p.d !== p._d0) {
      var short = p.d.replace(/\s+/g, ' ').trim();
      set('.m-desc', function (e) { e.textContent = short.length > 180 ? short.slice(0, 177).replace(/\s+\S*$/, '') + '…' : short });
      set('.p-desc', function (e) { e.innerHTML = p.d.split(/\n+/).filter(function (x) { return x.trim() }).map(function (x) { return '<p>' + esc(x.trim()) + '</p>' }).join('') || '<p></p>' });
      set('meta[name="description"]', function (e) { e.setAttribute('content', short.slice(0, 155)) });
    }
    if (p.dyn || p.imx) {
      var ims = p.im.map(abs);
      set('#mImg', function (e) { if (ims[0]) e.src = ims[0]; else e.removeAttribute('src') });
      set('#thumbs', function (e) { e.innerHTML = ims.length > 1 ? ims.map(function (u, j) { return '<button data-i="' + j + '" aria-label="Photo ' + (j + 1) + '" aria-pressed="' + (j === 0) + '"><img src="' + esc(u) + '" alt="" loading="lazy" width="56" height="56"></button>' }).join('') : '' });
    }
    // the step-by-step configurator prices start from the base price: move it with the admin's price,
    // and drop the photo recolouring if the admin replaced the photo it was drawn for
    set('#pcfg', function (e) {
      try {
        var C = JSON.parse(e.textContent || '{}'), changed = false;
        if (C.bbc && p._p0 != null && p.p !== p._p0) { C.bbc.base = Math.round((+C.bbc.base + (p.p - p._p0)) * 100) / 100; changed = true }
        if (C.bbr && p.imx) { delete C.bbr; changed = true }
        if (changed) e.textContent = JSON.stringify(C);
      } catch (err) {}
    });
  }

  /* business details saved in the admin (Settings > Business details) fill the help page, footer and legal pages.
     [data-biz=key]      text set to the value (email/phone become links); keeps its own text if the value is empty
     [data-biz-if=a b]   starts hidden, shown when any of those values is filled in
     [data-biz-none=a b] shown only while all of those values are empty */
  function applyBiz() {
    var B = (window.FK_SETTINGS && FK_SETTINGS.business) || {};
    var has = function (k) { return typeof B[k] === 'string' && B[k].trim() !== '' };
    var keys = function (el, attr) { return el.getAttribute(attr).split(/\s+/).filter(Boolean) };
    document.querySelectorAll('[data-biz]').forEach(function (el) {
      var k = el.getAttribute('data-biz'); if (!has(k)) return; var v = B[k].trim();
      if (k === 'email') el.innerHTML = '<a href="mailto:' + esc(v) + '">' + esc(v) + '</a>';
      else if (k === 'phone') el.innerHTML = '<a href="tel:' + esc(v.replace(/[^+\d]/g, '')) + '">' + esc(v) + '</a>';
      else if (k === 'address') el.innerHTML = esc(v).replace(/\n/g, '<br>');
      else el.textContent = v;
    });
    document.querySelectorAll('[data-biz-if]').forEach(function (el) { el.hidden = !keys(el, 'data-biz-if').some(has) });
    document.querySelectorAll('[data-biz-none]').forEach(function (el) { el.hidden = keys(el, 'data-biz-none').some(has) });
  }

  function boot() {
    try { applyBiz() } catch (e) { console.warn('[fk-live]', e) }
    try { productPage() } catch (e) { console.warn('[fk-live]', e) }
    var i = 0;
    (function next() {
      if (i >= LOAD.length) return;
      var s = document.createElement('script'); s.src = ROOT_ + 'assets/' + LOAD[i++]; s.async = false;
      s.onload = s.onerror = next; document.body.appendChild(s);
    })();
  }

  var cached = readCache(), booted = false;
  // a product just added in the admin may be missing from a cached copy (browser or edge): ask the database itself
  function missingNewProduct(d) {
    var b = document.body; if (b.dataset.page !== 'product') return false;
    var s = b.dataset.slug || new URLSearchParams(location.search).get('s'); if (!s) return false;
    if (typeof CATALOG !== 'undefined' && CATALOG.some(function (x) { return x.s === s })) return false;
    return !(d && (d.products || []).some(function (x) { return x.s === s }));
  }
  function fetchDirect() {
    return withTimeout(fetch(SB_URL + '/rest/v1/rpc/storefront', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' }).then(getJSON), TIMEOUT_MS);
  }
  function apply(d) { if (booted) return; booted = true; try { merge(d) } catch (e) { console.warn('[fk-live]', e) } boot() }
  function go(d) {
    if (booted) return;
    if (!missingNewProduct(d)) return apply(d);
    fetchDirect().then(function (f) { writeCache(f); apply(f) }).catch(function () { apply(d) });
  }
  if (cached && cached.d && Date.now() - cached.t < FRESH_MS) {
    go(cached.d);
    fetchLive().then(writeCache).catch(function () {});
  } else {
    fetchLive().then(function (d) { writeCache(d); go(d) })
      .catch(function () { go(cached && cached.d) });   // offline / API down: last known data, else the built-in catalogue
  }
})();
