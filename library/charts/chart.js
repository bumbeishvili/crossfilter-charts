import * as d3 from 'd3';
import 'd3-transition'; // adds `transition` to selections, which a bundler can't see from the import above
import { injectStyle } from '../style.js';
import { applyTheme, colorsOf, themeOf } from '../themes.js';
import { MISSING } from '../data/fields.js';
import { iconOf } from '../icons.js';
import { forgetWidths, textWidth, writeOnTheWay } from './text.js';

const TRANSITION_MS = 400;
const LEAVE_MS = 240; // marks that leave are gone before new marks are fully visible
// In the entrance animation, marks start one after the other over WAVE_MS, and each one takes ENTER_MS.
const ENTER_MS = 800;
const WAVE_MS = 500;
const SEEN = 0.25; // the share of a chart that has to be visible before its entrance animation starts
const PASSING_MS = 120; // a chart that is in view for a shorter time, on a fast scroll, doesn't play it
const EARLY = '300px'; // a chart starts counting when it is this close to the viewport
export const PRESS_REACH = 4; // pixels, a pointer that moves less than this is a click and not a drag
const TIP_WIDTH = 230;
const TIP_BELOW = 18; // leaves space for the pointer
const TIP_BESIDE = 14;
const TIP_ABOVE = 10;
const TIP_GAP = 6; // between a tooltip and the text it must not cover
const SIDE_DETOUR = 40; // pixels that a tooltip moves up or down before it changes sides
const FADED = 0.25; // the opacity of marks outside the filter
const MOST_COLORS = 8;
const MOST_ORDERED_COLORS = 24;

/** Whether to skip animations: the visitor prefers reduced motion, or the code runs in Node.js. */
export const isStill = () =>
	typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const formatCount = d3.format(',');
export const formatShare = (share) => (share > 0 && share < 0.01 ? '<1%' : d3.format('.0%')(share));

/**
 * The base class of all charts: chainable settings, `_add` for creating elements, a view of the store,
 * theme colors, a tooltip, redraws when the size or a filter changes, and an entrance animation.
 *
 *   new Donut().container('#box').store(store).field('grade').color(null).render()
 *
 * Subclasses implement `openViews()`, which counts, `read()`, which turns the counts into items, and
 * `draw()`. Items have an `id`.
 */
export class Chart {
	constructor(ownAttrs) {
		const attrs = {
			id: 'cfc-' + Math.random().toString(36).slice(2, 9),
			container: 'body',
			store: null,
			theme: themeOf('clean'),
			title: '',
			rowsName: 'rows',
			color: null, // the category that splits the marks by color
			mainColor: null, // the color field of the board. Other fields don't use its palette
			sum: null, // a number field to add up instead of counting rows
			average: null, // a number field to average instead
			height: 240, // the minimum height. The chart fills a taller container
			marginTop: 4,
			marginBottom: 4,
			marginRight: 0,
			marginLeft: 0,
			views: [],
			onShow: () => {}, // called when the chart comes back into view
			onResize: () => {}, // called after the chart was drawn in a new size
			data: [],
			firstRender: true,
			isActive: true, // the chart is in the viewport or close to it
			isOutdated: false, // something changed while the chart was out of view
			hasEntered: false, // the entrance animation has started
			isEntering: false, // true only during the entrance animation
			...ownAttrs
		};
		this.getState = () => attrs;
		this.setState = (state) => Object.assign(attrs, state);
		Object.keys(attrs).map((key) => {
			this[key] = (...value) => {
				if (!value.length) return attrs[key];
				attrs[key] = value[0];
				return this;
			};
		});
	}

	render() {
		if (!this.getState().d3Container) this.mount();
		if (isStill()) this.setState({ hasEntered: true });
		const { hasEntered } = this.getState();
		this.measure();
		const data = this.read();
		this.setState({ data: hasEntered ? data : this.emptied(data) });
		this.drawSvgAndWrappers();
		this.draw();
		this.setState({ data, firstRender: false });
		return this;
	}

