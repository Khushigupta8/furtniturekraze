(function(){
  if (typeof BB3D === 'undefined' || !BB3D.model) return;

  // Draco decoder: the copy bundled with the plugin, or Google's official one as a backup.
  // model-viewer reads self.ModelViewerElement (a plain config object) when a viewer is created,
  // and caches the decoder for the whole page — so the choice is made BEFORE the first load.
  var GSTATIC_DRACO = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';
  function applyDecoderConfig(loc){
    try {
      var cfg = window.ModelViewerElement;
      if(!cfg || typeof cfg !== 'object'){ cfg = window.ModelViewerElement = {}; }
      cfg.dracoDecoderLocation = loc;
    } catch(e){}
  }
  applyDecoderConfig(BB3D.draco || GSTATIC_DRACO);

  // Check (with a normal GET) that the bundled decoder is reachable; otherwise use Google's.
  var decoderChoice = null;
  function pickDecoder(){
    if(decoderChoice) return decoderChoice;
    if(!BB3D.draco || !window.fetch || !window.Promise){ decoderChoice = Promise.resolve(BB3D.draco || GSTATIC_DRACO); return decoderChoice; }
    var check = fetch(BB3D.draco + 'draco_wasm_wrapper.js', { cache:'force-cache' })
      .then(function(r){ return r.ok ? BB3D.draco : GSTATIC_DRACO; })
      .catch(function(){ return GSTATIC_DRACO; });
    var timeout = new Promise(function(res){ setTimeout(function(){ res(GSTATIC_DRACO); }, 8000); });
    decoderChoice = Promise.race([check, timeout]);
    return decoderChoice;
  }

  // Backup CDN for the 3D library itself, in case the primary one is slow or blocked.
  function ensureModelViewer(){
    if (window.customElements && customElements.get('model-viewer')) return;
    if (document.getElementById('bb3d-mv-fallback')) return;
    var s = document.createElement('script');
    s.type = 'module'; s.id = 'bb3d-mv-fallback';
    s.src = 'https://unpkg.com/@google/model-viewer@3.5.0/dist/model-viewer.min.js';
    document.head.appendChild(s);
  }

  function ready(fn){ if(document.readyState!=='loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  var ICON_SPIN = '<svg class="bb3d-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v5h-5"/></svg>';
  var ICON_DRAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 9 9"/><path d="M21 3v6h-6"/></svg>';
  var ICON_3D   = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/></svg>';

  ready(function(){
    var gallery = document.querySelector('.woocommerce-product-gallery');
    if(!gallery) return;
    var stage = gallery.querySelector('.wd-gallery-images') || gallery;
    if(stage.querySelector('.bb3d-overlay')) return; // already added
    if(getComputedStyle(stage).position === 'static'){ stage.style.position='relative'; }

    // ---------- overlay ----------
    var overlay = document.createElement('div');
    overlay.className = 'bb3d-overlay';
    overlay.setAttribute('aria-hidden','true');
    overlay.innerHTML =
      '<div class="bb3d-loader" role="status" aria-live="polite">' +
        '<div class="bb3d-loader-ring"></div>' +
        '<div class="bb3d-loader-text">Loading 3D view<span class="bb3d-pct"></span></div>' +
        '<div class="bb3d-loader-bar"><i></i></div>' +
      '</div>' +
      '<div class="bb3d-fail" hidden><div class="bb3d-fail-msg">The 3D view didn&rsquo;t load.</div><button type="button" class="bb3d-retry">Try again</button></div>' +
      '<button type="button" class="bb3d-close" aria-label="Close 3D view">&times;</button>' +
      '<div class="bb3d-hint gone">'+ICON_DRAG+'Drag to rotate &middot; scroll to zoom</div>' +
      '<button type="button" class="bb3d-spin on" aria-pressed="true" hidden>'+ICON_SPIN+'<span>Auto-spin</span></button>';
    stage.appendChild(overlay);

    var loader  = overlay.querySelector('.bb3d-loader');
    var pctEl   = overlay.querySelector('.bb3d-pct');
    var barEl   = overlay.querySelector('.bb3d-loader-bar i');
    var failEl  = overlay.querySelector('.bb3d-fail');
    var hint    = overlay.querySelector('.bb3d-hint');
    var spinBtn = overlay.querySelector('.bb3d-spin');
    var mv = null, hintTimer = null, auto = true, isOpen = false, loaded = false;
    var lastActivity = 0, watchdog = null, failed = false, building = false, decoderLoc = null;

    function setSpin(on){
      auto = on;
      if(mv){
        if(on){ mv.setAttribute('auto-rotate',''); mv.setAttribute('auto-rotate-delay','0'); }
        else  { mv.removeAttribute('auto-rotate'); }
      }
      spinBtn.classList.toggle('on', on);
      spinBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    function showHint(){
      if(!hint) return;
      hint.classList.remove('gone'); clearTimeout(hintTimer);
      hintTimer = setTimeout(function(){ hint.classList.add('gone'); }, 4500);
    }
    function stopWatchdog(){ if(watchdog){ clearInterval(watchdog); watchdog = null; } }
    function onLoaded(){
      loaded = true; failed = false;
      stopWatchdog();
      loader.classList.add('done');
      failEl.hidden = true;
      spinBtn.hidden = false;
      if(isOpen) showHint();
    }
    function showFail(){
      if(loaded) return;
      failed = true;
      stopWatchdog();
      loader.classList.add('done');
      failEl.hidden = false;
      spinBtn.hidden = true;
    }
    function onError(){ if(!loaded) showFail(); }
    function destroyViewer(){
      if(mv && mv.parentNode){ mv.parentNode.removeChild(mv); }
      mv = null;
    }
    function rebuild(){
      destroyViewer();
      loaded = false; failed = false;
      loader.classList.remove('done');
      failEl.hidden = true;
      pctEl.textContent = ''; barEl.style.width = '0%';
      startViewer();
    }
    overlay.querySelector('.bb3d-retry').addEventListener('click', function(ev){
      ev.preventDefault(); ev.stopPropagation();
      rebuild();
    });

    function buildViewer(){
      if(mv) return mv;
      applyDecoderConfig(decoderLoc || BB3D.draco || GSTATIC_DRACO);
      mv = document.createElement('model-viewer');
      mv.setAttribute('alt', (BB3D.name||'Bed') + ' 3D model');
      mv.setAttribute('camera-controls','');
      mv.setAttribute('touch-action','pan-y');
      mv.setAttribute('interaction-prompt','none');
      mv.setAttribute('shadow-intensity','1.05');
      mv.setAttribute('shadow-softness','0.9');
      mv.setAttribute('exposure','1.0');
      mv.setAttribute('camera-orbit','38deg 74deg auto');
      mv.setAttribute('min-camera-orbit','auto 0deg auto');
      mv.setAttribute('max-camera-orbit','auto 115deg auto');
      mv.setAttribute('auto-rotate','');
      mv.setAttribute('auto-rotate-delay','0');
      mv.setAttribute('rotation-per-second','24deg');
      mv.setAttribute('ar','');
      mv.setAttribute('ar-modes','webxr scene-viewer quick-look');
      var thisMv = mv;
      mv.addEventListener('progress', function(e){
        if(thisMv !== mv) return;
        lastActivity = Date.now();
        var p = Math.round(((e.detail && e.detail.totalProgress) || 0) * 100);
        pctEl.textContent = p ? ' ' + p + '%' : '';
        barEl.style.width = p + '%';
      });
      mv.addEventListener('load', function(){ if(thisMv === mv) onLoaded(); });
      mv.addEventListener('error', function(){ if(thisMv === mv) onError(); });
      mv.addEventListener('camera-change', function(e){
        if(e.detail && e.detail.source === 'user-interaction'){
          if(hint) hint.classList.add('gone');
          if(auto) setSpin(false);
        }
      });
      overlay.insertBefore(mv, overlay.firstChild);
      mv.setAttribute('src', BB3D.model);   // set src last so listeners catch every event

      // Watchdog: only give up if loading makes NO progress for a long time
      // (slow mobile connections are fine as long as bytes keep arriving).
      lastActivity = Date.now();
      var started = Date.now();
      stopWatchdog();
      watchdog = setInterval(function(){
        if(loaded || failed){ stopWatchdog(); return; }
        if(mv && mv.loaded){ onLoaded(); return; }
        // 3D library still not registered after 10s → pull it from the backup CDN.
        if(Date.now() - started > 10000) ensureModelViewer();
        if(!isOpen){ lastActivity = Date.now(); return; }   // don't count time while hidden
        if(Date.now() - lastActivity > 45000){ onError(); }
      }, 3000);
      return mv;
    }

    // Pick the decoder once, then create the viewer.
    function startViewer(){
      if(mv || building) return;
      if(decoderLoc){ buildViewer(); return; }
      building = true;
      lastActivity = Date.now();
      pickDecoder().then(function(loc){
        decoderLoc = loc; building = false;
        buildViewer();
      });
    }

    function open(){
      startViewer();
      isOpen = true;
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden','false');
      gallery.classList.add('bb3d-is-open');
      if(thumb) thumb.classList.add('bb3d-thumb-on');
      if(loaded) showHint();
    }
    function close(){
      if(!isOpen) return;
      isOpen = false;
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden','true');
      gallery.classList.remove('bb3d-is-open');
      if(thumb) thumb.classList.remove('bb3d-thumb-on');
    }

    overlay.querySelector('.bb3d-close').addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); close(); });
    spinBtn.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); setSpin(!auto); });
    document.addEventListener('keydown', function(ev){ if(ev.key === 'Escape') close(); });

    // ---------- badge on the main image ----------
    var badge = document.createElement('button');
    badge.type = 'button'; badge.className = 'bb3d-badge';
    badge.innerHTML = ICON_3D + '<span class="bb3d-360">360&deg;</span>&nbsp;View in 3D';
    badge.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); open(); });
    stage.appendChild(badge);

    // ---------- 360 thumbnail in the WoodMart thumb strip ----------
    var thumb = null;
    var thumbWrap = gallery.querySelector('.wd-gallery-thumb .wd-carousel-wrap');
    if(thumbWrap){
      var sample = thumbWrap.querySelector('.wd-carousel-item');
      thumb = document.createElement(sample ? sample.tagName : 'div');
      thumb.className = 'wd-carousel-item bb3d-thumb';
      thumb.setAttribute('role','button');
      thumb.setAttribute('tabindex','0');
      thumb.setAttribute('aria-label','View this bed in 360 degree 3D');
      thumb.innerHTML = '<img src="'+BB3D.poster+'" alt="" onerror="this.style.visibility=\'hidden\'"><span class="bb3d-chip"><b>360&deg;</b> 3D</span>';
      var openFromThumb = function(ev){ ev.preventDefault(); ev.stopPropagation(); open(); };
      thumb.addEventListener('click', openFromThumb, true);
      thumb.addEventListener('keydown', function(ev){ if(ev.key==='Enter'||ev.key===' ') openFromThumb(ev); });
      thumbWrap.appendChild(thumb);
    }

    // ---------- any normal gallery navigation closes 3D so the chosen image is in front ----------
    gallery.addEventListener('click', function(ev){
      if(!isOpen) return;
      var t = ev.target;
      if(t.closest('.bb3d-thumb') || t.closest('.bb3d-overlay') || t.closest('.bb3d-badge')) return;
      // main-image arrows, or a real thumbnail
      if(t.closest('.wd-gallery-images .wd-btn-arrow') ||
         t.closest('.wd-gallery-thumb .wd-carousel-item')){
        close();
      }
    }, true);

    // swipes / keyboard / any other way the main slide changes
    var mainSlides = stage.querySelectorAll('.wd-carousel-item');
    if(window.MutationObserver && mainSlides.length){
      var mo = new MutationObserver(function(muts){
        if(!isOpen) return;
        for(var i=0;i<muts.length;i++){
          var el = muts[i].target;
          if(el.classList && el.classList.contains('wd-active') && !(muts[i].oldValue||'').match(/\bwd-active\b/)){
            close(); break;
          }
        }
      });
      for(var s=0;s<mainSlides.length;s++){
        mo.observe(mainSlides[s], { attributes:true, attributeFilter:['class'], attributeOldValue:true });
      }
    }
  });
})();
