/* BB Fabric Recolour — product page (child-theme override of the plugin's front.js).
   Tap a fabric swatch → the first gallery photo shows that fabric instantly, and the page glides to the photo. */
(function () {
	'use strict';
	if (!window.BBR || !window.BBRecolour) return;

	var E = window.BBRecolour;
	var cfg = window.BBR;
	var ready = null, busy = 0, cache = {}, done = {};

	function q(sel, ctx) { return (ctx || document).querySelector(sel); }
	function qa(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

	function gallery() { return q('.woocommerce-product-gallery'); }
	function firstFigure() { return q('.woocommerce-product-gallery .wd-gallery-images .woocommerce-product-gallery__image') || q('.woocommerce-product-gallery__image'); }
	function mainImg() { var f = firstFigure(); return f ? q('img', f) : null; }
	function firstThumbImg() { return q('.woocommerce-product-gallery .wd-gallery-thumb .wd-carousel-item img'); }

	function swatchUrlFor(input) {
		var label = input.closest('label') || q('label[for="' + input.id + '"]');
		var img = label && q('.bbc__swatch img', label);
		if (!img) return null;
		// The engine works at ~320px internally, so the page's own swatch thumbnail is full quality for it.
		var src = img.currentSrc || img.getAttribute('src');
		return { key: src, name: ((q('.bbc__opt-label', label) || {}).textContent || '').trim() };
	}

	function loadSwatch(s) {
		if (!cache[s.key]) cache[s.key] = E.loadImage(s.key);
		return cache[s.key];
	}

	function init() {
		if (ready) return ready;
		ready = Promise.all([E.loadImage(cfg.image), E.loadImage(cfg.mask)]).then(function (r) {
			return E.prepare(r[0], r[1]);
		});
		return ready;
	}

	function badge(text) {
		var f = firstFigure(); if (!f) return;
		var b = q('.bbr-badge', f);
		if (!b) {
			b = document.createElement('div');
			b.className = 'bbr-badge';
			b.setAttribute('aria-live', 'polite');
			f.appendChild(b);
		}
		b.innerHTML = '<span class="bbr-dot"></span><span class="bbr-txt"></span>';
		q('.bbr-txt', b).textContent = text;
		b.classList.add('is-on');
	}

	function showFirstSlide() {
		var g = gallery(); if (!g) return;
		var sw = q('.wd-gallery-images .wd-carousel', g);
		if (sw && sw.swiper) { if (sw.swiper.activeIndex !== 0) sw.swiper.slideTo(0); return; }
		var thumbs = qa('.wd-gallery-thumb .wd-carousel-item', g);
		if (thumbs.length && !thumbs[0].classList.contains('wd-active')) {
			var y = window.scrollY;
			(q('img', thumbs[0]) || thumbs[0]).click();
			window.scrollTo(0, y);
		}
	}

	/** Bring the bed photo into view (smoothly) so the customer sees the new fabric. */
	function revealImage() {
		var f = firstFigure(); if (!f) return;
		var r = f.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
		var header = 0;
		qa('.whb-sticky-header, .whb-sticked, .wd-sticky-header, header.whb-header').forEach(function (h) {
			var hr = h.getBoundingClientRect(), cs = getComputedStyle(h);
			if ((cs.position === 'fixed' || cs.position === 'sticky') && hr.top <= 1 && hr.bottom > 0) header = Math.max(header, hr.bottom);
		});
		if (r.top >= header && r.bottom <= vh) return;
		var target = window.scrollY + r.top - header - 12;
		var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({ top: Math.max(0, target), behavior: reduce ? 'auto' : 'smooth' });
	}

	/* Instant display: paint the rendered canvas straight over the photo (no file-encoding wait). */
	function overlay() {
		var f = firstFigure(), m = mainImg(); if (!f || !m) return null;
		var c = q('canvas.bbr-live', f);
		if (!c) {
			c = document.createElement('canvas');
			c.className = 'bbr-live';
			c.setAttribute('aria-hidden', 'true');
			c.style.cssText = 'position:absolute;pointer-events:none;z-index:2;transition:opacity .18s ease;opacity:0;';
			var host = m.closest('a') || f;
			if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
			host.appendChild(c);
		}
		var hr = c.parentNode.getBoundingClientRect(), ir = m.getBoundingClientRect();
		c.style.left = (ir.left - hr.left) + 'px';
		c.style.top = (ir.top - hr.top) + 'px';
		c.style.width = ir.width + 'px';
		c.style.height = ir.height + 'px';
		return c;
	}
	function showCanvas(src) {
		var c = overlay(); if (!c) return;
		if (c.width !== src.width || c.height !== src.height) { c.width = src.width; c.height = src.height; }
		c.getContext('2d').drawImage(src, 0, 0);
		c.style.opacity = '1';
	}
	function hideCanvas() { var f = firstFigure(), c = f && q('canvas.bbr-live', f); if (c) c.style.opacity = '0'; }

	/* Swap the real <img> (zoom, lightbox, thumbnail) once the file is ready, then drop the overlay. */
	function setImage(url) {
		var m = mainImg(); if (!m) return;
		var a = m.closest('a'), t = firstThumbImg(), f = firstFigure();
		var probe = new Image();
		probe.onload = function () {
			m.removeAttribute('srcset'); m.removeAttribute('sizes');
			m.setAttribute('src', url);
			if (m.hasAttribute('data-src')) m.setAttribute('data-src', url);
			if (m.hasAttribute('data-large_image')) m.setAttribute('data-large_image', url);
			if (a) a.setAttribute('href', url);
			qa('img.zoomImg', f).forEach(function (z) { z.setAttribute('src', url); });
			if (t) { t.removeAttribute('srcset'); t.setAttribute('src', url); }
			requestAnimationFrame(function () { requestAnimationFrame(hideCanvas); });
		};
		probe.src = url;
	}

	function apply(input, jump) {
		var s = swatchUrlFor(input); if (!s) return;
		var my = ++busy;
		var f = firstFigure(); if (f) f.classList.add('bbr-working');
		if (jump) { showFirstSlide(); setTimeout(revealImage, 380); }
		if (done[s.key] && done[s.key].url) {
			showCanvas(done[s.key].canvas); setImage(done[s.key].url);
			badge('Preview: ' + s.name); if (f) f.classList.remove('bbr-working');
			return;
		}
		Promise.all([init(), loadSwatch(s)]).then(function (r) {
			if (my !== busy) return; // a newer tap is on its way
			var c = E.render(r[0], r[1]);
			showCanvas(c);                       // instant
			badge('Preview: ' + s.name);
			if (f) f.classList.remove('bbr-working');
			done[s.key] = { canvas: c, url: null };
			c.toBlob(function (blob) {           // background: real image for zoom / lightbox / thumbnail
				if (!blob) return;
				var url = URL.createObjectURL(blob);
				done[s.key].url = url;
				if (my === busy) setImage(url);
			}, 'image/jpeg', 0.92);
		}).catch(function () { if (f) f.classList.remove('bbr-working'); });
	}

	var sel = 'input[name="bbc[' + cfg.group + ']"]';

	document.addEventListener('change', function (e) {
		var t = e.target;
		if (t && t.matches && t.matches(sel) && t.checked) apply(t, true);
	});
	window.addEventListener('resize', function () { var f = firstFigure(); if (f && q('canvas.bbr-live', f)) overlay(); });

	function boot() {
		if (!mainImg()) return;
		var idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 1200); };
		idle(function () { init().catch(function () {}); });
		var checked = q(sel + ':checked');
		if (checked) apply(checked, false);
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
