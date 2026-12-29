import * as d3 from 'd3';
import { ChartArea, ChartLine, Waves } from 'lucide';
import { formatShare } from './chart.js';
import { RangeChart } from './range-chart.js';
import { RANGE } from '../types.js';

const LABEL_SIZE = 12;

/** The items of a chart with stacked layers. `share` scales every bin to 100%. */
class LayerChart extends RangeChart {
	constructor(ownAttrs) {
		super({ share: false, ...ownAttrs });
	}

	read() {
		const items = super.read();
		if (!this.getState().share) return items;
		return items.map((d) => ({
			...d,
			total: d.value,
			value: d.value ? 1 : 0,
			parts: d.parts.map((part) => ({
				...part,
				from: d.value ? part.from / d.value : 0,
				to: d.value ? part.to / d.value : 0
			}))
		}));
	}

	formatValue(value) {
		return this.getState().share ? formatShare(value) : super.formatValue(value);
	}

	formatLevel(level) {
		return this.getState().share ? formatShare(level) : super.formatLevel(level);
	}

	tipOf(d) {
		const tip = super.tipOf(d);
		return this.getState().share ? { ...tip, value: super.formatValue(d.total) } : tip;
	}

	/** Each count is drawn at the center of its bin. The first and last also extend to the edges of the chart. */
	places() {
		const { data, along } = this.getState();
		return [0, ...data.map((d) => d.id + 0.5), data.length].map(along);
	}

	/** One layer for each color, with its lower and upper edge in every bin. */
	layers() {
		const { data } = this.getState();
		const bins = [data[0], ...data, data.at(-1)];
		return data[0].parts.map(({ id, name, color }, i) => ({
			id,
			name,
			color,
			edges: bins.map(({ parts }) => [parts[i].from, parts[i].to])
		}));
	}

	/**
	 * Animates layers by their pixel positions: [x, low, high] for each edge. Animating the values would
	 * draw the old ones on the new scale, far outside the chart.
	 */
	drawLayers(paths, shape, pixelsOf = (edge) => edge.map(this.getState().across)) {
		const places = this.places();
		this.morph(paths, ({ edges }) => edges.map((edge, i) => [places[i], ...pixelsOf(edge)]), shape);
	}
}

const xOf = ([x]) => x;
const lowOf = ([, low]) => low;
const highOf = ([, , high]) => high;
const layerShape = d3.area(xOf, lowOf, highOf).curve(d3.curveMonotoneX);
const edgeShape = d3.line(xOf, highOf).curve(d3.curveMonotoneX);

/** A line for all rows, above areas stacked by color. */
export class Area extends LayerChart {
	drawMarks() {
		const { chart, share, color } = this.getState();
		const layers = this.layers();
		const layer = chart._add('g.area-layer');
		const areas = layer
			._add('path.area', layers)
			.attr('fill', (d) => d.color)
			.attr('fill-opacity', color ? 1 : 0.22);
		this.drawLayers(areas, layerShape);
		const total = layer
			._add('path.total', share ? [] : [layers.at(-1)])
			.attr('fill', 'none')
			.attr('stroke', color ? 'var(--cfc-ink)' : 'var(--cfc-accent)')
			.attr('stroke-width', 2);
		this.drawLayers(total, edgeShape);
	}
}

/** Layers around a center line, thicker where there are more rows. */
export class Stream extends LayerChart {
	constructor(ownAttrs) {
		super({ hasLevels: false, ...ownAttrs });
	}

	/** Centers the layers of each bin around one line. */
	read() {
		return super.read().map((d) => {
			const half = d.parts.at(-1).to / 2;
			const parts = d.parts.map(({ from, to, ...part }) => ({
				...part,
				from: from - half,
				to: to - half
			}));
			return { ...d, parts };
		});
	}

	extent() {
		const { data } = this.getState();
		const half =
			d3.max(data, ({ parts }) => d3.max(parts, ({ from, to }) => Math.max(-from, to))) || 1;
		return [-half, half];
	}

	isOnMark(event, bin) {
		const { chart, across, data } = this.getState();
		const value = across.invert(d3.pointer(event, chart.node())[1]);
		return value >= data[bin].parts[0].from && value <= data[bin].parts.at(-1).to;
	}

	drawMarks() {
		const { chart, across } = this.getState();
		const places = this.places();
		const layers = this.layers();
		const areas = chart
			._add('g.area-layer')
			._add('path.area', layers)
			.attr('fill', (d) => d.color)
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.8);
		this.drawLayers(areas, layerShape);

