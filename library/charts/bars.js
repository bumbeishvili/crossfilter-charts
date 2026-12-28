import * as d3 from 'd3';
import { Chart } from './chart.js';
import { fitText } from './text.js';

const ROW_HEIGHT = 34;
const BAR_HEIGHT = 6;
const SEARCH_HEIGHT = 44;
const MANY = 30; // with more values than this there is a search box

/**
 * One row for each value, the largest first: its name and number over a bar. It shows as many as there
 * is room for. The picked ones stay on the list, and a search finds the others.
 */
export class Bars extends Chart {
	constructor(ownAttrs) {
		super({
			field: null,
			height: 260,
			limit: null,
			search: null,
			words: '',
			marginTop: 0,
			marginBottom: 0,
			...ownAttrs
		});
	}

	openViews() {
		return [this.openView([this.getState().field])];
	}

	hasSearch() {
		const { search, field } = this.getState();
		return search ?? this.fieldOf(field).size > MANY;
	}

	leastHeight() {
		const { height, limit, field } = this.getState();
		const rows = Math.min(limit ?? Infinity, this.fieldOf(field).size);
		return Math.min(height, rows * ROW_HEIGHT) + (this.hasSearch() ? SEARCH_HEIGHT : 0);
	}

	measure() {
		super.measure();
		this.setState({ marginTop: this.hasSearch() ? SEARCH_HEIGHT : 0 });
		this.setSize();
	}

	read() {
		const { views, field: name, limit, chartHeight, words } = this.getState();
		const [view] = views;
		const field = this.fieldOf(name);
		const room = Math.min(limit ?? Infinity, Math.max(1, Math.floor(chartHeight / ROW_HEIGHT)));
		const wanted = words.trim().toLowerCase();
		const picks = this.picksOf(name).filter((code) => code < field.size);
		const found = d3
			.range(field.size)
			.filter(
				(code) =>
					!picks.includes(code) && (!wanted || field.names[code].toLowerCase().includes(wanted))
			);
		const amounts = this.amountsOf(view);
		const best = field.isOrdered ? found : largest(found, amounts, room);
		const shown = [...picks, ...best].slice(0, Math.max(room, picks.length && 1));
		const sorted = field.isOrdered ? d3.sort(shown) : d3.sort(shown, (code) => -amounts(code));
		return sorted.map((code) => ({
			id: code,
			name: field.names[code],
			...this.amountOf(view, code)
		}));
	}

	/** The value of each code, without the parts, for finding the largest among many. */
	amountsOf({ counts, sums, known, parts }) {
		const { sum, average } = this.getState();
		if (average) return (code) => (known[code] ? sums[code] / known[code] : -Infinity);
		const amounts = sum ? sums : counts;
		return (code) => {
			let total = 0;
			for (let part = 0; part < parts; part++) total += amounts[code * parts + part];
			return total;
		};
	}

	draw() {
		const { chart, data, chartWidth, field: name } = this.getState();
		if (this.hasSearch()) this.drawSearch();
		const { icons } = this.fieldOf(name);
		const x = d3
			.scaleLinear()
			.domain([0, d3.max(data, (d) => d.value) || 1])
			.range([0, chartWidth]);
		const items = data.map((d, row) => ({ ...d, row, order: row / data.length }));
		const rows = this.asButtons(chart._add('g.bar-row', items), name).attr('opacity', (d) =>
			this.opacityOf(name, d.id)
		);
		const isNew = function () {
			return !this.hasAttribute('transform');
		};
		// A row that was not on the list yet appears in its place. The others move there.
		rows.filter(isNew).attr('transform', (d) => `translate(0,${d.row * ROW_HEIGHT})`);
		this.animate(rows.filter((d) => d)).attr(
			'transform',
			(d) => `translate(0,${d.row * ROW_HEIGHT})`
		);

		rows
			._add('rect.hit-area', (d) => [d])
			.attr('width', chartWidth)
			.attr('height', ROW_HEIGHT)
			.attr('fill', 'transparent');
		const style = (texts) =>
			texts.attr('y', 15).attr('font-size', 13).attr('fill', 'var(--cfc-ink)');
		const marks = rows
			._add('g.bar-icon', (d) => (icons?.[d.name] ? [d] : []))
			.attr('transform', 'translate(0,3)')
			.attr('stroke', 'var(--cfc-accent)');
		this.drawIcons(marks, (d) => this.iconOf(icons[d.name]), 15);
		const indent = icons ? 22 : 0;
		const room = (d) => chartWidth - indent - 12 - this.widthOf(this.formatValue(d.value), 13, 600);
		rows
			._add('text.bar-name', (d) => [d])
			.call(style)
			.attr('x', indent)
			.text((d) => fitText(d.name, room(d), this.textStyle(13)));
		const numbers = rows
			._add('text.bar-value', (d) => [d])
			.call(style)
			.attr('x', chartWidth)
			.attr('text-anchor', 'end')
			.attr('font-weight', 600);
		const { sum, average } = this.getState();
		this.writeNumbers(
			numbers,
			(d) => d.value,
			(value) => this.formatValue(sum || average ? value : Math.round(value))
		);

		rows
			._add('rect.track', (d) => [d])
			.attr('y', 21)
			.attr('width', chartWidth)
			.attr('height', BAR_HEIGHT)
			.attr('fill', 'var(--cfc-raised)');
		const parts = rows
			._add('rect.part', (d) => d.parts.map((part) => ({ ...part, order: d.order })))
			.attr('y', 21)
			.attr('height', BAR_HEIGHT)
			.attr('fill', (d) => d.color);
		this.animate(parts)
			.attr('x', (d) => x(Math.max(0, d.from)))
			.attr('width', (d) => Math.max(0, x(Math.max(0, d.to)) - x(Math.max(0, d.from))));
		chart
			._add('text.nothing', data.length ? [] : ['nothing'])
			.attr('y', 20)
			.attr('font-size', 13)
			.attr('fill', 'var(--cfc-muted)')
			.text('Nothing with these letters');
	}

	drawSearch() {
		const { d3Container, field, words } = this.getState();
		const { label, size } = this.fieldOf(field);
		d3Container
			._add('input.cfc-search')
			.attr('type', 'search')
			.attr('placeholder', `Search ${d3.format(',')(size)} values`)
			.attr('aria-label', `Search in ${label}`)
			.property('value', words)
			.on('input', (event) => {
				this.setState({ words: event.target.value });
				this.withoutMotion(() => this.render());
			});
	}
}

/** The codes with the largest amounts, without sorting all of them. */
function largest(codes, amounts, count) {
	const best = [];
	codes.map((code) => {
		const amount = amounts(code);
		if (best.length === count && amount <= best.at(-1).amount) return;
		const place = d3.bisector((d) => -d.amount).right(best, -amount);
		best.splice(place, 0, { code, amount });
		if (best.length > count) best.pop();
	});
	return best.map(({ code }) => code);
}
