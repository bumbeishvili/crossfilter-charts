import * as d3 from 'd3';
import { fitText } from './text.js';
import { RangeChart } from './range-chart.js';

const LABEL_SIZE = 12.5;
const MOST_LABEL_WIDTH = 0.34; // of the chart

/**
 * One row for each value of the category `y`, along the bins of `x`. The brush selects a range of `x`, and
 * the names on the left select values of `y`. Subclasses implement `drawRow()`.
 */
export class RowsChart extends RangeChart {
	constructor(ownAttrs) {
		super({ x: null, y: null, limit: 10, hasLevels: false, marginTop: 4, ...ownAttrs });
	}

	rangeField() {
		return this.fieldOf(this.getState().x);
	}

	/** The field used for counting. Its bins can be finer than the bins used for filtering. */
	countedField() {
		return this.rangeField();
	}

	rowField() {
		return this.fieldOf(this.getState().y);
	}

	leastHeight() {
		return Math.max(
			this.getState().height,
			Math.min(this.getState().limit, this.rowField().size) * 34 + 30
		);
	}

	openViews() {
		return [this.getState().store.view({ fields: [this.rowField(), this.countedField()] })];
	}

	/** Rows of `y`: { id, name, value, color, counts: how many rows each bin of `x` has }. */
	read() {
		const { views, limit } = this.getState();
		const [{ counts, across }] = views;
		const field = this.rowField();
		const colors = this.colorsOf(field);
		return d3.range(Math.min(limit, field.size)).map((code) => {
			const own = counts.subarray(code * across, (code + 1) * across - 1);
			return {
				id: code,
				name: field.names[code],
				color: field.isOrdered || field.colors ? colors[code] : 'var(--cfc-accent)',
				counts: Array.from(own),
				value: d3.sum(own)
			};
		});
	}

	emptied(data) {
		return data.map((d) => ({ ...d, value: 0, counts: d.counts.map(() => 0) }));
	}

	extent() {
		return [0, 1];
	}

	measure() {
		super.measure();
		const { svgWidth, data, limit } = this.getState();
		const names = data.length
			? data.map(({ name }) => name)
			: this.rowField().names.slice(0, limit);
		const widest = d3.max(names, (name) => this.widthOf(name, LABEL_SIZE, 600)) ?? 0;
		this.setState({ marginLeft: Math.ceil(Math.min(svgWidth * MOST_LABEL_WIDTH, widest)) + 12 });
		this.setSize();
	}

	drawMarks() {
		const { chart, data, chartHeight, marginLeft } = this.getState();
		const height = chartHeight / Math.max(1, data.length);
		const name = this.rowField().name;
		const picks = this.picksOf(name);
		const labels = chart
			._add('g.row-label-layer')
			._add('g.row-label', data)
			.attr('transform', (d, i) => `translate(${-marginLeft},${i * height})`)
			.call((groups) => this.asButtons(groups, name));
		labels
			._add('rect.hit-area', (d) => [d])
			.attr('width', marginLeft - 4)
			.attr('height', height)
			.attr('fill', 'transparent');
		labels
			._add('text.row-name', (d) => [d])
			.attr('y', height / 2)
			.attr('dy', '0.35em')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', (d) => (picks.includes(d.id) ? 700 : 500))
			.attr('fill', (d) =>
				picks.length && !picks.includes(d.id) ? 'var(--cfc-muted)' : 'var(--cfc-ink)'
			)
			.text((d) => fitText(d.name, marginLeft - 12, this.textStyle(LABEL_SIZE, 600)));
		this.drawRows(chart._add('g.row-layer'), height, (d) =>
			picks.length && !picks.includes(d.id) ? 0.25 : 1
		);
	}

	rowAt(event) {
		const { chart, data, chartHeight } = this.getState();
		const row = Math.floor((d3.pointer(event, chart.node())[1] / chartHeight) * data.length);
		return data[Math.min(data.length - 1, Math.max(0, row))];
	}

	keepClear(event) {
		return this.labelsOf('.row-name', this.rowAt(event)?.id);
	}

	isOnMark() {
		return false;
	}
}