	/** Prepares the container, starts counting, and listens for changes of the store and the size. */
	mount() {
		const { container, store, theme } = this.getState();
		if (!store)
			throw new Error(
				'crossfilter-charts: a chart needs a store. Call .store(store) before .render().'
			);
		injectStyle();
		const box = d3.select(container);
		if (box.empty()) throw new Error(`crossfilter-charts: no element matches "${container}".`);
		// A chart outside a board sets the theme itself.
		if (!box.node().closest('[data-cfc-theme]')) applyTheme(box.node(), theme);
		const d3Container = box._add('div.cfc-chart').style('min-height', `${this.leastHeight()}px`);
		this.setState({ d3Container, views: this.openViews() });

		const stopListening = store.onChange(() => this.renderIfActive());
		const resizer = new ResizeObserver(() => this.resized());
		resizer.observe(d3Container.node());
		const stopWatching = [this.watchPlace(), this.watchEntrance()];
		document.fonts?.ready.then(() => {
			forgetWidths();
			if (this.getState().d3Container) this.renderIfActive();
		});
		this.setState({ stops: [stopListening, () => resizer.disconnect(), ...stopWatching] });
	}

	/** Draws a change now, or when the chart comes back into view. */
	renderIfActive() {
		if (this.getState().isActive) this.render();
		else this.setState({ isOutdated: true });
	}

	/** The preferred height. Charts whose height depends on their data override it. */
	leastHeight() {
		return this.getState().height;
	}

	/** Counts only while the chart is in the viewport or close to it, to save work on long pages. */
	watchPlace() {
		const watcher = new IntersectionObserver(
			(entries) => {
				const isActive = entries.at(-1).isIntersecting;
				if (isActive === this.getState().isActive) return;
				this.setState({ isActive });
				this.getState().views.map((view) => (isActive ? view.resume() : view.pause()));
				// On a fast scroll, many charts come into view. Only those that changed are drawn again.
				if (!isActive || !(this.getState().isOutdated || this.hasNewSize())) return;
				this.setState({ isOutdated: false });
				this.render();
				this.getState().onShow();
			},
			{ rootMargin: EARLY }
		);
		watcher.observe(this.getState().d3Container.node());
		return () => watcher.disconnect();
	}

	/** Plays the entrance animation when the chart first stays visible. */
	watchEntrance() {
		let timer;
		const enter = () => {
			watcher.disconnect();
			if (this.getState().hasEntered) return;
			this.setState({ hasEntered: true, isEntering: true });
			this.render();
			this.setState({ isEntering: false });
		};
		const watcher = new IntersectionObserver(
			(entries) => {
				const { intersectionRatio, intersectionRect } = entries.at(-1);
				const isSeen =
					intersectionRatio >= SEEN || intersectionRect.height > window.innerHeight * SEEN;
				clearTimeout(timer);
				if (isSeen) timer = setTimeout(enter, PASSING_MS);
			},
			{ threshold: [0.05, SEEN] }
		);
		watcher.observe(this.getState().d3Container.node());
		return () => {
			clearTimeout(timer);
			watcher.disconnect();
		};
	}

	hasNewSize() {
		const { d3Container, svgWidth, svgHeight } = this.getState();
		const { width, height } = d3Container.node().getBoundingClientRect();
		const hasChanged = Math.abs(width - svgWidth) >= 1 || Math.abs(height - svgHeight) >= 1;
		return hasChanged && width > 0;
	}

	resized() {
		if (!this.getState().isActive || !this.hasNewSize()) return;
		// Redraw without a transition, which would lag behind the edge of the card.
		this.withoutMotion(() => this.render());
		this.getState().onResize();
	}

	/** Sets the theme. A chart that is out of view redraws when it becomes visible again. */
	restyle(theme) {
		this.setState({ theme });
		this.withoutMotion(() => this.renderIfActive());
	}

	withoutMotion(action) {
		const { isInstant } = this.getState();
		this.setState({ isInstant: true });
		action();
		this.setState({ isInstant });
	}

	destroy() {
		const { stops = [], views, d3Container } = this.getState();
		stops.map((stop) => stop());
		views.map((view) => view.release());
		d3Container?.remove();
		this.setState({ d3Container: null, views: [], stops: [] });
	}

	measure() {
		const { width, height } = this.getState().d3Container.node().getBoundingClientRect();
		this.setState({ svgWidth: Math.max(80, width), svgHeight: Math.max(40, height) });
		this.setSize();
	}

