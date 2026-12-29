import { Table2 } from 'lucide';
import { colorsOf, applyTheme, themeOf } from '../themes.js';
import { isStill } from '../charts/chart.js';
import { textWidth } from '../charts/text.js';
import { checkField } from '../check.js';
import { injectStyle } from '../style.js';
import { make } from './elements.js';

const ROW_HEIGHT = 36;
const HEAD_HEIGHT = 38;
const SPARE_ROWS = 3;
const TALLEST = 6_000_000; // pixels, a little below the maximum element height in browsers
const LINE = 40; // pixels, for mouse wheels that report lines
const SETTLE_MS = 120;
const MOVE_MS = 400;
const LEAVE_MS = 240;
const MOST_WIDTH = 190;
const TEXT_WIDTH = 220;
const NARROW = 640;
const NARROW_TEXT_WIDTH = 170;
// The last days of the months are the widest dates.
const WIDE_DATES = Array.from({ length: 12 }, (_, month) => new Date(Date.UTC(2020, month, 28)));
const ARROWS = { ascending: ' ↑', descending: ' ↓', none: '' };

const CSS = `
.cfc-table { position: relative; margin: 0 -18px -18px; overflow: auto; border-top: 1px solid var(--cfc-line); border-radius: 0 0 var(--cfc-radius) var(--cfc-radius); font-size: 13.5px; }
.cfc-view { position: sticky; top: 0; overflow: hidden; }
.cfc-rows { will-change: transform; }
.cfc-table-head, .cfc-row { display: grid; align-items: center; }
.cfc-table-head { position: relative; z-index: 2; height: 38px; background: var(--cfc-panel); border-bottom: 1px solid var(--cfc-line); }
.cfc-row { height: 36px; border-bottom: 1px solid var(--cfc-line); }
.cfc-row:hover { background: var(--cfc-raised); }
.cfc-gone { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.cfc-gone .cfc-row { position: absolute; left: 0; right: 0; }
.cfc-cell { min-width: 0; padding: 0 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cfc-cell:first-child { padding-left: 18px; }
.cfc-cell.is-number { text-align: right; }
.cfc-board .cfc-sort { display: inline-flex; gap: 5px; align-items: center; max-width: 100%; font-weight: 650; }
.cfc-sort span { overflow: hidden; text-overflow: ellipsis; }
.cfc-sort:hover { color: var(--cfc-accent); }
.cfc-board .cfc-pick { max-width: 100%; overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; }
.cfc-board .cfc-pick:hover, .cfc-cell a:hover { text-decoration: underline; text-underline-offset: 3px; }
.cfc-pick i { display: inline-block; width: 10px; height: 10px; margin-right: 7px; border-radius: 3px; }
.cfc-cell a { color: inherit; text-decoration: none; }
.cfc-more { color: var(--cfc-muted); }
.cfc-nothing { padding: 18px; color: var(--cfc-muted); }
@container (max-width: 640px) {
	.cfc-table { margin: 0 -15px -15px; }
}
`;

/**
 * The rows that pass the filters. Only the visible rows are in the DOM, so it can handle millions. It has the
 * same methods as a chart: `new Table().container('#box').store(store).columns(['name']).render()`.
 */
