import * as d3 from 'd3';
import { ChartScatter } from 'lucide';
import { placeAmongBins } from '../data/fields.js';
import { drawOnCanvas } from './canvas.js';
import { formatCount } from './chart.js';
import { GridChart } from './grid-chart.js';
import { rowColors, rowTip } from './rows.js';

const REACH = 12; // pixels, the maximum distance between the pointer and a dot
const FADED = 0.12;

/** One dot for each row, or for an even sample of them when there are many. Drawn on a canvas. */
export class Scatter extends GridChart {
	constructor(ownAttrs) {
		super({
			limit: 20_000,
			height: 340,
			marginBottom: 40,
			marginTop: 22,
			name: null,
			isExact: true,
			...ownAttrs
		});
	}

	openViews() {
		// This view counts the rows that the dots represent.
		return [this.getState().store.view({ fields: [], names: this.names() })];
	}

	/** The names of the fields on both axes. */
	names() {
		return ['x', 'y'].map((name) => this.side(name).field.name);
	}

	/** Whether a row can be one of the dots, by its position among the bins. */
	isShown() {
		return true;
	}

	read() {
		const { store, limit } = this.getState();
		const [xField, yField] = ['x', 'y'].map((name) => this.side(name).field);
		const colorOf = rowColors(this);
		const rows = store.sample(
			limit,
			this.names(),
			(row) =>
				!Number.isNaN(xField.values[row]) &&
				!Number.isNaN(yField.values[row]) &&
				this.isShown(xField.values[row], yField.values[row])
		);
		return rows.map((row) => ({
			id: row,
			x: placeAmongBins(xField, xField.values[row]),
			y: placeAmongBins(yField, yField.values[row]),
			color: colorOf(row)
		}));
	}

	emptied(data) {
		return data;
	}

	drawMarks() {
		const { svgHeight, data, alongX, alongY, chartWidth } = this.getState();
		this.drawNames();
		const box = this.pickedBox();
		const isIn = (d) =>
			!box || (d.x >= box.x[0] && d.x <= box.x[1] && d.y >= box.y[0] && d.y <= box.y[1]);
		// The more dots there are, the smaller and more transparent they are, so that dense areas stay readable.
		const crowd = data.length / (chartWidth * svgHeight);
		const radius = crowd > 0.25 ? 0.9 : crowd > 0.05 ? 1.4 : crowd > 0.01 ? 2 : 3.2;
		const strength = crowd > 0.05 ? 0.5 : 0.7;
		// In the entrance animation, the dots appear one after the other.
		drawOnCanvas(this, (pen, share) =>
			data.slice(0, Math.floor(data.length * share)).map((d) => {
				pen.globalAlpha = isIn(d) ? strength : FADED;
				pen.fillStyle = d.color;
				pen.beginPath();
				pen.arc(alongX(d.x), alongY(d.y), radius, 0, 2 * Math.PI);
				pen.fill();
			})
		);
	}

	/** The names of both axes, and the number of rows that the dots represent. */
	drawNames() {
		const { chart, chartWidth, chartHeight, marginLeft, data, views, x, y, rowsName } =
			this.getState();
		const all = views[0].counts[0];
		const names = [
			{ id: 'y', x: -marginLeft, y: -10, anchor: 'start', text: `↑ ${this.fieldOf(y).label}` },
			{
				id: 'x',
				x: chartWidth,
				y: chartHeight + 34,
				anchor: 'end',
				text: `${this.fieldOf(x).label} →`
			},
			{
				id: 'count',
				x: -marginLeft,
				y: chartHeight + 34,
				anchor: 'start',
				text:
					data.length < all
						? `${formatCount(data.length)} of ${formatCount(all)} ${rowsName}`
						: `${formatCount(all)} ${rowsName}`
			}
		];
		chart
			._add('text.side-name', names)
			.attr('x', (d) => d.x)
			.attr('y', (d) => d.y)
			.attr('text-anchor', (d) => d.anchor)
			.attr('font-size', 11.5)
			.attr('font-weight', (d) => (d.id === 'count' ? 400 : 600))
			.attr('fill', (d) => (d.id === 'count' ? 'var(--cfc-muted)' : 'var(--cfc-ink)'))
			.text((d) => d.text);
	}

	drawBrush() {
		super.drawBrush();
		this.getState()
			.chart.select('.cfc-brush')
			.on('mousemove', (event) => this.showTip(event, this.dotAt(event)));
	}

	dotAt(event) {
		const { chart, data, alongX, alongY, brushing } = this.getState();
		if (brushing) return null;
		const [left, top] = d3.pointer(event, chart.node());
		const distance = (d) => Math.hypot(alongX(d.x) - left, alongY(d.y) - top);
		const closest = d3.least(data, distance);
		return closest && distance(closest) < REACH ? closest : null;
	}

	tipOf({ id }) {
		return rowTip(
			this,
			id,
			this.names().map((name) => this.fieldOf(name))
		);
	}
}

export const types = {
	scatter: {
		Chart: Scatter,
		icon: ChartScatter,
		width: 6,
		shared: ['color'],
		fields: { x: { accepts: ['number'] }, y: { accepts: ['number'] } },
		options: { limit: { type: 'number', default: 20000 }, name: { type: 'field', default: null } },
		heading: '{x} and {y}',
		about:
			'Each dot is one of the {rows}. Large datasets are shown as an even sample. Drag to select an area, and click the selection to clear it.'
	}
};