	setSize() {
		const { svgWidth, svgHeight, marginLeft, marginRight, marginTop, marginBottom } =
			this.getState();
		this.setState({
			chartWidth: Math.max(1, svgWidth - marginLeft - marginRight),
			chartHeight: Math.max(1, svgHeight - marginTop - marginBottom)
		});
	}

	drawSvgAndWrappers() {
		const attrs = this.getState();
		const svg = attrs.d3Container
			._add('svg.cfc-svg')
			.attr('width', attrs.svgWidth)
			.attr('height', attrs.svgHeight)
			.attr('role', 'group')
			.attr('aria-label', attrs.title);
		const chart = svg
			._add('g.cfc-plot')
			.attr('transform', `translate(${attrs.marginLeft},${attrs.marginTop})`);
		this.setState({ svg, chart });
		this.setSize();
	}

	// ---- counting ----

	/** Returns the field with this name, or throws an error if the store doesn't have it. */
	fieldOf(name) {
		const field = this.getState().store.field(name);
		if (!field) throw new Error(`crossfilter-charts: the data has no field "${name}".`);
		return field;
	}

	/** The category that colors the marks: its first values, with the rest grouped into "Other". */
	colorField() {
		const { color, store } = this.getState();
		if (!color) return null;
		const field = this.fieldOf(color).nodes ? this.fieldOf(`${color}.1`) : this.fieldOf(color);
		return store.firstValues(field.name, field.isOrdered ? MOST_ORDERED_COLORS : MOST_COLORS);
	}

	/** The names of all colors, in the order of their codes. */
	colorNames() {
		const field = this.colorField();
		if (!field) return [];
		const hasMissing = this.getState().store.countMissing(field.name) > 0;
		return hasMissing ? [...field.names, MISSING] : field.names;
	}

	/** Whether the marks have colors whose names aren't in the chart itself, so that the card needs a legend. */
	needsLegend() {
		const { color, average } = this.getState();
		return Boolean(color) && !average;
	}

	/** Counts rows by one or two fields, split by the color field. */
	openView(fields, { split = this.colorField() } = {}) {
		const { store, sum, average } = this.getState();
		return store.view({ fields, split: average ? null : split, sum: sum ?? average });
	}

	openViews() {
		return [];
	}

	/** The contents of one cell of a view: { count, value, parts: [{ id, name, color, from, to }] }. */
	amountOf(view, cell) {
		const { sum, average, theme } = this.getState();
		const { parts, counts, sums, known, splitField } = view;
		const amounts = sum ? sums : counts;
		if (average) {
			const count = known[cell];
			return {
				count: counts[cell],
				value: count ? sums[cell] / count : 0,
				isEmpty: !count,
				parts: [{ id: 'all', color: theme.accent, from: 0, to: count ? sums[cell] / count : 0 }]
			};
		}
		if (!splitField)
			return {
				count: counts[cell],
				value: amounts[cell],
				parts: [{ id: 'all', color: theme.accent, from: 0, to: amounts[cell] }]
			};
		const colors = this.colorsOf(splitField);
		let value = 0;
		let count = 0;
		const split = d3.range(parts).map((part) => {
			const from = value;
			value += amounts[cell * parts + part];
			count += counts[cell * parts + part];
			return {
				id: part,
				name: splitField.names[part] ?? MISSING,
				color: colors[part],
				from,
				to: value
			};
		});
		return { count, value, parts: split };
	}

	/** One item for each value of a view with one field. The last code, for missing values, is left out. */
	itemsOf(view, limit = Infinity) {
		const { first } = view;
		return d3
			.range(Math.min(limit, first.size))
			.map((code) => ({ id: code, name: first.names[code], ...this.amountOf(view, code) }));
	}

	colorsOf(field) {
		const { theme } = this.getState();
		const { colorCache = new Map() } = this.getState();
		if (colorCache.theme !== theme) {
			colorCache.clear();
			colorCache.theme = theme;
			this.setState({ colorCache });
		}
		if (!colorCache.has(field)) {
			const main = this.getState().mainColor;
			const isSecond = Boolean(main) && ![main, `${main}.1`].includes(field.name);
			colorCache.set(field, colorsOf(field, theme, { isSecond }));
		}
		return colorCache.get(field);
	}