export class Table {
	constructor() {
		const attrs = {
			container: null,
			store: null,
			theme: themeOf('clean'),
			color: null,
			columns: null,
			sort: null,
			height: 480,
			title: '',
			rowsName: 'rows',
			mainColor: null,
			onShow: () => {},
			top: 0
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
		if (!this.getState().scroller) this.mount();
		const before = this.placesNow();
		this.readRows();
		this.setState({ top: 0 });
		this.getState().scroller.scrollTop = 0;
		this.setState({ lastScroll: 0 });
		this.drawHead();
		this.draw();
		this.moveFrom(before);
		return this;
	}

	/** The rows in the DOM and their distance from the top, by row number. */
	placesNow() {
		const { rows, view, store } = this.getState();
		if (store.isLive || isStill()) return null;
		const start = view.getBoundingClientRect().top;
		return new Map(
			[...rows.children]
				.filter(({ dataset }) => dataset.row)
				.map((element) => [
					element.dataset.row,
					{ element, top: element.getBoundingClientRect().top - start }
				])
		);
	}

	/**
	 * After a filter or a sort: remaining rows move to their new positions, new rows fade in, and the
	 * others fade out.
	 */
	moveFrom(before) {
		const now = this.placesNow();
		if (!before?.size || !now) return;
		const { view } = this.getState();
		const timing = { duration: MOVE_MS, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' };
		[...now].map(([row, { element, top }]) => {
			const last = before.get(row);
			if (!last) return element.animate({ opacity: [0, 1] }, timing);
			if (last.top === top) return null;
			return element.animate({ transform: [`translateY(${last.top - top}px)`, 'none'] }, timing);
		});
		const gone = [...before].filter(([row]) => !now.has(row)).map(([, place]) => place);
		if (!gone.length) return;
		const layer = make('div.cfc-gone', { 'aria-hidden': 'true' });
		gone.map(({ element, top }) => {
			element.style.top = `${top}px`;
			layer.append(element);
		});
		view.append(layer);
		layer
			.animate({ opacity: [1, 0] }, { duration: LEAVE_MS, fill: 'forwards' })
			.finished.then(() => layer.remove());
	}

	mount() {
		const { container, store, theme, height, sort, title } = this.getState();
		injectStyle();
		injectStyle('table', CSS);
		const box = typeof container === 'string' ? document.querySelector(container) : container;
		if (!box.closest('[data-cfc-theme]')) applyTheme(box, theme);
		const head = make('div.cfc-table-head', { role: 'row' });
		const rows = make('div.cfc-rows');
		const view = make('div.cfc-view', {}, head, rows);
		const spacer = make('div');
		const scroller = make(
			'div.cfc-table',
			{
				role: 'table',
				'aria-label': title,
				tabindex: 0,
				style: `height: ${height}px; max-height: 80vh`
			},
			view,
			spacer
		);
		box.append(scroller);
		scroller.addEventListener('scroll', () => this.scrolled());
		if (sort)
			this.setState({ sorted: { name: sort.replace(/^-/, ''), descending: sort.startsWith('-') } });
		this.setState({ scroller, head, rows, view, spacer, lastScroll: 0 });

		const resizer = new ResizeObserver(() => {
			this.drawHead();
			this.draw();
		});
		resizer.observe(scroller);
		// Reading a million rows takes a few milliseconds, so a table that is out of view doesn't do it.
		const watcher = new IntersectionObserver(
			(entries) => {
				const isActive = entries.at(-1).isIntersecting;
				const wasStale = this.getState().isStale;
				this.setState({ isActive, isStale: isActive ? false : wasStale });
				if (!isActive || !wasStale) return;
				this.render();
				this.getState().onShow();
			},
			{ rootMargin: '300px' }
		);
		watcher.observe(scroller);
		const stop = store.onChange(() =>
			this.getState().isActive === false ? this.setState({ isStale: true }) : this.render()
		);
		this.setState({ stops: [stop, () => resizer.disconnect(), () => watcher.disconnect()] });
	}

	destroy() {
		const { stops = [], scroller } = this.getState();
		stops.map((stop) => stop());
		scroller?.remove();
	}

	restyle(theme) {
		this.setState({ theme });
		this.widths = null; // the widths depend on the font
		this.drawHead();
		this.draw();
	}

	readRows() {
		const { store, sorted } = this.getState();
		this.setState({ order: store.rows({ sort: sorted?.name, descending: sorted?.descending }) });
	}

	/** The width a column needs for its heading and most common values. Text columns share the rest. */
	widthOf(field) {
		this.widths ??= new Map();
		if (!this.widths.has(field)) {
			const { font } = this.getState().theme;
			const measure = (text, weight) => textWidth(text, { size: 13.5, weight, font });
			const samples = field.edges
				? field.isDate
					? WIDE_DATES.map(field.format)
					: field.edges.slice(-4).map(field.format)
				: field.names.slice(0, 16).map((name) => name + (field.type === 'list' ? ' +12' : ''));
			const widest = Math.max(
				measure(field.label, 650) + 16,
				...samples.map(
					(text) => measure(text, 400) + (field.name === this.getState().color ? 18 : 0)
				)
			);
			this.widths.set(field, Math.min(MOST_WIDTH, Math.ceil(widest) + 24));
		}
		return this.widths.get(field);
	}

	/** The columns that fit. If there isn't room for all, the last ones are left out. */
	shownColumns() {
		const { store, columns, scroller } = this.getState();
		const names =
			columns ??
			[...store.fields.values()].filter(({ name }) => !name.includes('.')).map(({ name }) => name);
		const room = scroller.clientWidth;
		const isNarrow = room < NARROW;
		return names
			.map((name) => store.field(name))
			.reduce(
				(all, field) => {
					const width =
						field.type === 'text'
							? isNarrow
								? NARROW_TEXT_WIDTH
								: TEXT_WIDTH
							: this.widthOf(field);
					if (all.used + width > room && all.columns.length) return { ...all, used: Infinity };
					return { used: all.used + width, columns: [...all.columns, { field, width }] };
				},
				{ used: 0, columns: [] }
			).columns;
	}

	drawHead() {
		const { head, sorted, view, scroller } = this.getState();
		const shown = this.shownColumns();
		const fields = shown.map(({ field }) => field);
		const hasText = fields.some(({ type }) => type === 'text');
		const track = ({ field, width }) =>
			field.type === 'text'
				? `minmax(${width}px, 1fr)`
				: hasText
					? `${width}px`
					: `minmax(${width}px, ${width}fr)`;
		this.setState({ fields, template: shown.map(track).join(' ') });
		head.style.gridTemplateColumns = this.getState().template;
		view.style.height = `${scroller.clientHeight}px`;
		head.replaceChildren(
			...fields.map((field) => {
				const direction =
					sorted?.name === field.name ? (sorted.descending ? 'descending' : 'ascending') : 'none';
				return make(
					`div.cfc-cell${field.type === 'number' ? '.is-number' : ''}`,
					{ role: 'columnheader', 'aria-sort': direction },
					make(
						'button.cfc-sort',
						{ onclick: () => this.sortBy(field) },
						make('span', {}, field.label),
						ARROWS[direction]
					)
				);
			})
		);
	}

	/** The first click sorts, the second reverses the order, and the third restores the original order. */
	sortBy(field) {
		const { sorted } = this.getState();
		const isLargestFirst = field.type === 'number' || field.type === 'date';
		const next =
			sorted?.name !== field.name
				? { name: field.name, descending: isLargestFirst }
				: sorted.descending === isLargestFirst
					? { name: field.name, descending: !isLargestFirst }
					: null;
		this.setState({ sorted: next });
		if (field.load && !field.isLoaded) return field.load().then(() => this.render());
		return this.render();
	}

	/** The height of all rows, and of the scrolled element, which browsers limit. */
	heights() {
		const { order, scroller } = this.getState();
		const real = order.length * ROW_HEIGHT + HEAD_HEIGHT;
		const seen = scroller.clientHeight;
		const scrolled = Math.min(TALLEST, real);
		return {
			furthest: Math.max(0, real - seen),
			furthestScroll: Math.max(0, scrolled - seen),
			seen,
			scrolled
		};
	}

	/**
	 * Follows the scroll bar. With millions of rows, the scrolled element is shorter than all rows together.
	 * Small scroll steps then move the rows by the same number of pixels, and dragging the bar moves them in proportion.
	 */
	scrolled() {
		const { scroller, lastScroll, top, isSettling } = this.getState();
		if (isSettling) return this.setState({ isSettling: false, lastScroll: scroller.scrollTop });
		const { furthest, furthestScroll, seen } = this.heights();
		const place = Math.max(0, Math.min(furthestScroll, scroller.scrollTop));
		const step = place - lastScroll;
		const isExact = furthest === furthestScroll;
		const isJump = Math.abs(step) > seen + LINE || place === 0 || place === furthestScroll;
		const next = isExact ? place : isJump ? (place / furthestScroll) * furthest : top + step;
		this.setState({ lastScroll: place, top: Math.max(0, Math.min(furthest, next)) });
		if (!isExact) {
			clearTimeout(this.timer);
			this.timer = setTimeout(() => this.settle(), SETTLE_MS);
		}
		return this.draw();
	}

	/** Moves the scroll bar to match the rows, because small steps make the two drift apart. */
	settle() {
		const { scroller, top } = this.getState();
		const { furthest, furthestScroll } = this.heights();
		const place = Math.round((top / furthest) * furthestScroll);
		// The bar only reaches either end when the rows do.
		const inside =
			top > 0 && top < furthest ? Math.max(1, Math.min(furthestScroll - 1, place)) : place;
		if (Math.abs(inside - scroller.scrollTop) < 1) return;
		this.setState({ isSettling: true });
		scroller.scrollTop = inside;
	}

	draw() {
		const { rows, spacer, order, top, fields, template, store } = this.getState();
		const { seen, scrolled } = this.heights();
		// The sticky view is part of the scrolled height, so subtract it.
		spacer.style.height = `${Math.max(0, scrolled - seen)}px`;
		const linked = fields.flatMap(({ link }) =>
			[...(link ?? '').matchAll(/\{(\w+)\}/g)].map(([, name]) => store.field(name))
		);
		const later = [...fields, ...linked].filter((field) => field?.load && !field.isLoaded);
		if (later.length) Promise.all(later.map((field) => field.load())).then(() => this.draw());

		const first = Math.floor(top / ROW_HEIGHT);
		const last = Math.min(order.length, first + Math.ceil(seen / ROW_HEIGHT) + SPARE_ROWS);
		rows.style.transform = `translateY(${-(top - first * ROW_HEIGHT)}px)`;
		if (!order.length)
			return rows.replaceChildren(
				make('div.cfc-nothing', {}, `No ${this.getState().rowsName} pass these filters.`)
			);
		const shown = Array.from(order.subarray(first, last));
		return rows.replaceChildren(
			...shown.map((row) =>
				make(
					'div.cfc-row',
					{ role: 'row', 'data-row': row, style: `grid-template-columns: ${template}` },
					...fields.map((field) => this.cellOf(field, row, store))
				)
			)
		);
	}

	cellOf(field, row, store) {
		const value = field.get(row);
		const isEmpty = value === null || value === undefined || value.length === 0;
		const cell = make(`div.cfc-cell${field.type === 'number' ? '.is-number' : ''}`, {
			role: 'cell'
		});
		if (isEmpty) return cell;
		if (field.type === 'list') cell.append(...this.listOf(field, value));
		else if (field.type === 'category') cell.append(this.pickOf(field, field.codes[row], value));
		else if (field.type === 'tree')
			cell.append(
				make(
					'button.cfc-pick',
					{ title: value, onclick: () => this.toggle(field, value) },
					value.split(' › ').at(-1)
				)
			);
		else if (field.link)
			cell.append(
				make(
					'a',
					{
						href: linkOf(field.link, value, row, store),
						target: '_blank',
						rel: 'noreferrer',
						title: value
					},
					value
				)
			);
		else cell.append(field.format(value));
		if (field.type === 'text' && !field.link) cell.title = value;
		return cell;
	}

	/**
	 * The first value of a list and the number of other values. Filtered values come first, to show why the
	 * row matches.
	 */
	listOf(field, values) {
		const picks = this.picksOf(field).map((code) => field.names[code]);
		const [first, ...others] = [
			...values.filter((value) => picks.includes(value)),
			...values.filter((value) => !picks.includes(value))
		];
		const code = field.names.indexOf(first);
		return [
			this.pickOf(field, code, first),
			others.length ? make('span.cfc-more', { title: others.join(', ') }, ` +${others.length}`) : ''
		];
	}

	pickOf(field, code, name) {
		const { color, theme } = this.getState();
		const hasDot = field.name === color;
		if (hasDot) this.dots ??= { theme: null };
		if (hasDot && this.dots.theme !== theme) this.dots = { theme, colors: colorsOf(field, theme) };
		return make(
			'button.cfc-pick',
			{ title: name, onclick: () => this.toggle(field, code) },
			hasDot && make('i', { style: `background: ${this.dots.colors[code]}` }),
			name
		);
	}

	picksOf(field) {
		const selection = this.getState().store.selection(field.name);
		return selection?.picks ?? [];
	}

	toggle(field, pick) {
		const picks = this.picksOf(field);
		const next = picks.includes(pick) ? picks.filter((other) => other !== pick) : [...picks, pick];
		this.getState().store.filter(field.name, next.length ? { picks: next } : null);
	}
}

/** Fills in a link: "https://example.com/{code}" gets the value of the field `code` in this row. */
const linkOf = (link, value, row, store) => {
	const address = link.replace(/\{(\w+)\}/g, (_, name) => {
		const field = store.field(name);
		return encodeURIComponent(name === 'value' ? value : (field?.get(row) ?? ''));
	});
	return /^(https?:|\/|#)/.test(address) ? address : `https://${address}`;
};

export const types = {
	table: {
		Chart: Table,
		icon: Table2,
		width: 12,
		shared: [],
		fields: {},
		options: {
			columns: { type: 'fields', default: null },
			sort: { type: 'string', default: null }
		},
		heading: '{Rows}',
		about:
			'All {rows} that match the filters. Click a column title to sort. Click a value to filter by it.',
		check: ({ sort }, path, store) =>
			sort ? checkField(store, `${path}.sort`, sort.replace(/^-/, '')) : []
	}
};
