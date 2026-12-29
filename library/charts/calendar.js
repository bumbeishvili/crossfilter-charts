import * as d3 from 'd3';
import { CalendarDays } from 'lucide';
import { Chart } from './chart.js';

const DAY = 86_400_000;
const WEEK = 7;
const NARROW = 460; // pixels, below which a row holds half a year
const YEAR_ROOM = 38;
const MONTH_ROOM = 18; // above the days
const ROW_GAP = 12;
const LARGEST = 18; // pixels, the size of a day
const GAP = 0.16; // between two days, as a share of their size
const PALEST = 0.12;
const LABEL_SIZE = 11.5;
const BUSIEST = 0.98; // days above this share all get the darkest color. Otherwise a few of them would make the rest pale

/** One square for each day, with a column for each week and a row for each year. A darker day has more rows. */
export class Calendar extends Chart {
	constructor(ownAttrs) {
		super({ field: null, years: 3, marginTop: 2, marginLeft: YEAR_ROOM, ...ownAttrs });
	}

	/**
	 * The field with one bin for each day. If the bins of the field are longer or shorter, this is a derived
	 * field.
	 */
	dayField() {
		const { field: name } = this.getState();
		const { edges } = this.fieldOf(name);
		return edges[1] - edges[0] === DAY ? this.fieldOf(name) : this.fieldOf(`${name}.day`);
	}

	filteredFields() {
		return [this.dayField()];
	}

	openViews() {
		return [this.openView([this.dayField()], { split: null })];
	}

	/** The rows of the calendar, each a year or half a year: { id, from, to }, as dates. */
	periods(width) {
		const { edges } = this.dayField();
		const months = width < NARROW ? 6 : 12;
		const last = new Date(edges.at(-1) - DAY).getUTCFullYear();
		const first = new Date(edges[0]).getUTCFullYear();
		const { years } = this.getState();
		const start = Date.UTC(Math.max(first, last - years + 1), 0);
		const steps = d3.utcMonths(new Date(start), new Date(Date.UTC(last + 1, 0)), months);
		return steps
			.map((from) => ({ id: +from, from, to: d3.utcMonth.offset(from, months) }))
			.filter(({ from, to }) => to > edges[0] && from < edges.at(-1));
	}

	/** The size of a day, for as many weeks as the longest row has. */
	sizeFor(width) {
		const { marginLeft } = this.getState();
		const weeks = d3.max(this.periods(width), ({ from, to }) => weekOf(to - DAY, from) + 1);
		return Math.min(LARGEST, (width - marginLeft) / weeks);
	}

	leastHeight() {
		const { width } = d3.select(this.getState().container).node().getBoundingClientRect();
		const rowHeight = MONTH_ROOM + WEEK * this.sizeFor(width) + ROW_GAP;
		return Math.ceil(this.periods(width).length * rowHeight);
	}

	read() {
		const [view] = this.getState().views;
		const { edges, names } = this.dayField();
		const { svgWidth } = this.getState();
		return this.periods(svgWidth).flatMap(({ from, to }, row) => {
			const start = Math.max(0, Math.round((from - edges[0]) / DAY));
			const end = Math.min(edges.length - 1, Math.round((to - edges[0]) / DAY));
			return d3.range(start, end).map((code) => ({
				id: code,
				name: names[code],
				row,
				week: weekOf(edges[code], from),
				weekday: weekdayOf(edges[code]),
				...this.amountOf(view, code)
			}));
		});
	}

	emptied(data) {
		return data;
	}

	draw() {
		const { chart, data, svgWidth, theme, average, hasEntered } = this.getState();
		const size = this.sizeFor(svgWidth);
		const rowHeight = MONTH_ROOM + WEEK * size + ROW_GAP;
		const filled = data.filter(({ count }) => count);
		const [low, high] = [0, BUSIEST].map((share) => d3.quantile(filled, share, (d) => d.value));
		const strength = (average ? d3.scaleLinear() : d3.scaleSqrt())
			.domain([average ? (low ?? 0) : 0, high || 1])
			.range([PALEST, 1])
			.clamp(true);
		const shade = d3.interpolateLab(theme.panel, theme.accent);
		const { name } = this.dayField();
		const layer = this.asRange(chart._add('g.day-layer'));
		const weeks = (d3.max(data, (d) => d.week) ?? 0) + 1;
		const days = layer
			._add(
				'rect.day',
				data.map((d) => ({ ...d, order: d.week / weeks }))
			)
			.attr('x', (d) => d.week * size)
			.attr('y', (d) => d.row * rowHeight + MONTH_ROOM + d.weekday * size)
			.attr('width', size * (1 - GAP))
			.attr('height', size * (1 - GAP))
			.attr('rx', Math.min(size / 4, theme.radius / 3));
		const picks = new Set(this.picksOf(name));
		this.animate(days)
			.attr('fill', (d) => (d.count && hasEntered ? shade(strength(d.value)) : 'var(--cfc-raised)'))
			.attr('opacity', (d) => (picks.size && !picks.has(d.id) ? 0.25 : 1));
		this.drawLabels(size, rowHeight);
	}