	/** Formats the measure of the marks: a number of rows, a sum or an average. */
	formatValue(value) {
		const { sum, average } = this.getState();
		return sum || average ? this.fieldOf(sum ?? average).format(value) : formatCount(value);
	}

	/** The name of the measure. */
	valueName() {
		const { sum, average, rowsName } = this.getState();
		if (sum) return `sum of ${this.fieldOf(sum).label}`;
		if (average) return `average ${this.fieldOf(average).label}`;
		return rowsName;
	}

	/** The data before the entrance animation: all items, with a value of 0. */
	emptied(data) {
		return data.map((d) => ({
			...d,
			value: 0,
			parts: d.parts?.map((part) => ({ ...part, from: 0, to: 0 }))
		}));
	}

	// ---- filtering ----

	/** The fields that the chart filters, or null if they are the ones in its config. */
	filteredFields() {
		return null;
	}

	/** The selected values of a field, as codes, or as node ids for a tree. */
	picksOf(name) {
		const selection = this.getState().store.selection(name);
		if (!selection) return [];
		return selection.range ? d3.range(...selection.range) : selection.picks;
	}

	/** Selects a value, or removes it from the selection. */
	togglePick(name, code) {
		const picks = this.picksOf(name);
		const next = picks.includes(code) ? picks.filter((pick) => pick !== code) : [...picks, code];
		this.getState().store.filter(name, next.length ? { picks: next } : null);
	}

	/**
	 * Selects a color, or removes it from the selection. Returns false for "Other" and "No value", which aren't one value
	 * and can't be selected.
	 */
	togglePickedColor(code) {
		const { name, size, hasOther } = this.colorField();
		const isOne = code < size - (hasOther ? 1 : 0);
		if (isOne) this.togglePick(name, code);
		return isOne;
	}

	/**
	 * Selects one value in each of two fields, or clears both if they are already selected. Two values of
	 * the same list select the rows that have both.
	 */
	togglePair(pairs) {
		const { store } = this.getState();
		const wanted = d3
			.rollups(
				pairs,
				(own) => [...new Set(own.map(([, code]) => code))],
				([name]) => name
			)
			.map(([name, picks]) => [name, picks.length > 1 ? { picks, hasAll: true } : { picks }]);
		const isPicked = wanted.every(
			([name, { picks, hasAll = false }]) =>
				String(this.picksOf(name)) === String(picks) &&
				(store.selection(name)?.hasAll ?? false) === hasAll
		);
		store.batch(wanted.map(([name, selection]) => [name, isPicked ? null : selection]));
	}

	/** Makes each mark select its value, with the pointer and with the keyboard. */
	asButtons(
		marks,
		name,
		{ codeOf = (d) => d.id, pick = (d) => this.togglePick(name, codeOf(d)) } = {}
	) {
		const picks = this.picksOf(name);
		const { rowsName } = this.getState();
		return marks
			.attr('role', 'button')
			.attr('tabindex', 0)
			.attr('aria-pressed', (d) => String(picks.includes(codeOf(d))))
			.attr(
				'aria-label',
				(d) => `${d.name}${d.count === undefined ? '' : `: ${formatCount(d.count)} ${rowsName}`}`
			)
			.style('cursor', 'pointer')
			.on('click', (event, d) => pick(d))
			.on('keydown', (event, d) => {
				if (event.key !== 'Enter' && event.key !== ' ') return;
				event.preventDefault();
				pick(d);
			})
			.on('mousemove', (event, d) => this.showTip(event, d))
			.on('mouseleave', (event) => this.showTip(event, null));
	}

	/** The opacity of a mark: 1 inside the filter, and FADED outside it. */
	opacityOf(name, code) {
		const picks = this.picksOf(name);
		return picks.length && !picks.includes(code) ? FADED : 1;
	}

	// ---- drawing ----

	/**
	 * Whether to animate a change. Not before the entrance animation, when the chart is empty, and not during a
	 * drag, because the animation would lag behind.
	 */
	isMoving() {
		const { firstRender, hasEntered, isEntering, isInstant, store } = this.getState();
		if (firstRender || !hasEntered || isInstant || isStill()) return false;
		return isEntering || !store.isLive;
	}