		// Each name is placed at the widest part of its layer, if it fits.
		const labels = layers.flatMap(({ id, name, edges }) => {
			if (!name) return [];
			const half = this.widthOf(name, LABEL_SIZE, 600) / 2 + 4;
			const spots = places
				.filter((x) => x >= half && x <= places.at(-1) - half)
				.map((x) => {
					const under = edges.filter((_, i) => Math.abs(places[i] - x) <= half);
					const top = d3.max(under, ([, high]) => across(high));
					const bottom = d3.min(under, ([low]) => across(low));
					return { id, name, x, y: (top + bottom) / 2, room: bottom - top };
				});
			const best = d3.greatest(spots, ({ room }) => room);
			return best?.room > LABEL_SIZE ? [best] : [];
		});
		const texts = this.marks(chart, 'text.layer-name', labels)
			.attr('dy', '0.35em')
			.attr('text-anchor', 'middle')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 600)
			.attr('class', 'layer-name cfc-halo')
			.attr('pointer-events', 'none') // a drag can start on a name
			.text((d) => d.name);
		this.move(texts, (places) => places.attr('x', (d) => d.x).attr('y', (d) => d.y));
		this.showLast(texts);
	}
}

/** One line for each color. `share` shows it as a share of each bin. */
export class Lines extends LayerChart {
	extent() {
		const { data } = this.getState();
		return [0, d3.max(data, ({ parts }) => d3.max(parts, ({ from, to }) => to - from)) || 1];
	}

	isOnMark() {
		return false;
	}

	drawMarks() {
		const { chart, across, chartWidth, chartHeight } = this.getState();
		const layers = this.layers();
		const lines = chart
			._add('g.line-layer')
			._add('path.line', layers)
			.attr('fill', 'none')
			.attr('stroke', (d) => d.color)
			.attr('stroke-width', 2.2)
			.attr('stroke-linejoin', 'round');
		this.drawLayers(lines, edgeShape, ([low, high]) => [across(0), across(high - low)]);

		// Lines with rows have their name at the end. Names that would overlap are moved apart.
		const labels = spread(
			layers
				.filter(({ name, edges }) => name && edges.some(([low, high]) => high > low))
				.map(({ id, name, edges }) => ({
					id,
					name,
					y: across(edges.at(-1)[1] - edges.at(-1)[0])
				})),
			LABEL_SIZE + 2,
			chartHeight
		);
		const texts = this.marks(chart, 'text.line-name', labels)
			.attr('x', chartWidth + 6)
			.attr('dy', '0.35em')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 600)
			.attr('fill', 'var(--cfc-ink)')
			.text((d) => d.name);
		this.move(texts, (places) => places.attr('y', (d) => d.y));
		this.showLast(texts);
	}

	measure() {
		super.measure();
		const names = this.getState().views[0].splitField?.names ?? [];
		this.setState({
			marginRight: Math.min(
				120,
				10 + (d3.max(names, (name) => this.widthOf(name, LABEL_SIZE, 600)) ?? 0)
			)
		});
		this.setSize();
	}
}

/** Moves labels apart until none overlap: first down, then up again from the bottom. */
function spread(labels, gap, lowest) {
	const down = d3
		.sort(labels, (d) => d.y)
		.reduce(
			(all, d) => [...all, { ...d, y: Math.max(d.y, (all.at(-1)?.y ?? -Infinity) + gap) }],
			[]
		);
	return down.reduceRight(
		(all, d) => [{ ...d, y: Math.min(d.y, all[0] ? all[0].y - gap : lowest) }, ...all],
		[]
	);
}

/** "Kind over time" for a date, and "Kind by sugar" for anything else. */
const alongHeading = (config, field) => (field.isDate ? '{color} over time' : '{color} by {field}');

export const types = {
	area: {
		Chart: Area,
		icon: ChartArea,
		width: 8,
		shared: ['color', 'sum', 'average'],
		fields: { field: { accepts: RANGE } },
		options: { share: { type: 'boolean', default: false } },
		heading: '{field}',
		about:
			'The number of {rows} at each point of {field}. Drag to select a range, then drag the selection to move it or click it to clear it.'
	},
	stream: {
		Chart: Stream,
		icon: Waves,
		width: 8,
		shared: ['color', 'sum'],
		needsColor: true,
		fields: { field: { accepts: RANGE } },
		options: {},
		heading: alongHeading,
		about:
			'Each layer is a value of {color}, and thicker layers have more {rows}. Drag to select a range.'
	},
	lines: {
		Chart: Lines,
		icon: ChartLine,
		width: 6,
		shared: ['color', 'sum'],
		needsColor: true,
		fields: { field: { accepts: RANGE } },
		options: { share: { type: 'boolean', default: false } },
		heading: alongHeading,
		about: 'Each line is a value of {color}. Drag to select a range.'
	}
};
