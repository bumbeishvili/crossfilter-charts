import * as d3 from 'd3';
import { ChartScatter } from 'lucide';
import { placeAmongBins } from '../data/fields.js';
import { formatCount } from './chart.js';
import { GridChart } from './grid-chart.js';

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
		const { x, y, store } = this.getState();
		// This view counts the rows that the dots represent.
		return [store.view({ fields: [], names: [x, y] })];
	}

	read() {
		const { x, y, store, limit } = this.getState();
		const [xField, yField] = [this.fieldOf(x), this.fieldOf(y)];
		const colorField = this.colorField();
		const colors = colorField && this.colorsOf(colorField);
		const rows = store.sample(
			limit,
			[x, y],
			(row) => !Number.isNaN(xField.values[row]) && !Number.isNaN(yField.values[row])
		);
		return rows.map((row) => ({
			id: row,
			x: placeAmongBins(xField, xField.values[row]),
			y: placeAmongBins(yField, yField.values[row]),
			color: colorField ? colors[colorField.codes[row]] : this.getState().theme.accent
		}));
	}

	emptied(data) {
		return data;
	}

	drawMarks() {
		const {
			d3Container,
			svgWidth,
			svgHeight,
			marginLeft,
			marginTop,
			data,
			alongX,
			alongY,
			chartWidth,
			hasEntered,
			isEntering
		} = this.getState();
		this.drawNames();
		const ratio = window.devicePixelRatio || 1;
		const before = this.pictureNow();
		const canvas = d3Container
			._add('canvas.cfc-canvas')
			.attr('width', svgWidth * ratio)
			.attr('height', svgHeight * ratio)
			.style('width', `${svgWidth}px`)
			.style('height', `${svgHeight}px`);
		const pen = canvas.node().getContext('2d');
		const box = this.pickedBox();
		const isIn = (d) =>
			!box || (d.x >= box.x[0] && d.x <= box.x[1] && d.y >= box.y[0] && d.y <= box.y[1]);
		// The more dots there are, the smaller and more transparent they are, so that dense areas stay readable.
		const crowd = data.length / (chartWidth * svgHeight);
		const radius = crowd > 0.05 ? 1.4 : crowd > 0.01 ? 2 : 3.2;
		const strength = crowd > 0.05 ? 0.5 : 0.7;
		const dots = data.map((d) => ({
			left: alongX(d.x),
			top: alongY(d.y),
			color: d.color,
			alpha: isIn(d) ? strength : FADED
		}));
		const paint = (share) => {
			pen.setTransform(ratio, 0, 0, ratio, 0, 0);
			pen.clearRect(0, 0, svgWidth, svgHeight);
			pen.translate(marginLeft, marginTop);
			const shown = Math.floor(dots.length * share);
			for (let i = 0; i < shown; i++) {
				const { left, top, color, alpha } = dots[i];
				pen.globalAlpha = alpha;
				pen.fillStyle = color;
				pen.beginPath();
				pen.arc(left, top, radius, 0, 2 * Math.PI);
				pen.fill();
			}
		};
		canvas.interrupt();
		if (!hasEntered) return;
		if (!isEntering) return this.crossfade(canvas, before, () => paint(1));
		// In the entrance animation, the dots appear one after the other.
		canvas
			.transition()
			.duration(900)
			.ease(d3.easeQuadIn)
			.tween('paint', () => paint);
	}

	/** A copy of the canvas, or null if the change isn't animated. */
	pictureNow() {
		const canvas = this.getState().d3Container.select('.cfc-canvas').node();
		if (!canvas?.width || !canvas.height || !this.isMoving()) return null;
		return copyOf(canvas);
	}

	/** Remaining dots keep their positions, new dots fade in, and removed dots fade out. */
	crossfade(canvas, before, paint) {
		paint();
		const node = canvas.node();
		if (!before || before.width !== node.width || before.height !== node.height) return;
		const after = copyOf(node);
		const pen = node.getContext('2d');
		const show = (share) => {
			pen.setTransform(1, 0, 0, 1, 0, 0);
			pen.clearRect(0, 0, node.width, node.height);
			[
				[before, 1 - share],
				[after, share]
			].map(([picture, alpha]) => {
				pen.globalAlpha = alpha;
				pen.drawImage(picture, 0, 0);
			});
		};
		show(0);
		this.animate(canvas).tween('crossfade', () => show);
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

	tipOf({ id, color }) {
		const { x, y, name, store } = this.getState();
		const title = name ?? [...store.fields.values()].find(({ type }) => type === 'text')?.name;
		const valueOf = (field) => field.format(field.get(id) ?? '');
		const colorField = this.colorField();
		const shown = [this.fieldOf(x), this.fieldOf(y)].map((field) => ({
			name: field.label,
			value: valueOf(field)
		}));
		const titleField = title && this.fieldOf(title);
		titleField?.load?.();
		return {
			title: titleField?.get(id) ?? `Row ${formatCount(id + 1)}`,
			value: '',
			rows: [
				...shown,
				...(colorField
					? [
							{
								name: colorField.label,
								color,
								value: colorField.names[colorField.codes[id]] ?? 'No value'
							}
						]
					: [])
			]
		};
	}
}

function copyOf(canvas) {
	const copy = document.createElement('canvas');
	copy.width = canvas.width;
	copy.height = canvas.height;
	copy.getContext('2d').drawImage(canvas, 0, 0);
	return copy;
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