	/**
	 * Returns a transition if changes are animated, or else the selection itself. In the entrance animation,
	 * the `order` of an item, from 0 to 1, sets when it starts.
	 */
	animate(selection, name) {
		if (!this.isMoving()) return selection.interrupt(name);
		const moving = selection.transition(name);
		if (this.getState().isEntering)
			return moving
				.ease(d3.easeCubicOut)
				.duration(ENTER_MS)
				.delay((d) => (d?.order ?? 0) * WAVE_MS);
		// A filter redraws every chart, so the first frame is late. Easing in slowly hides the jump.
		return moving.ease(d3.easeCubicInOut).duration(TRANSITION_MS);
	}

	/**
	 * Joins marks to the data. New marks fade in, removed marks fade out, and the rest change to their
	 * new opacity. `leaveTo` can also move the removed marks.
	 */
	marks(parent, classSelector, data, { opacityOf = () => 1, leaveTo } = {}) {
		const marks = parent._add(classSelector, data, (gone) => this.leave(gone, leaveTo));
		return this.fade(marks, opacityOf);
	}

	/** Fades marks to an opacity. New marks start at 0. */
	fade(marks, opacityOf) {
		if (this.isMoving())
			marks
				.filter(function () {
					return !this.hasAttribute('opacity');
				})
				.attr('opacity', 0);
		this.animate(marks, 'fade').attr('opacity', opacityOf);
		return marks;
	}

	/** Fades marks out and then removes them. `_add` ignores them from now on. */
	leave(gone, leaveTo) {
		if (!this.isMoving()) return gone.remove();
		gone
			.each(function () {
				this.isLeaving = true;
			})
			.attr('role', null)
			.attr('tabindex', null)
			.attr('aria-label', null)
			.attr('pointer-events', 'none')
			.interrupt();
		leaveTo?.(gone);
		return gone
			.transition('fade')
			.duration(LEAVE_MS)
			.attr('opacity', 0)
			.on('end', function () {
				this.remove();
			});
	}

	/**
	 * Positions marks with `place`. New marks are placed immediately, and the others move there. A second
	 * transition on the same marks needs a `name`, or it would stop the first one.
	 */
	move(marks, place, name) {
		const hasPlace = (wanted) =>
			marks.filter(function () {
				return Boolean(this.hasPlace) === wanted;
			});
		const [placed, fresh] = [hasPlace(true), hasPlace(false)];
		place(this.animate(placed, name));
		place(fresh);
		fresh.each(function () {
			this.hasPlace = true;
		});
		return marks;
	}

	/** Animates numbers in text elements, starting from the previous number, or from 0 in the entrance animation. */
	writeNumbers(texts, valueOf, format) {
		const isMoving = this.isMoving();
		const show = (text, value, end) => {
			text.shown = value;
			return writeOnTheWay(value, end, format);
		};
		texts.interrupt('count');
		if (!isMoving)
			return texts.text(function (d) {
				return show(this, valueOf(d), valueOf(d));
			});
		return this.animate(texts, 'count').textTween(function (d) {
			const next = valueOf(d);
			const between = d3.interpolateNumber(this.shown ?? next, next);
			return (t) => show(this, t === 1 ? next : between(t), next);
		});
	}

	/** In the entrance animation, shows labels after the marks they describe. */
	showLast(marks) {
		if (!this.getState().hasEntered) return marks.style('opacity', 0);
		if (!this.getState().isEntering) return marks.interrupt('show').style('opacity', null);
		return marks
			.style('opacity', 0)
			.transition('show')
			.delay(ENTER_MS)
			.duration(TRANSITION_MS)
			.style('opacity', 1);
	}

