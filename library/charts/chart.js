import * as d3 from 'd3';
import { injectStyle } from '../style.js';
import { applyTheme, colorsOf, themeOf } from '../themes.js';
import { MISSING } from '../data/fields.js';
import { iconOf } from '../icons.js';
import { forgetWidths, textWidth } from './text.js';

const TRANSITION_MS = 400;
const LEAVE_MS = 240; // what goes is gone before what comes is fully there
// When a chart enters, its marks start one after the other over WAVE_MS, and each grows for ENTER_MS.
const ENTER_MS = 800;
const WAVE_MS = 500;
const SEEN = 0.25; // the part of a chart that has to be in view before it enters
const EARLY = '300px'; // a chart starts to count when it is this far from the view
export const PRESS_REACH = 4; // a pointer that moved less than this pressed, and did not drag
const TIP_WIDTH = 230;
const TIP_BELOW = 18; // the pointer itself takes some room
const TIP_ABOVE = 10;
const TIP_GAP = 6; // between a tip and the words it must not cover
const FADED = 0.25; // marks that the filter leaves out
const MOST_COLORS = 8;
const MOST_ORDERED_COLORS = 24;

/** Whether the visitor asked for no motion. A link also works in Node, where nothing can move. */
export const isStill = () =>
	typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const formatCount = d3.format(',');
export const formatShare = (share) => (share > 0 && share < 0.01 ? '<1%' : d3.format('.0%')(share));

