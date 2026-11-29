/* Fabric photo recolour engine, same as the live store (bargainbedstore.com bb-fabric-engine.js) */
/*
 * BB Fabric Recolour, rendering engine (child-theme override: fast + colour-calibrated).
 *  1. Lighting comes from the original photo (folds, tufting, buttons, shadows).
 *  2. The swatch photo is flattened (its own uneven lighting removed) to get true colour + weave.
 *  3. The fabric is lit by step 1, then CALIBRATED so the bed's average displayed colour equals
 *     the swatch tile's, the colour customers compare against.
 */
(function (root) {
	'use strict';

	var MAX_W = 1400;
	var LUT = new Float32Array(256);           // sRGB byte -> linear
	for (var q = 0; q < 256; q++) {
		var c0 = q / 255;
		LUT[q] = c0 <= 0.04045 ? c0 / 12.92 : Math.pow((c0 + 0.055) / 1.055, 2.4);
	}
	// Plain linear -> sRGB byte, 0..1 in 8192 steps.
	var PURE_N = 8192, PURE = new Uint8ClampedArray(PURE_N + 1);
	for (var oi = 0; oi <= PURE_N; oi++) { var pv0 = oi / PURE_N; PURE[oi] = (pv0 <= 0.0031308 ? pv0 * 12.92 : 1.055 * Math.pow(pv0, 1 / 2.4) - 0.055) * 255 + 0.5; }
	function pure(v) { if (v <= 0) return 0; if (v >= 1) return 255; return PURE[(v * PURE_N) | 0]; }
	// Soft shoulder on brightness only, so bright folds keep the fabric's hue instead of washing to white.
	function shoulder(m) { return m > 0.8 ? 0.8 + 0.2 * (1 - Math.exp(-(m - 0.8) / 0.2)) : m; }

	function loadImage(url) {
		return new Promise(function (resolve, reject) {
			var img = new Image();
			img.crossOrigin = 'anonymous';
			img.decoding = 'async';
			img.onload = function () { resolve(img); };
			img.onerror = function () { reject(new Error('Could not load ' + url)); };
			img.src = url;
		});
	}

	function canvas(w, h) {
		var c = document.createElement('canvas');
		c.width = w; c.height = h;
		return c;
	}

	function boxBlur(src, w, h, r) {
		var tmp = new Float32Array(src.length), out = new Float32Array(src.length), x, y, acc, n = r * 2 + 1;
		for (y = 0; y < h; y++) {
			acc = 0;
			for (x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
			for (x = 0; x < w; x++) {
				tmp[y * w + x] = acc / n;
				acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
			}
		}
		for (x = 0; x < w; x++) {
			acc = 0;
			for (y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
			for (y = 0; y < h; y++) {
				out[y * w + x] = acc / n;
				acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
			}
		}
		return out;
	}
	function blur(src, w, h, r) { return boxBlur(boxBlur(boxBlur(src, w, h, r), w, h, r), w, h, r); }

	function prepare(photo, mask, opts) {
		opts = opts || {};
		var maxW = opts.maxWidth || MAX_W;
		var pw = photo.naturalWidth || photo.width, ph = photo.naturalHeight || photo.height;
		var scale = Math.min(1, maxW / pw);
		var w = Math.round(pw * scale), h = Math.round(ph * scale), n = w * h, i, j;

		var pc = canvas(w, h), px = pc.getContext('2d');
		px.drawImage(photo, 0, 0, w, h);
		var orig = px.getImageData(0, 0, w, h), d = orig.data;

		var mc = canvas(w, h), mx = mc.getContext('2d');
		mx.drawImage(mask, 0, 0, w, h);
		var md = mx.getImageData(0, 0, w, h).data;
		var hard = new Float32Array(n);
		for (i = 0, j = 0; i < n; i++, j += 4) hard[i] = (md[j + 3] / 255) * (md[j] / 255);
		var alpha = blur(hard, w, h, Math.max(1, Math.round(w / 1400)));

		var lum = new Float32Array(n), sumL = 0, sumA = 0;
		for (i = 0, j = 0; i < n; i++, j += 4) {
			var L = 0.2126 * LUT[d[j]] + 0.7152 * LUT[d[j + 1]] + 0.0722 * LUT[d[j + 2]];
			lum[i] = L;
			if (hard[i] > 0.5) { sumL += L; sumA++; }
		}
		var meanL = sumA ? sumL / sumA : 0.2;

		var shade = new Float32Array(n);
		for (i = 0; i < n; i++) {
			if (alpha[i] <= 0) continue;
			var s = lum[i] / (meanL || 0.01);
			shade[i] = s < 0.02 ? 0.02 : (s > 4 ? 4 : s);
		}
		return { w: w, h: h, orig: orig, alpha: alpha, shade: shade, coverage: sumA / n, fabricCache: {} };
	}

	function flattenSwatch(swatch) {
		var S = 320;
		var sw = swatch.naturalWidth || swatch.width, sh = swatch.naturalHeight || swatch.height;
		var side = Math.min(sw, sh) * 0.86;
		var c = canvas(S, S), cx = c.getContext('2d');
		cx.drawImage(swatch, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, S, S);
		var d = cx.getImageData(0, 0, S, S).data, n = S * S, i, j;

		var R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), L = new Float32Array(n);
		for (i = 0, j = 0; i < n; i++, j += 4) {
			R[i] = LUT[d[j]]; G[i] = LUT[d[j + 1]]; B[i] = LUT[d[j + 2]];
			L[i] = 0.2126 * R[i] + 0.7152 * G[i] + 0.0722 * B[i];
		}
		var HB = 1024, hist = new Uint32Array(HB);
		for (i = 0; i < n; i++) hist[Math.min(HB - 1, (L[i] * HB) | 0)]++;
		var acc = 0, loT = 0, hiT = 1, b;
		for (b = 0; b < HB; b++) { acc += hist[b]; if (acc >= n * 0.2) { loT = b / HB; break; } }
		acc = 0;
		for (b = 0; b < HB; b++) { acc += hist[b]; if (acc >= n * 0.8) { hiT = (b + 1) / HB; break; } }
		var mr = 0, mg = 0, mb = 0, cnt = 0;
		for (i = 0; i < n; i++) { if (L[i] >= loT && L[i] <= hiT) { mr += R[i]; mg += G[i]; mb += B[i]; cnt++; } }
		cnt = cnt || 1; mr /= cnt; mg /= cnt; mb /= cnt;
		// What customers compare against: the swatch tile's average colour as displayed.
		var tr = 0, tg = 0, tb = 0;
		for (i = 0, j = 0; i < n; i++, j += 4) { tr += d[j]; tg += d[j + 1]; tb += d[j + 2]; }
		var target = [tr / n, tg / n, tb / n];

		var light = blur(L, S, S, Math.round(S / 10));
		var mid = blur(L, S, S, 3), mult = new Float32Array(n), pv = 0;
		for (i = 0; i < n; i++) { var pp = mid[i] / (light[i] || 1e-4) - 1; pv += pp * pp; }
		var pstd = Math.sqrt(pv / n);
		var patterned = pstd > 0.1;
		// Plain fabrics: medium-scale variation in the swatch photo is folds/creases from photographing
		// it, not the fabric, so keep only a trace. Patterned fabrics (crushed velvet, marble) keep theirs.
		var pStrength = patterned ? Math.max(0.22, Math.min(0.6, 0.05 / (pstd || 1e-4))) : 0.1;
		for (i = 0; i < n; i++) {
			var pat = mid[i] / (light[i] || 1e-4);
			var fine = L[i] / (mid[i] || 1e-4);
			var m = (1 + (pat - 1) * pStrength) * (1 + (fine - 1) * 0.85);
			mult[i] = m < 0.3 ? 0.3 : (m > 2.2 ? 2.2 : m);
		}

		var tc = canvas(S, S), tx = tc.getContext('2d'), td = tx.createImageData(S, S);
		for (i = 0, j = 0; i < n; i++, j += 4) {
			var v = Math.round(mult[i] / 2.2 * 255);
			td.data[j] = td.data[j + 1] = td.data[j + 2] = v; td.data[j + 3] = 255;
		}
		tx.putImageData(td, 0, 0);
		return { tex: tc, mean: [mr, mg, mb], target: target, scaled: {}, cal: {}, scale: patterned ? 0.2 : 0.09 };
	}

	function scaledTile(fab, size) {
		if (fab.scaled[size]) return fab.scaled[size];
		var half = Math.max(8, Math.round(size / 2)), T = half * 2;
		var c = canvas(T, T), cx = c.getContext('2d');
		cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
		var src = fab.tex, s = src.width;
		while (s / 2 > half) {
			var t = canvas(Math.round(s / 2), Math.round(s / 2)), tt = t.getContext('2d');
			tt.imageSmoothingQuality = 'high'; tt.drawImage(src, 0, 0, t.width, t.height); src = t; s = t.width;
		}
		for (var r = 0; r < 2; r++) for (var q2 = 0; q2 < 2; q2++) {
			cx.save(); cx.translate(q2 ? T : 0, r ? T : 0); cx.scale(q2 ? -1 : 1, r ? -1 : 1);
			cx.drawImage(src, 0, 0, half, half); cx.restore();
		}
		var d = cx.getImageData(0, 0, T, T).data, out = new Float32Array(T * T);
		for (var i = 0, j = 0; i < out.length; i++, j += 4) out[i] = d[j] / 255 * 2.2;
		fab.scaled[size] = { m: out, T: T };
		return fab.scaled[size];
	}

	/* One pass over the fabric pixels. write=false only measures the average displayed colour. */
	function pass(state, M, T, base, o, write) {
		var w = state.w, n = w * state.h, alpha = state.alpha, shade = state.shade;
		var i, j, x = 0, y = 0, row = 0, sr = 0, sg = 0, sb = 0, cnt = 0;
		var r0 = base[0], g0 = base[1], b0 = base[2];
		for (i = 0, j = 0; i < n; i++, j += 4) {
			if (x === w) { x = 0; y++; row = (y % T) * T; }
			var a = alpha[i];
			if (a > 0.003) {
				var s = shade[i] * M[row + (x % T)];
				var R = r0 * s, G = g0 * s, B = b0 * s;
				var mx = R > G ? (R > B ? R : B) : (G > B ? G : B);
				if (mx > 0.8) { var k = shoulder(mx) / mx; R *= k; G *= k; B *= k; }
				var r = pure(R), g = pure(G), b = pure(B);
				if (write) {
					o[j]     = o[j]     + (r - o[j])     * a;
					o[j + 1] = o[j + 1] + (g - o[j + 1]) * a;
					o[j + 2] = o[j + 2] + (b - o[j + 2]) * a;
				} else if (a > 0.5 && (i & 3) === 0) { sr += r; sg += g; sb += b; cnt++; }
			}
			x++;
		}
		return cnt ? [sr / cnt, sg / cnt, sb / cnt] : null;
	}

	function render(state, swatch) {
		var key = swatch.src || swatch.currentSrc || '';
		var fab = state.fabricCache[key] || (state.fabricCache[key] = flattenSwatch(swatch));
		var w = state.w, h = state.h;
		var tile = scaledTile(fab, Math.max(16, Math.round(w * fab.scale)));
		var M = tile.m, T = tile.T;

		var base = fab.cal[w + 'x' + h];
		if (!base) {
			base = fab.mean.slice();
			for (var it = 0; it < 4; it++) {
				var got = pass(state, M, T, base, null, false); if (!got) break;
				var ok = true;
				for (var c = 0; c < 3; c++) {
					var want = LUT[Math.max(0, Math.min(255, Math.round(fab.target[c])))] || 1e-4;
					var have = LUT[Math.max(0, Math.min(255, Math.round(got[c])))] || 1e-4;
					var g = want / have; g = g < 0.4 ? 0.4 : (g > 2.5 ? 2.5 : g);
					if (Math.abs(fab.target[c] - got[c]) > 1.5) ok = false;
					base[c] *= g;
				}
				if (ok) break;
			}
			fab.cal[w + 'x' + h] = base;
		}
		var out = new ImageData(new Uint8ClampedArray(state.orig.data), w, h);
		pass(state, M, T, base, out.data, true);
		var cv = canvas(w, h);
		cv.getContext('2d').putImageData(out, 0, 0);
		return cv;
	}

	function measure(state, cv) {
		var d = cv.getContext('2d').getImageData(0, 0, state.w, state.h).data, a = state.alpha, s = [0, 0, 0], n = 0;
		for (var i = 0, j = 0; i < a.length; i++, j += 4) if (a[i] > 0.9) { s[0] += d[j]; s[1] += d[j + 1]; s[2] += d[j + 2]; n++; }
		return n ? s.map(function (v) { return Math.round(v / n); }) : null;
	}

	root.BBRecolour = { loadImage: loadImage, prepare: prepare, render: render, measure: measure, flatten: flattenSwatch, MAX_W: MAX_W };
})(window);
