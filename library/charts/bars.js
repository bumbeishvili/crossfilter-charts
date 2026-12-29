import * as d3 from 'd3';
import { injectStyle } from '../style.js';
import { ChartBar } from 'lucide';
import { RankedChart } from './ranked-chart.js';
import { fitText } from './text.js';

const ROW_HEIGHT = 34;
const BAR_HEIGHT = 6;
const SEARCH_HEIGHT = 44;
const FEW = 10; // up to this many values are all shown. A field with more gets a search box
const USUAL_HEIGHT = 260; // of a chart that doesn't show all values

const CSS = `
.cfc-search { box-sizing: border-box; position: absolute; z-index: 1; top: 0; left: 0; width: 100%; height: 34px; padding: 0 12px; font: inherit; font-size: 13px; color: var(--cfc-ink); background: var(--cfc-raised); border: 1px solid transparent; border-radius: var(--cfc-small-radius); }
.cfc-search::placeholder { color: var(--cfc-muted); opacity: 1; }
`;

/**
 * One row for each value, largest first, with its name and number above a bar. It shows as many rows as
 * fit. Selected values stay in the list, and the search finds the others.
 */
export class Bars extends RankedChart {
	constructor(ownAttrs) {
		super({
			field: null,
			height: null,
			limit: null,
			search: null,
			words: '',
			marginTop: 0,
			marginBottom: 0,
			...ownAttrs
		});
	}

	hasSearch() {
		const { search, field } = this.getState();
		return search ?? this.fieldOf(field).size > FEW;
	}

	leastHeight() {
		const { height, limit, field } = this.getState();
		const rows = Math.min(limit ?? Infinity, this.fieldOf(field).size);
		const most = height ?? (rows > FEW ? USUAL_HEIGHT : Infinity);
		return Math.min(most, rows * ROW_HEIGHT) + (this.hasSearch() ? SEARCH_HEIGHT : 0);
	}

	measure() {
		super.measure();
		this.setState({ marginTop: this.hasSearch() ? SEARCH_HEIGHT : 0 });
		this.setSize();
	}

	read() {
		const { limit, chartHeight, words } = this.getState();
		const room = Math.min(limit ?? Infinity, Math.max(1, Math.floor(chartHeight / ROW_HEIGHT)));
		const wanted = words.trim().toLowerCase();
		return this.ranked(room, (name) => !wanted || name.toLowerCase().includes(wanted));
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
		const rows = this.marks(chart, 'g.bar-row', items, {
			opacityOf: (d) => this.opacityOf(name, d.id)
		});
		this.asButtons(rows, name);
		this.move(rows, (places) =>
			places.attr('transform', (d) => `translate(0,${d.row * ROW_HEIGHT})`)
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
		this.move(parts, (places) =>
			places
				.attr('x', (d) => x(Math.max(0, d.from)))
				.attr('width', (d) => Math.max(0, x(Math.max(0, d.to)) - x(Math.max(0, d.from))))
		);
		chart
			._add('text.nothing', data.length ? [] : ['nothing'])
			.attr('y', 20)
			.attr('font-size', 13)
			.attr('fill', 'var(--cfc-muted)')
			.text('No matches');
	}

	drawSearch() {
		injectStyle('search', CSS);
		const { d3Container, field, words } = this.getState();
		const { label, size } = this.fieldOf(field);
		d3Container
			._add('input.cfc-search')
			.attr('type', 'search')
			.attr('placeholder', `Search ${d3.format(',')(size)} values`)
			.attr('aria-label', `Search ${label}`)
			.property('value', words)
			.on('input', (event) => {
				this.setState({ words: event.target.value });
				this.withoutMotion(() => this.render());
			});
	}
}

export const types = {
	bars: {
		Chart: Bars,
		icon: ChartBar,
		width: 4,
		shared: ['color', 'sum', 'average'],
		fields: { field: { accepts: ['category', 'list'] } },
		options: {
			limit: { type: 'number', default: null },
			search: { type: 'boolean', default: null }
		},
		heading: '{field}',
		about:
			'The most common values, ranked by number of {rows}. Click one or more rows to filter by them.'
	}
};