/**
 * What all charts share: settings that can be chained, `_add` for every element, a view of the store,
 * colours from the theme, a tip, a redraw when the size or a filter changes, and an entrance.
 *
 *   new Donut().container('#box').store(store).field('grade').color(null).render()
 *
 * A chart extends it with `openViews()`, which counts, `read()`, which turns counts into items, and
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
			color: null, // the category that divides the marks into colours
			mainColor: null, // the field that colours the whole board, whose colours no other field may take
			sum: null, // a number field to add up instead of counting rows
			average: null, // a number field to average instead
			height: 240, // the least height; a taller container is filled
			marginTop: 4,
			marginBottom: 4,
			marginRight: 0,
			marginLeft: 0,
			views: [],
			onShow: () => {}, // called when the chart comes back into view
			data: [],
			firstRender: true,
			isActive: true, // it is in view, or close to it
			hasEntered: false, // it has been in view, and shows its data
			isEntering: false, // true only while it is drawn for its entrance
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

	/** Prepares the container, starts to count, and listens to the store and to the size. */
	mount() {
		const { container, store, theme } = this.getState();
		if (!store)
			throw new Error(
				'crossfilter-charts: a chart needs a store. Call .store(store) before .render().'
			);
		injectStyle();
		const box = d3.select(container);
		if (box.empty())
			throw new Error(`crossfilter-charts: there is no element "${container}" for the chart.`);
		// Outside a board the chart brings its theme along.
		if (!box.node().closest('[data-cfc-theme]')) applyTheme(box.node(), theme);
		const d3Container = box._add('div.cfc-chart').style('min-height', `${this.leastHeight()}px`);
		this.setState({ d3Container, views: this.openViews() });

		const stopListening = store.onChange(() => (this.getState().isActive ? this.render() : null));
		const resizer = new ResizeObserver(() => this.resized());
		resizer.observe(d3Container.node());
		const stopWatching = [this.watchPlace(), this.watchEntrance()];
		document.fonts?.ready.then(() => {
			forgetWidths();
			if (this.getState().isActive && this.getState().d3Container) this.render();
		});
		this.setState({ stops: [stopListening, () => resizer.disconnect(), ...stopWatching] });
	}

	/** The height the chart asks for. A chart whose height follows from its data overrides it. */
	leastHeight() {
		return this.getState().height;
	}

	/** Counts only while the chart is in view or close to it, so that a long page costs little. */
	watchPlace() {
		const watcher = new IntersectionObserver(
			(entries) => {
				const isActive = entries.at(-1).isIntersecting;
				if (isActive === this.getState().isActive) return;
				this.setState({ isActive });
				this.getState().views.map((view) => (isActive ? view.resume() : view.pause()));
				if (!isActive) return;
				this.render();
				this.getState().onShow();
			},
			{ rootMargin: EARLY }
		);
		watcher.observe(this.getState().d3Container.node());
		return () => watcher.disconnect();
	}

	/** Lets the chart grow from empty when it first comes into view. */
	watchEntrance() {
		const watcher = new IntersectionObserver(
			(entries) => {
				const isSeen = entries.some(
					({ intersectionRatio, intersectionRect }) =>
						intersectionRatio >= SEEN || intersectionRect.height > window.innerHeight * SEEN
				);
				if (!isSeen) return;
				watcher.disconnect();
				if (this.getState().hasEntered) return;
				this.setState({ hasEntered: true, isEntering: true });
				this.render();
				this.setState({ isEntering: false });
			},
			{ threshold: [0.05, SEEN] }
		);
		watcher.observe(this.getState().d3Container.node());
		return () => watcher.disconnect();
	}

	resized() {
		const { d3Container, svgWidth, svgHeight, isActive } = this.getState();
		const { width, height } = d3Container.node().getBoundingClientRect();
		const hasChanged = Math.abs(width - svgWidth) >= 1 || Math.abs(height - svgHeight) >= 1;
		if (!hasChanged || !width || !isActive) return;
		// A new size moves everything at once; a transition would lag behind the edge of the card.
		this.withoutMotion(() => this.render());
	}

	/** Takes another theme. A chart that is out of view draws itself when it comes back. */
	restyle(theme) {
		this.setState({ theme });
		if (this.getState().isActive) this.withoutMotion(() => this.render());
	}

	withoutMotion(action) {
		this.setState({ isInstant: true });
		action();
		this.setState({ isInstant: false });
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

	/** The field with this name, with a clear error when the store does not have it. */
	fieldOf(name) {
		const field = this.getState().store.field(name);
		if (!field) throw new Error(`crossfilter-charts: the data has no field "${name}".`);
		return field;
	}

	/** The category that colours the marks: its first values, and the others as one. */
	colorField() {
		const { color, store } = this.getState();
		if (!color) return null;
		const field = this.fieldOf(color).nodes ? this.fieldOf(`${color}.1`) : this.fieldOf(color);
		return store.firstValues(field.name, field.isOrdered ? MOST_ORDERED_COLORS : MOST_COLORS);
	}

	/** Counts rows by one or two fields, divided by the colour field. */
	openView(fields, { split = this.colorField() } = {}) {
		const { store, sum, average } = this.getState();
		return store.view({ fields, split: average ? null : split, sum: sum ?? average });
	}

	openViews() {
		return [];
	}

	/** What one cell of a view holds: { count, value, parts: [{ id, name, color, from, to }] }. */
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

	/** One item for each value of a view's only field. The last code, for missing values, is left out. */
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

	/** Writes what the marks show: a number of rows, a sum or an average. */
	formatValue(value) {
		const { sum, average } = this.getState();
		return sum || average ? this.fieldOf(sum ?? average).format(value) : formatCount(value);
	}

	/** What the marks show, in words. */
	valueName() {
		const { sum, average, rowsName } = this.getState();
		if (sum) return `sum of ${this.fieldOf(sum).label}`;
		if (average) return `average ${this.fieldOf(average).label}`;
		return rowsName;
	}

	/** The data as it is drawn before the entrance: every item is there, with nothing in it. */
	emptied(data) {
		return data.map((d) => ({
			...d,
			value: 0,
			parts: d.parts?.map((part) => ({ ...part, from: 0, to: 0 }))
		}));
	}

	// ---- filtering ----

	/** The picked values of a field as codes, or as ids in a tree. */
	picksOf(name) {
		const selection = this.getState().store.selection(name);
		if (!selection) return [];
		return selection.range ? d3.range(...selection.range) : selection.picks;
	}

	/** Picks a value, or takes the pick back. */
	togglePick(name, code) {
		const picks = this.picksOf(name);
		const next = picks.includes(code) ? picks.filter((pick) => pick !== code) : [...picks, code];
		this.getState().store.filter(name, next.length ? { picks: next } : null);
	}

	/** Picks one value in each of two fields, or clears both when they are picked already. */
	togglePair(pairs) {
		const { store } = this.getState();
		const isPicked = pairs.every(([name, code]) => String(this.picksOf(name)) === String([code]));
		store.batch(pairs.map(([name, code]) => [name, isPicked ? null : { picks: [code] }]));
	}

	/** Makes each mark pick its value of a field, with the pointer and with the keyboard. */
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

	/** 1 for a mark that the filter keeps, and faint for the others. */
	opacityOf(name, code) {
		const picks = this.picksOf(name);
		return picks.length && !picks.includes(code) ? FADED : 1;
	}

	// ---- drawing ----

	/** Whether a change is shown as a movement. During a drag it is not, because it would lag behind. */
	isMoving() {
		const { firstRender, isEntering, isInstant, store } = this.getState();
		return !firstRender && !isInstant && !isStill() && (isEntering || !store.isLive);
	}

	/**
	 * The selection itself, or its transition when changes are shown as movements. In the entrance the
	 * `order` of an item, from 0 to 1, says when it starts.
	 */
	animate(selection, name) {
		if (!this.isMoving()) return selection.interrupt(name);
		const moving = selection.transition(name);
		if (this.getState().isEntering)
			return moving
				.ease(d3.easeCubicOut)
				.duration(ENTER_MS)
				.delay((d) => (d?.order ?? 0) * WAVE_MS);
		// A filter redraws every chart, so the first frame comes late. A slow start keeps it from jumping.
		return moving.ease(d3.easeCubicInOut).duration(TRANSITION_MS);
	}

	/**
	 * Marks that come and go with the data. New ones fade in, those that are left over fade out, and the
	 * others fade to the opacity they have now. `leaveTo` can also move those that go.
	 */
	marks(parent, classSelector, data, { opacityOf = () => 1, leaveTo } = {}) {
		const marks = parent._add(classSelector, data, (gone) => this.leave(gone, leaveTo));
		return this.fade(marks, opacityOf);
	}

	/** Fades marks to an opacity, and new ones from nothing. */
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

	/** Lets marks fade out before they are removed. `_add` does not count them any more. */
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
	 * Sets the places of marks with `place`: those of new ones at once, and the others move to theirs. A
	 * second movement of the same marks needs a `name`, or it would stop the first.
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

	/** Writes numbers into texts, and counts from the ones they showed before. The entrance starts at 0. */
	writeNumbers(texts, valueOf, format) {
		const isMoving = this.isMoving();
		const show = (text, value) => {
			text.shown = value;
			return format(value);
		};
		texts.interrupt('count');
		if (!isMoving)
			return texts.text(function (d) {
				return show(this, valueOf(d));
			});
		return this.animate(texts, 'count').textTween(function (d) {
			const next = valueOf(d);
			const between = d3.interpolateNumber(this.shown ?? next, next);
			return (t) => show(this, t === 1 ? next : between(t));
		});
	}

	/** In the entrance, shows marks only after the ones they describe have grown. */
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
	 * Draws paths from numbers, and moves each one from the numbers it had before to its new ones.
	 * Moving the finished path text instead would bend the arcs.
	 */
	morph(paths, numbersOf, draw, attribute = 'd') {
		const moving = this.animate(paths);
		const drawNow = function (d) {
			this.drawn = numbersOf(d);
			return draw(this.drawn);
		};
		if (!this.isMoving()) return paths.attr(attribute, drawNow);
		return moving.attrTween(attribute, function (d) {
			const next = numbersOf(d);
			// Another number of points cannot be moved one by one.
			const isAlike = this.drawn && this.drawn.length === next.length;
			const between = d3.interpolate(isAlike ? this.drawn : next, next);
			return (t) => {
				this.drawn = between(t);
				return draw(this.drawn);
			};
		});
	}

	/** Draws a Lucide icon in each group, `size` pixels large. `iconOf` gives the icon of the group's data. */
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

	/** The style of a text, for measuring it. */
	textStyle(size = 12, weight = 400) {
		return { size, weight, font: this.getState().theme.font };
	}

	widthOf(text, size, weight) {
		return textWidth(text, this.textStyle(size, weight));
	}

	// ---- the tip ----

	/** What the tip says about an item. */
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
		if (!d) return d3Container.selectAll('.cfc-tip').remove();
		const { title, value, rows = [], note } = this.tipOf(d);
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
		return this.placeTip(tip, x, y);
	}

	/** The elements that a tip must not cover, such as the words in the middle of a ring. */
	keepClear() {
		return [];
	}

	/** Puts a tip below the pointer. If it would cover something there, it goes just below or above that. */
	placeTip(tip, x, y) {
		const { d3Container, svgWidth } = this.getState();
		const frame = d3Container.node().getBoundingClientRect();
		const height = tip.node().offsetHeight;
		const left = Math.max(0, Math.min(x + 14, svgWidth - TIP_WIDTH));
		const inTheWay = this.keepClear()
			.map((element) => element.getBoundingClientRect())
			.filter((box) => box.right > frame.left + left && box.left < frame.left + left + TIP_WIDTH);
		const highest = d3.min(inTheWay, (box) => box.top) - frame.top - TIP_GAP;
		const lowest = d3.max(inTheWay, (box) => box.bottom) - frame.top + TIP_GAP;
		const usual = y + TIP_BELOW;
		const below = Math.max(usual, lowest);
		const above = Math.min(y - TIP_ABOVE, highest) - height;
		const isCovering = inTheWay.length > 0 && usual < lowest && usual + height > highest;
		const isAboveBetter = y - (above + height) < below - y && frame.top + above > 0;
		const top = isCovering ? (isAboveBetter ? above : below) : usual;
		return tip.style('left', `${left}px`).style('top', `${top}px`);
	}

	// ---- dragging ----

	/** Remembers where a drag or a press begins. */
	startBrush({ clientX, clientY }) {
		this.setState({ brushing: true, brushStart: { clientX, clientY } });
		this.getState().store.isLive = true;
	}

	/** Ends it, and says whether it was only a press. */
	stopBrush({ clientX, clientY }) {
		const { brushStart, store } = this.getState();
		this.setState({ brushing: false });
		store.isLive = false;
		return Math.hypot(clientX - brushStart.clientX, clientY - brushStart.clientY) < PRESS_REACH;
	}
}

/**
 * Adds the elements that are missing, lets those go that are left over, and gives back all that belong to
 * the data. `leave` can keep the ones that go for a while, if it sets `isLeaving` on them.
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
