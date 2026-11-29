/**
 * "Complete your bedroom": tabs, option matching, live price, one-click add.
 * The bed's chosen size is carried onto every add-on sold in that size.
 */
(function () {
	'use strict';

	var root = document.querySelector('[data-bbc-up]');
	if (!root) { return; }

	var L = (window.BBC_UPSELL && window.BBC_UPSELL.i18n) || {};
	var AJAX = window.BBC_UPSELL && window.BBC_UPSELL.ajax;
	var dataEl = root.querySelector('[data-bbc-up-data]');
	var CARDS = {};
	try { CARDS = JSON.parse(dataEl.textContent); } catch (e) { /* fall through: simple adds still work */ }

	/* ------------------------------------------------------------- tabs */
	var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-bbc-up-tab]'));

	function selectTab(tab, focus) {
		tabs.forEach(function (t) {
			var on = t === tab;
			t.setAttribute('aria-selected', on ? 'true' : 'false');
			t.tabIndex = on ? 0 : -1;
			var panel = document.getElementById(t.getAttribute('aria-controls'));
			if (panel) { panel.hidden = !on; }
		});
		if (focus) { tab.focus(); }
	}

	tabs.forEach(function (t, i) {
		t.addEventListener('click', function () { selectTab(t); });
		t.addEventListener('keydown', function (e) {
			var k = e.key, n = null;
			if (k === 'ArrowRight') { n = tabs[(i + 1) % tabs.length]; }
			if (k === 'ArrowLeft') { n = tabs[(i - 1 + tabs.length) % tabs.length]; }
			if (k === 'Home') { n = tabs[0]; }
			if (k === 'End') { n = tabs[tabs.length - 1]; }
			if (n) { e.preventDefault(); selectTab(n, true); }
		});
	});

	/* ---------------------------------------------------------- matching */
	function cardState(card) {
		var id = card.getAttribute('data-bbc-up-card');
		var data = CARDS[id] || { type: 'simple', variations: [] };
		var attrs = {};
		var complete = true;

		card.querySelectorAll('[data-bbc-up-attr]').forEach(function (sel) {
			attrs[sel.getAttribute('data-bbc-up-attr')] = sel.value;
			if (!sel.value) { complete = false; }
		});

		var variation = null;
		if (data.type === 'variable' && complete) {
			variation = data.variations.filter(function (v) {
				return Object.keys(v.attrs).every(function (k) {
					return v.attrs[k] === '' || v.attrs[k] === attrs[k];
				});
			})[0] || null;
		}

		return { id: id, data: data, attrs: attrs, complete: complete, variation: variation };
	}

	function refresh(card) {
		var st = cardState(card);
		var price = card.querySelector('[data-bbc-up-price]');
		var btn = card.querySelector('[data-bbc-up-add]');
		var label = card.querySelector('[data-bbc-up-label]');

		if (!price.hasAttribute('data-from')) { price.setAttribute('data-from', price.innerHTML); }

		if (st.data.type === 'variable') {
			if (st.variation) {
				price.innerHTML = st.variation.price;
			} else {
				price.innerHTML = price.getAttribute('data-from');
			}
			var ok = !!st.variation;
			btn.classList.toggle('is-waiting', !ok);
			btn.setAttribute('aria-disabled', ok ? 'false' : 'true');
			if (!card.classList.contains('is-added')) { label.textContent = ok ? L.add : L.choose; }
		}
	}

	/* The bed's size (configurator Frame Size) pre-selects add-ons. */
	function applyBedSize(slug) {
		if (!slug) { return; }
		root.querySelectorAll('select[data-bbc-up-size]').forEach(function (sel) {
			var match = Array.prototype.filter.call(sel.options, function (o) { return o.getAttribute('data-size') === slug; })[0];
			// Only fill a size the customer has not chosen themselves.
			if (match && (!sel.value || sel.getAttribute('data-auto') === '1')) {
				sel.value = match.value;
				sel.setAttribute('data-auto', '1');
			}
		});
		root.querySelectorAll('[data-bbc-up-card]').forEach(refresh);
	}

	document.addEventListener('change', function (e) {
		var t = e.target;
		if (t.matches && t.matches('input[name="bbc[frame_size]"], select[name="bbc[frame_size]"]')) {
			applyBedSize(t.value);
		}
		if (t.matches && t.matches('[data-bbc-up-attr]')) {
			t.removeAttribute('data-auto');
			var card = t.closest('[data-bbc-up-card]');
			card.classList.remove('is-added');
			refresh(card);
		}
	});

	root.querySelectorAll('[data-bbc-up-card]').forEach(refresh);
	var chosen = document.querySelector('input[name="bbc[frame_size]"]:checked, select[name="bbc[frame_size]"]');
	if (chosen && chosen.value) { applyBedSize(chosen.value); }

	/* "Your bed is ready" once every required step is answered. */
	var bbc = document.querySelector('[data-bbc]');
	var title = root.querySelector('[data-bbc-up-title]');
	var original = title ? title.textContent : '';
	function readiness() {
		var ready = bbc && bbc.classList.contains('is-complete');
		root.classList.toggle('is-ready', !!ready);
		if (title) { title.textContent = ready && L.ready ? L.ready : original; }
	}
	if (bbc && 'MutationObserver' in window) {
		new MutationObserver(readiness).observe(bbc, { attributes: true, attributeFilter: ['class'] });
		readiness();
	}

	/* -------------------------------------------------------------- add */
	function post(params) {
		var body = new URLSearchParams();
		Object.keys(params).forEach(function (k) {
			var v = params[k];
			if (v && typeof v === 'object') {
				Object.keys(v).forEach(function (kk) { body.append(k + '[' + kk + ']', v[kk]); });
			} else {
				body.append(k, v);
			}
		});
		return fetch(AJAX, { method: 'POST', credentials: 'same-origin', body: body })
			.then(function (r) { return r.json(); });
	}

	root.addEventListener('click', function (e) {
		var btn = e.target.closest('[data-bbc-up-add]');
		if (!btn) { return; }
		var card = btn.closest('[data-bbc-up-card]');
		var st = cardState(card);
		var msg = card.querySelector('[data-bbc-up-msg]');
		var label = card.querySelector('[data-bbc-up-label]');

		if (st.data.type === 'variable' && !st.variation) {
			var first = Array.prototype.filter.call(card.querySelectorAll('[data-bbc-up-attr]'), function (s) { return !s.value; })[0];
			if (first) { first.focus(); }
			msg.textContent = L.choose;
			return;
		}
		if (btn.classList.contains('is-busy')) { return; }

		btn.classList.add('is-busy');
		label.textContent = L.adding;
		msg.textContent = '';

		post({
			action: 'bbc_upsell_add',
			product_id: st.id,
			variation_id: st.variation ? st.variation.id : 0,
			attrs: st.attrs
		}).then(function (res) {
			btn.classList.remove('is-busy');
			if (!res || !res.success) {
				label.textContent = st.data.type === 'variable' ? L.add : L.add;
				msg.textContent = (res && res.data && res.data.message) || L.failed;
				return;
			}
			card.classList.add('is-added');
			label.textContent = L.added;

			// Let the theme refresh the header basket and mini-cart.
			if (window.jQuery) {
				window.jQuery(document.body).trigger('added_to_cart', [res.data.fragments, res.data.cart_hash, window.jQuery(btn)]);
				window.jQuery.each(res.data.fragments || {}, function (sel, html) { window.jQuery(sel).replaceWith(html); });
			}
		}).catch(function () {
			btn.classList.remove('is-busy');
			label.textContent = L.add;
			msg.textContent = L.failed;
		});
	});
})();