	/**
	 * Draws paths from numbers, and animates each path from its previous numbers to the new ones.
	 * Interpolating the path strings would distort the arcs.
	 */
	morph(paths, numbersOf, draw, attribute = 'd') {
		const moving = this.animate(paths);
		const drawNow = function (d) {
			this.drawn = numbersOf(d);
			return draw(this.drawn);
		};
		if (!this.isMoving()) return paths.attr(attribute, drawNow);
		// The numbers are calculated now. When a busy page starts the transition late, the path can already have
		// newer data, and its numbers on the old scales would be far too large.
		const targets = new Map(
			paths.nodes().map((path) => [path, numbersOf(d3.select(path).datum())])
		);
		return moving.attrTween(attribute, function () {
			const next = targets.get(this);
			// Paths with a different number of points can't be interpolated.
			const isAlike = this.drawn && this.drawn.length === next.length;
			const between = d3.interpolate(isAlike ? this.drawn : next, next);
			return (t) => {
				this.drawn = between(t);
				return draw(this.drawn);
			};
		});
	}

	/** Draws a Lucide icon in each group, `size` pixels large. `iconOf` returns the icon for the data of a group. */
	drawIcons(groups, iconOf, size) {
		return groups
			.attr('fill', 'none')
			.attr('stroke-width', 2)
			.attr('stroke-linecap', 'round')
			.attr('stroke-linejoin', 'round')
			.attr('pointer-events', 'none')
			.each(function (d) {
				const drawing = d3
					.select(this)
					._add('g.icon-drawing')
					.attr('transform', `scale(${size / 24})`);
				const icon = iconOf(d) ?? [];
				if (this.icon === icon) return;
				this.icon = icon;
				drawing.selectAll('*').remove();
				icon.map(([tag, attributes]) => {
					const shape = drawing.append(tag);
					Object.entries(attributes).map(([name, value]) => shape.attr(name, value));
				});
			});
	}

	iconOf(icon) {
		return iconOf(icon);
	}

	/** The font of a text element, for measuring text. */
	textStyle(size = 12, weight = 400) {
		return { size, weight, font: this.getState().theme.font };
	}

	widthOf(text, size, weight) {
		return textWidth(text, this.textStyle(size, weight));
	}

	// ---- tooltip ----

	/** The contents of the tooltip for an item. */
	tipOf(d) {
		const parts = (d.parts ?? []).filter(({ name, from, to }) => name && to > from);
		return {
			title: d.name,
			value: d.isEmpty ? 'no value' : this.formatValue(d.value),
			rows: parts.map(({ name, color, from, to }) => ({
				name,
				color,
				value: this.formatValue(to - from)
			}))
		};
	}

	showTip(event, d) {
		const { d3Container } = this.getState();
		this.setState({ tipItem: d });
		if (!d) return d3Container.selectAll('.cfc-tip').remove();
		const { title, value, rows = [], note, loading } = this.tipOf(d);
		// Write the tooltip again when its text has loaded, if it still shows the same item.
		loading?.then(() => this.getState().tipItem === d && this.showTip(event, d));
		const [x, y] = d3.pointer(event, d3Container.node());
		const tip = d3Container._add('div.cfc-tip').style('width', `${TIP_WIDTH}px`);
		const head = tip._add('div.cfc-tip-head');
		head._add('span.cfc-tip-title').text(title);
		head._add('span.cfc-tip-value').text(value ?? '');
		const lines = tip._add('div.cfc-tip-rows')._add(
			'div.cfc-tip-row',
			rows.map((row, id) => ({ ...row, id }))
		);
		lines
			._add('span.cfc-dot', (row) => (row.color ? [row] : []))
			.style('background', (row) => row.color);
		lines._add('span.cfc-tip-name', (row) => [row]).text((row) => row.name);
		lines._add('span.cfc-tip-number', (row) => [row]).text((row) => row.value);
		tip._add('div.cfc-tip-note', note ? [note] : []).text(note);
		return this.placeTip(tip, x, y, this.keepClear(event, d));
	}

	/**
	 * The elements that the tooltip must not cover: the label of the mark under the pointer. Charts with labels
	 * outside their marks, or with text in the middle, add those.
	 */
	keepClear(event) {
		const mark = event.currentTarget;
		if (!mark || mark.matches('svg, canvas')) return [];
		const texts = [...mark.querySelectorAll('text')];
		const isText = !texts.length && mark instanceof HTMLElement && mark.textContent.trim();
		return isText ? [mark] : texts;
	}

	/** The labels in a separate layer that belong to an item. */
	labelsOf(selector, id) {
		const labels = this.getState().chart.selectAll(selector);
		return labels.filter((label) => (label.labelOf ?? label.id) === id).nodes();
	}