	/** The names of months and years, which select all of their days. */
	drawLabels(size, rowHeight) {
		const { chart, svgWidth } = this.getState();
		const { edges, size: days } = this.dayField();
		const rangeOf = (from, to) =>
			[from, to].map((date) => Math.max(0, Math.min(days, Math.round((date - edges[0]) / DAY))));
		const periods = this.periods(svgWidth);
		const months = periods.flatMap(({ from, to }, row) =>
			d3.utcMonths(from, to).map((month) => ({
				id: +month,
				name: d3.utcFormat('%B %Y')(month),
				label: d3.utcFormat('%b')(month),
				range: rangeOf(month, d3.utcMonth.offset(month, 1)),
				x: Math.ceil((month - from) / DAY / WEEK) * size,
				y: row * rowHeight + LABEL_SIZE
			}))
		);
		const years = periods.map(({ from }, row) => ({
			id: +from,
			name: String(from.getUTCFullYear()),
			label: String(from.getUTCFullYear()),
			range: rangeOf(d3.utcYear(from), d3.utcYear.offset(d3.utcYear(from), 1)),
			x: -YEAR_ROOM,
			y: row * rowHeight + MONTH_ROOM + LABEL_SIZE - 1
		}));
		const { name } = this.dayField();
		const labels = chart._add(
			'text.period',
			[...years, ...months].filter(({ range: [from, to] }) => to > from)
		);
		this.asButtons(labels, name, { pick: ({ range }) => this.toggleRange(range) })
			.attr('aria-pressed', ({ range }) => String(String(this.pickedRange()) === String(range)))
			.on('mousemove', null)
			.on('mouseleave', null)
			.attr('x', (d) => d.x)
			.attr('y', (d) => d.y)
			.attr('font-size', LABEL_SIZE)
			.attr('fill', 'var(--cfc-muted)')
			.text((d) => d.label);
	}

	pickedRange() {
		return this.getState().store.selection(this.dayField().name)?.range ?? null;
	}

	toggleRange(range) {
		const isPicked = String(this.pickedRange()) === String(range);
		this.getState().store.filter(this.dayField().name, isPicked ? null : { range });
	}

	/** Selects one day with a click, or several with a drag. The arrow keys move the selected day. */
	asRange(layer) {
		const { title, store } = this.getState();
		const { name, size } = this.dayField();
		const dayAt = (event) => d3.select(event.target).datum()?.id;
		return layer
			.attr('tabindex', 0)
			.attr('role', 'group')
			.attr('aria-label', `${title}. Use the arrow keys to select a day. Press Escape to clear it.`)
			.style('cursor', 'pointer')
			.on('mousemove', (event) => {
				const day = this.getState().data.find(({ id }) => id === dayAt(event));
				this.showTip(event, day ?? null);
			})
			.on('mouseleave', (event) => this.showTip(event, null))
			.on('pointerdown', (event) => {
				const start = dayAt(event);
				if (event.button || start === undefined) return;
				const isTouch = event.pointerType === 'touch'; // dragging a finger scrolls the page
				this.startBrush(event);
				let range = [start, start + 1];
				const move = (now) => {
					const day = dayAt(now);
					if (day === undefined || isTouch) return;
					const next = [Math.min(start, day), Math.max(start, day) + 1];
					if (String(next) === String(range)) return;
					range = next;
					store.soon([[name, { range }]]);
				};
				const end = (now) => {
					d3.select(window).on('.days', null);
					const isPress = this.stopBrush(now);
					if (now.type === 'pointercancel') return;
					if (isPress) this.toggleRange([start, start + 1]);
					else if (!isTouch) store.filter(name, { range });
				};
				d3.select(window)
					.on('pointermove.days', move)
					.on('pointerup.days', end)
					.on('pointercancel.days', end);
			})
			.on('keydown', (event) => {
				if (event.key === 'Escape') return store.filter(name, null);
				const step = { ArrowLeft: -WEEK, ArrowRight: WEEK, ArrowUp: -1, ArrowDown: 1 }[event.key];
				if (!step) return undefined;
				event.preventDefault();
				const { data } = this.getState();
				const from = this.pickedRange()?.[0] ?? data.at(-1).id - step;
				const day = Math.max(0, Math.min(size - 1, from + step));
				return store.filter(name, { range: [day, day + 1] });
			});
	}
}

/** 0 is Monday. */
const weekdayOf = (ms) => (Math.floor(ms / DAY) + 3) % WEEK;

/** The number of weeks between a day and the start of its row. */
const weekOf = (ms, start) => Math.floor(((ms - start) / DAY + weekdayOf(+start)) / WEEK);

export const types = {
	calendar: {
		Chart: Calendar,
		icon: CalendarDays,
		width: 6,
		shared: ['sum', 'average'],
		fields: { field: { accepts: ['date'] } },
		options: { years: { type: 'number', default: 3 } },
		heading: '{field}',
		about:
			'A darker day has {more}. Click a day, or drag across several days. Click the name of a month or a year to select all its days.'
	}
};
