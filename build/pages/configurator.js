/**
 * Bargain Beds Configurator — front end.
 *
 * Responsibilities:
 *   - evaluate visibility rules (mirrors BBC_Rules in PHP; PHP stays authoritative)
 *   - live price maths (mirrors BBC_Pricing)
 *   - accordion with measured height transitions and auto-advance
 *   - gate the add-to-cart button until every visible required group is answered
 *   - mirror selections into Woo's native attribute selects so variation
 *     pricing, stock and gallery behaviour keep working untouched
 *
 * No dependencies. WoodMart already ships jQuery but we don't need it.
 */
(function () {
	'use strict';

	var DATA = window.BBC_DATA;
	if (!DATA || !DATA.groups || !DATA.groups.length) { return; }

	var root = document.querySelector('[data-bbc]');
	if (!root) { return; }

	var form = root.closest('form.cart') || document.querySelector('form.cart');
	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/** group id -> definition */
	var GROUPS = {};
	DATA.groups.forEach(function (g) { GROUPS[g.id] = g; });

	/** current selection: group id -> value id */
	var selection = {};

	/* ---------------------------------------------------------------- utils */

	function money(amount) {
		var c = DATA.currency;
		var neg = amount < 0;
		var fixed = Math.abs(amount).toFixed(c.decimals);
		var parts = fixed.split('.');

		parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, c.thousand);

		var num = parts.join(c.decimalSep);
		var out = c.format
			.replace('%1$s', c.symbol)
			.replace('%2$s', num)
			.replace('%s', c.symbol + num);

		return (neg ? '-' : '') + out;
	}

	function valueOf(groupId, valueId) {
		var g = GROUPS[groupId];
		if (!g) { return null; }

		for (var i = 0; i < g.values.length; i++) {
			if (g.values[i].id === valueId) { return g.values[i]; }
		}
		return null;
	}

	/* ---------------------------------------------------------------- rules */

	function testCondition(cond, sel) {
		var actual = sel[cond.field];

		if (cond.op === 'is_not') { return actual !== cond.value; }
		if (cond.op === 'any_of') {
			return [].concat(cond.value).indexOf(actual) !== -1;
		}
		return actual === cond.value;
	}

	function evaluate(rule, sel) {
		if (!rule || !rule.conditions || !rule.conditions.length) { return true; }

		var results = rule.conditions.map(function (c) { return testCondition(c, sel); });

		return rule.type === 'any'
			? results.indexOf(true) !== -1
			: results.indexOf(false) === -1;
	}

	/**
	 * Resolve visible groups iteratively — a hidden group's selection must not
	 * satisfy another group's rule. Capped, same as the PHP side.
	 */
	function visibleGroups() {
		var visible = DATA.groups.slice();

		for (var pass = 0; pass < 10; pass++) {
			var scoped = {};
			visible.forEach(function (g) {
				if (selection[g.id] !== undefined) { scoped[g.id] = selection[g.id]; }
			});

			var next = DATA.groups.filter(function (g) {
				return evaluate(g.show_if, scoped);
			});

			var same = next.length === visible.length && next.every(function (g, i) {
				return g.id === visible[i].id;
			});

			if (same) { return next; }
			visible = next;
		}

		return visible;
	}

	/* -------------------------------------------------------------- pricing */

	function priceOf(group, value) {
		if (value.price_by && value.price_by.field) {
			var driver = selection[value.price_by.field];
			if (driver === undefined || value.price_by.map[driver] === undefined) { return 0; }
			return Number(value.price_by.map[driver]) || 0;
		}
		return Number(value.price) || 0;
	}

	function calculate() {
		var total = 0;
		var lines = [];

		visibleGroups().forEach(function (g) {
			var chosen = selection[g.id];
			if (!chosen) { return; }

			var v = valueOf(g.id, chosen);
			if (!v) { return; }

			var p = priceOf(g, v);
			total += p;
			lines.push({ group: g.id, title: g.title, label: v.label, price: p });
		});

		return { total: total, lines: lines };
	}

	/* ------------------------------------------------------------- elements */

	var els = {
		groups: Array.prototype.slice.call(root.querySelectorAll('[data-bbc-group]')),
		total: root.querySelector('[data-bbc-total]'),
		summaryList: root.querySelector('[data-bbc-summary-list]'),
		summaryToggle: root.querySelector('[data-bbc-summary-toggle]'),
		notice: root.querySelector('[data-bbc-notice]'),
		progressFill: root.querySelector('[data-bbc-progress-fill]'),
		progressDone: root.querySelector('[data-bbc-progress-done]'),
		progressTotal: root.querySelector('[data-bbc-progress-total]')
	};

	function groupEl(id) {
		return els.groups.filter(function (el) {
			return el.getAttribute('data-bbc-group') === id;
		})[0];
	}

	/* ------------------------------------------------------------- accordion */

	function panelOf(el) { return el.querySelector('[data-bbc-panel]'); }
	function headOf(el) { return el.querySelector('[data-bbc-toggle]'); }

	function openPanel(el, animate) {
		var panel = panelOf(el);
		var head = headOf(el);
		if (!panel || el.classList.contains('is-open')) { return; }

		el.classList.add('is-open');
		head.setAttribute('aria-expanded', 'true');

		if (reduceMotion || animate === false) {
			panel.style.height = 'auto';
			return;
		}

		var target = panel.scrollHeight;
		panel.style.height = '0px';
		// force layout so the transition has a start value to animate from
		void panel.offsetHeight;
		panel.style.height = target + 'px';

		window.setTimeout(function () {
			if (el.classList.contains('is-open')) { panel.style.height = 'auto'; }
		}, 340);
	}

	function closePanel(el, animate) {
		var panel = panelOf(el);
		var head = headOf(el);
		if (!panel || !el.classList.contains('is-open')) { return; }

		if (reduceMotion || animate === false) {
			el.classList.remove('is-open');
			head.setAttribute('aria-expanded', 'false');
			panel.style.height = '0px';
			return;
		}

		panel.style.height = panel.scrollHeight + 'px';
		void panel.offsetHeight;
		el.classList.remove('is-open');
		head.setAttribute('aria-expanded', 'false');
		panel.style.height = '0px';
	}

	function togglePanel(el) {
		if (el.classList.contains('is-open')) { closePanel(el); } else { openPanel(el); }
	}

	/** Open the next unanswered, visible group. */
	function advanceFrom(id) {
		var vis = visibleGroups();
		var idx = -1;

		vis.forEach(function (g, i) { if (g.id === id) { idx = i; } });
		if (idx === -1) { return; }

		for (var i = idx + 1; i < vis.length; i++) {
			if (!selection[vis[i].id]) {
				var el = groupEl(vis[i].id);
				if (el) {
					openPanel(el);
					scrollIntoViewSoftly(el);
				}
				return;
			}
		}
	}

	function scrollIntoViewSoftly(el) {
		var rect = el.getBoundingClientRect();
		if (rect.top >= 0 && rect.top < window.innerHeight * 0.55) { return; }

		el.scrollIntoView({
			behavior: reduceMotion ? 'auto' : 'smooth',
			block: 'center'
		});
	}

	/* --------------------------------------------------- variation bridging */

	/**
	 * Push our choice into Woo's native attribute select, if this group maps to
	 * one. Dispatching 'change' lets Woo's own variation script do the rest —
	 * price, stock, gallery image — with no interference from us.
	 */
	function syncVariation(groupId, valueId) {
		if (!DATA.isVariable || !form) { return; }

		var taxonomy = DATA.attributeMap ? DATA.attributeMap[groupId] : null;
		if (!taxonomy) { return; }

		var select = form.querySelector('select[name="attribute_' + taxonomy + '"]')
			|| form.querySelector('select#' + taxonomy);
		if (!select) { return; }

		var value = valueOf(groupId, valueId);
		if (!value) { return; }

		// The client's existing term slugs may not match our value ids, so try
		// several spellings and give up quietly rather than clearing a good value.
		var candidates = [
			value.id,
			slug(value.id),
			slug(value.label)
		];

		var first = '';

		for (var i = 0; i < select.options.length; i++) {
			var opt = select.options[i];
			if (!opt.value) { continue; }
			if (!first) { first = opt.value; }

			if (candidates.indexOf(opt.value) !== -1 || candidates.indexOf(slug(opt.text)) !== -1) {
				if (select.value !== opt.value) {
					select.value = opt.value;
					select.dispatchEvent(new Event('change', { bubbles: true }));
				}
				return;
			}
		}

		/*
		 * No variation exists for this choice — e.g. 4-drawer storage, which no
		 * bed has a variation for. Leaving the select empty would stop Woo
		 * resolving a variation at all, so the bed could not be added to the
		 * basket and, with the native dropdowns hidden, the customer could not
		 * fix it.
		 *
		 * Keep whatever is already selected (it is a working carrier), and only
		 * seed the first option when nothing is set yet. The customer's actual
		 * choice is still recorded and priced as an option; the variation is
		 * only carrying price and stock. The server does the same in
		 * BBC_Product_Config::match_variation.
		 */
		if (!select.value && first) {
			select.value = first;
			select.dispatchEvent(new Event('change', { bubbles: true }));
		}
	}

	function slug(text) {
		return String(text).toLowerCase()
			.replace(/&/g, '')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
	}

	/* -------------------------------------------------------------- rendering */

	function renderGroupHeads() {
		var vis = {};
		var order = {};

		visibleGroups().forEach(function (g, i) {
			vis[g.id] = true;
			// Renumber against the visible set — a hidden group must not leave
			// a gap in the sequence the customer reads.
			order[g.id] = i + 1;
		});

		els.groups.forEach(function (el) {
			var id = el.getAttribute('data-bbc-group');
			var shown = !!vis[id];

			// Hiding a group must also drop its selection, or a stale choice
			// keeps contributing to the price.
			if (!shown && selection[id]) {
				delete selection[id];
				el.querySelectorAll('[data-bbc-input]').forEach(function (input) {
					if (input.type === 'radio') { input.checked = false; } else { input.value = ''; }
				});
			}

			el.classList.toggle('is-hidden', !shown);
			el.hidden = !shown;

			var stepEl = el.querySelector('.bbc__step');
			if (stepEl && shown) { stepEl.textContent = String(order[id]); }

			var chosenEl = el.querySelector('[data-bbc-chosen]');
			var tick = el.querySelector('[data-bbc-tick]');
			var priceTag = el.querySelector('[data-bbc-group-price]');
			var group = GROUPS[id];
			var chosen = selection[id];

			if (chosen && group) {
				var v = valueOf(id, chosen);
				var p = v ? priceOf(group, v) : 0;

				chosenEl.innerHTML = '';
				var span = document.createElement('span');
				span.className = 'bbc__chosen-value';
				span.textContent = v ? v.label : '';
				chosenEl.appendChild(span);

				el.classList.add('is-answered');
				if (tick) { tick.classList.add('is-on'); }

				if (priceTag) {
					if (p > 0) {
						priceTag.textContent = '+' + money(p);
						priceTag.hidden = false;
					} else {
						priceTag.textContent = DATA.i18n.included;
						priceTag.hidden = false;
						priceTag.classList.add('is-free');
					}
				}
			} else {
				el.classList.remove('is-answered');
				if (tick) { tick.classList.remove('is-on'); }
				if (priceTag) { priceTag.hidden = true; }

				if (chosenEl && group) {
					chosenEl.innerHTML = '<span class="bbc__chosen-empty"></span>';
					chosenEl.firstChild.textContent = group.label;
				}
			}
		});
	}

	/** Option-level price labels depend on other selections (mattress by size). */
	function renderOptionPrices() {
		els.groups.forEach(function (el) {
			var id = el.getAttribute('data-bbc-group');
			var group = GROUPS[id];
			if (!group) { return; }

			el.querySelectorAll('.bbc__opt').forEach(function (label) {
				var input = label.querySelector('[data-bbc-input]');
				var out = label.querySelector('[data-bbc-opt-price]');
				if (!input || !out) { return; }

				var v = valueOf(id, input.value);
				if (!v) { return; }

				var p = priceOf(group, v);

				if (p > 0) {
					out.textContent = '+' + money(p);
					out.classList.remove('is-free');
				} else {
					out.textContent = DATA.i18n.included;
					out.classList.add('is-free');
				}
			});

			// Dropdowns get the price appended to each option's text.
			var select = el.querySelector('select[data-bbc-input]');
			if (select) {
				Array.prototype.forEach.call(select.options, function (opt) {
					if (!opt.value) { return; }
					var v = valueOf(id, opt.value);
					if (!v) { return; }

					var p = priceOf(group, v);
					var base = opt.getAttribute('data-bbc-base-text') || opt.text;
					opt.setAttribute('data-bbc-base-text', base);
					opt.text = p > 0 ? base + '  (+' + money(p) + ')' : base;
				});
			}
		});
	}

	function renderSummary(result) {
		if (!els.summaryList) { return; }

		els.summaryList.innerHTML = '';

		result.lines.forEach(function (line) {
			var li = document.createElement('li');
			li.className = 'bbc__summary-row';

			var name = document.createElement('span');
			name.className = 'bbc__summary-name';
			name.textContent = line.title;

			var val = document.createElement('span');
			val.className = 'bbc__summary-val';
			val.textContent = line.label;

			var price = document.createElement('span');
			price.className = 'bbc__summary-price';
			price.textContent = line.price > 0 ? '+' + money(line.price) : DATA.i18n.included;
			if (line.price <= 0) { price.classList.add('is-free'); }

			li.appendChild(name);
			li.appendChild(val);
			li.appendChild(price);
			els.summaryList.appendChild(li);
		});
	}

	function renderTotal(result) {
		if (!els.total) { return; }

		var base = currentBasePrice();
		var value = base + result.total;

		if (els.total.getAttribute('data-bbc-last') === String(value)) { return; }

		els.total.setAttribute('data-bbc-last', String(value));
		els.total.textContent = money(value);

		if (!reduceMotion) {
			els.total.classList.remove('is-bumped');
			void els.total.offsetWidth;
			els.total.classList.add('is-bumped');
		}
	}

	/**
	 * Prefer the price Woo itself resolved for the matched variation — that way
	 * existing per-variation pricing continues to drive the total.
	 */
	function currentBasePrice() {
		if (form) {
			var input = form.querySelector('input[name="variation_id"]');
			var priceEl = form.querySelector('.woocommerce-variation-price .amount, .single_variation .amount');

			if (input && Number(input.value) > 0 && priceEl) {
				var parsed = parseFloat(
					priceEl.textContent
						.replace(new RegExp('\\' + DATA.currency.thousand, 'g'), '')
						.replace(DATA.currency.decimalSep, '.')
						.replace(/[^0-9.\-]/g, '')
				);
				if (!isNaN(parsed)) { return parsed; }
			}
		}

		return Number(DATA.basePrice) || 0;
	}

	function renderProgress() {
		var vis = visibleGroups().filter(function (g) { return g.required; });
		var done = vis.filter(function (g) { return !!selection[g.id]; }).length;
		var pct = vis.length ? Math.round((done / vis.length) * 100) : 0;

		if (els.progressFill) { els.progressFill.style.width = pct + '%'; }
		if (els.progressDone) { els.progressDone.textContent = String(done); }
		if (els.progressTotal) { els.progressTotal.textContent = String(vis.length); }

		root.classList.toggle('is-complete', done === vis.length && vis.length > 0);
	}

	/* ------------------------------------------------------------ gating */

	function missingRequired() {
		return visibleGroups().filter(function (g) {
			return g.required && !selection[g.id];
		});
	}

	function renderGate() {
		if (!form) { return; }

		var button = form.querySelector('button[type="submit"], .single_add_to_cart_button');
		if (!button) { return; }

		var missing = missingRequired();

		if (missing.length) {
			button.classList.add('bbc-disabled');
			button.setAttribute('aria-disabled', 'true');

			if (els.notice) {
				els.notice.textContent = DATA.i18n.selectAll + ' — ' +
					missing.map(function (g) { return g.title; }).join(', ');
				els.notice.hidden = false;
			}
		} else {
			button.classList.remove('bbc-disabled');
			button.removeAttribute('aria-disabled');

			if (els.notice) {
				els.notice.textContent = '';
				els.notice.hidden = true;
			}
		}
	}

	/**
	 * Block submission rather than disabling the button outright — a disabled
	 * button gives no feedback about *why*, which is the main complaint about
	 * bedroomking's version.
	 */
	function guardSubmit(event) {
		var missing = missingRequired();
		if (!missing.length) { return; }

		event.preventDefault();
		event.stopPropagation();

		var first = groupEl(missing[0].id);
		if (first) {
			openPanel(first);
			scrollIntoViewSoftly(first);
			first.classList.remove('is-nudge');
			void first.offsetWidth;
			first.classList.add('is-nudge');
		}

		if (els.notice) {
			els.notice.hidden = false;
			els.notice.classList.remove('is-flash');
			void els.notice.offsetWidth;
			els.notice.classList.add('is-flash');
		}
	}

	/* ------------------------------------------------------------- update */

	function update(changedGroup) {
		var result = calculate();

		renderGroupHeads();
		renderOptionPrices();
		renderSummary(result);
		renderTotal(result);
		renderProgress();
		renderGate();

		if (changedGroup) { advanceFrom(changedGroup); }
	}

	/* --------------------------------------------------------------- wire */

	root.addEventListener('change', function (event) {
		var input = event.target.closest('[data-bbc-input]');
		if (!input) { return; }

		var groupWrap = input.closest('[data-bbc-group]');
		if (!groupWrap) { return; }

		var id = groupWrap.getAttribute('data-bbc-group');

		if (input.value) {
			selection[id] = input.value;
		} else {
			delete selection[id];
		}

		syncVariation(id, input.value);

		// Collapse the group we just answered; the next one opens in advanceFrom.
		window.setTimeout(function () { closePanel(groupWrap); }, 160);

		update(id);
	});

	root.addEventListener('click', function (event) {
		var toggle = event.target.closest('[data-bbc-toggle]');
		if (toggle) {
			togglePanel(toggle.closest('[data-bbc-group]'));
			return;
		}

		var summaryToggle = event.target.closest('[data-bbc-summary-toggle]');
		if (summaryToggle) {
			var expanded = summaryToggle.getAttribute('aria-expanded') === 'true';
			summaryToggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
			root.querySelector('[data-bbc-summary]').classList.toggle('is-open', !expanded);
		}
	});

	if (form) {
		form.addEventListener('submit', guardSubmit, true);

		// Woo re-renders variation price asynchronously; keep the total honest.
		['show_variation', 'hide_variation', 'found_variation'].forEach(function (evt) {
			form.addEventListener(evt, function () { update(); });
		});

		if (window.jQuery) {
			window.jQuery(form).on('show_variation hide_variation reset_data', function () {
				update();
			});
		}
	}

	/* ------------------------------------------------- icon demonstrations */

	/**
	 * Touch devices have no hover, so a tile would never demonstrate its
	 * mechanism. Play it once as the tile scrolls into view instead: the drawer
	 * slides, the base lifts, the lid opens, then everything returns to rest.
	 *
	 * The resting artwork is already complete and legible on its own — this is
	 * emphasis, not the source of meaning — so losing it costs nothing.
	 */
	function wireIconDemos() {
		if (reduceMotion || !('IntersectionObserver' in window)) { return; }

		// Pointer devices get this from :hover; replaying on scroll as well
		// would be noise.
		if (window.matchMedia('(hover: hover)').matches) { return; }

		var seen = new WeakSet();

		var observer = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting || seen.has(entry.target)) { return; }

				seen.add(entry.target);
				observer.unobserve(entry.target);

				// Stagger across a row so the panel does not lurch all at once.
				var siblings = Array.prototype.slice.call(
					entry.target.parentNode.querySelectorAll('.bbc__opt')
				);
				var delay = Math.min(siblings.indexOf(entry.target), 5) * 110;

				window.setTimeout(function () {
					entry.target.classList.add('is-demo');
					window.setTimeout(function () {
						entry.target.classList.remove('is-demo');
					}, 1700);
				}, delay);
			});
		}, { threshold: 0.55 });

		root.querySelectorAll('.bbc__opt').forEach(function (opt) {
			observer.observe(opt);
		});
	}

	/* --------------------------------------------------------------- init */

	// Adopt anything the browser restored (back button, validation bounce).
	els.groups.forEach(function (el) {
		var id = el.getAttribute('data-bbc-group');
		var checked = el.querySelector('[data-bbc-input]:checked')
			|| el.querySelector('select[data-bbc-input]');

		if (checked && checked.value) { selection[id] = checked.value; }
	});

	// Collapse everything except the first unanswered group.
	els.groups.forEach(function (el, i) {
		var panel = panelOf(el);
		if (panel) { panel.style.height = '0px'; }
		el.classList.remove('is-open');
		headOf(el).setAttribute('aria-expanded', 'false');
	});

	update();

	var firstOpen = visibleGroups().filter(function (g) { return !selection[g.id]; })[0];
	if (firstOpen) {
		openPanel(groupEl(firstOpen.id), false);
	} else if (els.groups.length) {
		openPanel(els.groups[0], false);
	}

	/*
	 * Hide Woo's own variation dropdowns once the configurator is driving them.
	 * Done from JS on purpose: if scripts fail, the native form stays visible
	 * and the product is still buyable.
	 */
	if (form && DATA.hideNative) {
		form.classList.add('bbc-hide-native-variations');
	}

	wireIconDemos();

	root.classList.add('is-ready');
})();