	/**
	 * Places the tooltip below and to the right of the pointer. If it would cover an element that must stay
	 * clear, or leave the window, it moves to the nearest place where it doesn't.
	 */
	placeTip(tip, x, y, elements) {
		const { d3Container, svgWidth } = this.getState();
		const frame = d3Container.node().getBoundingClientRect();
		const height = tip.node().offsetHeight;
		const clear = elements
			.map((element) => element.getBoundingClientRect())
			.filter((box) => box.width > 0)
			.map((box) => ({
				left: box.left - frame.left - TIP_GAP,
				right: box.right - frame.left + TIP_GAP,
				top: box.top - frame.top - TIP_GAP,
				bottom: box.bottom - frame.top + TIP_GAP
			}));
		const pointer = {
			left: x - TIP_GAP,
			right: x + TIP_GAP,
			top: y - TIP_GAP,
			bottom: y + TIP_GAP
		};
		const inside = (left) => Math.max(0, Math.min(left, svgWidth - TIP_WIDTH));
		const [usual, ...lefts] = [
			x + TIP_BESIDE,
			x - TIP_BESIDE - TIP_WIDTH,
			...clear.flatMap(({ left, right }) => [right, left - TIP_WIDTH])
		].map(inside);
		const tops = [
			y + TIP_BELOW,
			y - TIP_ABOVE - height,
			y - height / 2,
			...clear.flatMap(({ top, bottom }) => [bottom, top - height])
		];
		const places = d3.cross([usual, ...lefts], tops, (left, top) => ({
			left,
			top,
			right: left + TIP_WIDTH,
			bottom: top + height
		}));
		const free = places.filter((place) => ![pointer, ...clear].some((box) => isOver(place, box)));
		const costOf = (place) => {
			if (place === places[0] && !hiddenPart(place, frame)) return 0;
			const across = Math.max(place.left - x, 0, x - place.right);
			const down = Math.max(place.top - y, 0, y - place.bottom);
			const detour = place.left === usual ? 0 : SIDE_DETOUR;
			return Math.hypot(across, down) + detour + hiddenPart(place, frame) * 1000;
		};
		const { left, top } = d3.least(free, costOf) ?? places[0];
		return tip.style('left', `${left}px`).style('top', `${top}px`);
	}

	// ---- dragging ----

	/** Stores the position where a drag or a click starts. */
	startBrush({ clientX, clientY }) {
		this.setState({ brushing: true, brushStart: { clientX, clientY } });
		this.getState().store.isLive = true;
	}

	/**
	 * Removes the tooltip and the mark below the pointer. During a drag, d3 keeps the mouse events from the chart, so
	 * both would stay where the drag started.
	 */
	clearHover() {
		const { svg } = this.getState();
		[svg, svg.selectAll('.cfc-brush')].map((part) => part.dispatch('mouseleave'));
	}

	/** Ends the drag, and returns whether it was only a click. */
	stopBrush({ clientX, clientY }) {
		const { brushStart, store } = this.getState();
		this.setState({ brushing: false });
		store.isLive = false;
		return Math.hypot(clientX - brushStart.clientX, clientY - brushStart.clientY) < PRESS_REACH;
	}
}

/** Whether two boxes overlap. */
export const isOver = (a, b) =>
	a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** The height of the part of a box that is above or below the window. */
const hiddenPart = ({ top, bottom }, frame) =>
	Math.max(0, -frame.top - top) + Math.max(0, frame.top + bottom - window.innerHeight);

/**
 * Adds missing elements, removes extra ones, and returns the elements that match the data. `leave` can
 * delay the removal by setting `isLeaving` on them.
 */
d3.selection.prototype._add = function (classSelector, data, leave = (gone) => gone.remove()) {
	const [tag, className] = classSelector.split('.');
	const inherit = (d) => [d ?? className];
	return this.selectAll(function () {
		return Array.from(this.children ?? []).filter(
			(child) => child.classList.contains(className) && !child.isLeaving
		);
	})
		.data(data ?? inherit, (d, i) => d?.id ?? i)
		.join(tag, undefined, leave)
		.attr('class', className);
};
