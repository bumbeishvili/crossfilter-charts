import * as d3 from 'd3';
import { ChartArea, ChartLine, Waves } from 'lucide';
import { readableOn } from '../themes.js';
import { RANGE } from '../types.js';
import { formatShare } from './chart.js';
import { lineShape, spread } from './labels.js';
import { RangeChart } from './range-chart.js';

const LABEL_SIZE = 12;
const LABEL_HEIGHT = 14;
const LINE = [2, 14]; // the start and the end of the line to a name, in pixels from the end of its layer
const NAME_GAP = 4;
const MOST_NAME_SHARE = 0.25; // the part of the width that the names at the end can take
const MOST_LOG_LEVELS = 4;

/**
 * The items of a chart with stacked layers. `share` scales every bin to 100%. The name of each layer is inside it, or at
 * its end if it is too thin.
 */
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

	/** Each count is at the center of its bin. The first and the last also reach the edges of the chart. */
	places() {
		const { data, along } = this.getState();
		return [0, ...data.map((d) => d.id + 0.5), data.length].map(along);
	}

	/** One layer for each color, with its lower and upper edge and the value of all layers in every bin. */
	layers() {
		const { data } = this.getState();
		const bins = [data[0], ...data, data.at(-1)];
		return data[0].parts.map(({ id, name, color }, i) => ({
			id,
			name,
			color,
			edges: bins.map(({ parts, value }) => [parts[i].from, parts[i].to, value])
		}));
	}

	/** The lower and the upper edge of a layer in pixels, for one bin. */
	pixelsOf([low, high]) {
		return [low, high].map(this.getState().across);
	}

	/**
	 * Animates layers by their pixel positions: [x, low, high] for each edge. With the values, the old layers
	 * would be on the new scale, far outside the chart.
	 */
	drawLayers(paths, shape) {
		const places = this.places();
		this.morph(
			paths,
			({ edges }) => edges.map((edge, i) => [places[i], ...this.pixelsOf(edge)]),
			shape
		);
	}

	// ---- names ----

	/** Leaves room for names at the end of the layers, unless they are too long for the width of the chart. */
	measure() {
		super.measure();
		const widest = d3.max(this.colorNames(), (name) => this.nameWidth(name)) ?? 0;
		const room = LINE[1] + NAME_GAP + Math.ceil(widest);
		const hasEndNames = widest > 0 && room <= this.getState().svgWidth * MOST_NAME_SHARE;
		this.setState({ hasEndNames, marginRight: hasEndNames ? room : 0 });
		this.setSize();
	}

	needsLegend() {
		return super.needsLegend() && !this.getState().hasEndNames;
	}

	nameWidth(name) {
		return this.widthOf(name, LABEL_SIZE, 600);
	}

	/** The place inside a layer where its name has the most room, or null if it doesn't fit. */
	placeInside({ name, edges }) {
		const places = this.places();
		const pixels = edges.map((edge) => this.pixelsOf(edge));
		const half = this.nameWidth(name) / 2 + NAME_GAP;
		const edgeAt = d3.scaleLinear(places, pixels);
		const spots = places
			.filter((x) => x >= half && x <= places.at(-1) - half)
			.map((x) => {
				const between = pixels.filter((_, i) => Math.abs(places[i] - x) <= half);
				// `edgeAt` reuses its array.
				const under = [...between, [...edgeAt(x - half)], [...edgeAt(x + half)]];
				const top = d3.max(under, ([, high]) => high);
				const bottom = d3.min(under, ([low]) => low);
				return { x, y: (top + bottom) / 2, room: bottom - top };
			});
		const best = d3.greatest(spots, ({ room }) => room);
		return best?.room > LABEL_HEIGHT ? best : null;
	}

	/** The height of the end of a layer, where the line to its name starts. */
	endOf(edge) {
		return d3.mean(this.pixelsOf(edge));
	}

	/** Writes the name of each layer that has rows. Clicking a name filters by it. */
	drawNames(layers) {
		const { chart, chartWidth, chartHeight, hasEndNames } = this.getState();
		const named = layers
			.filter(({ name, edges }) => name && edges.some(([low, high]) => high > low))
			.map((layer) => ({ ...layer, place: this.placeInside(layer) }));
		const inside = named
			.filter(({ place }) => place)
			.map(({ place, ...layer }) => ({ ...layer, ...place, fill: readableOn(layer.color) }));
		// The first layer is at the bottom, so its name is the lowest if all layers end at the same height.
		const thin = hasEndNames ? named.filter(({ place }) => !place).reverse() : [];
		const atEnd = spread(
			thin.map(({ edges, ...layer }) => ({
				...layer,
				end: this.endOf(edges.at(-1)),
				x: chartWidth + LINE[1] + NAME_GAP + this.nameWidth(layer.name) / 2,
				y: this.endOf(edges.at(-1)),
				height: LABEL_HEIGHT,
				isAtEnd: true,
				fill: 'var(--cfc-ink)'
			})),
			{ bottom: chartHeight + LABEL_HEIGHT / 2 }
		);
		this.setState({ insideNames: inside });

		const lines = this.marks(chart._add('g.name-line-layer'), 'path.name-line', atEnd)
			.attr('fill', 'none')
			.attr('stroke', (d) => d.color)
			.attr('stroke-width', 2);
		const [start, stop] = LINE.map((distance) => chartWidth + distance);
		this.morph(lines, ({ end, y }) => [start, end, stop, y], lineShape);
		this.showLast(lines);

		const texts = this.marks(chart._add('g.name-layer'), 'text.layer-name', [...inside, ...atEnd])
			.attr('dy', '0.35em')
			.attr('text-anchor', 'middle')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 600)
			.attr('fill', (d) => d.fill)
			.text((d) => d.name);
		this.asButtons(texts, this.colorField()?.name, { pick: (d) => this.togglePickedColor(d.id) })
			.attr('pointer-events', (d) => (d.isAtEnd ? null : 'none')) // a drag can start on a name
			.on('mousemove', null)
			.on('mouseleave', null);
		this.move(texts, (places) => places.attr('x', (d) => d.x).attr('y', (d) => d.y));
		this.showLast(texts);
	}

	/** A click on a name inside a layer. The brush is above the names, so they don't get the click. */
	clickMark(event) {
		const { chart, insideNames } = this.getState();
		const [x, y] = d3.pointer(event, chart.node());
		const clicked = insideNames.find(
			(d) =>
				Math.abs(d.x - x) <= this.nameWidth(d.name) / 2 && Math.abs(d.y - y) <= LABEL_HEIGHT / 2
		);
		return Boolean(clicked) && this.togglePickedColor(clicked.id);
	}
}

const xOf = ([x]) => x;
const lowOf = ([, low]) => low;
const highOf = ([, , high]) => high;
const layerShape = d3.area(xOf, lowOf, highOf).curve(d3.curveMonotoneX);
const edgeShape = d3.line(xOf, highOf).curve(d3.curveMonotoneX);

/**
 * A line for all rows, above areas split by color. With `log`, the height is logarithmic, and the colors split
 * it by their shares. With a logarithm for each color, the first color would get nearly all of the height.
 */
export class Area extends LayerChart {
	constructor(ownAttrs) {
		super({ log: false, ...ownAttrs });
	}

	isLog() {
		const { log, share } = this.getState();
		return log && !share;
	}

	/** This scale is close to a logarithm, but it also has a place for 0. */
	scaleOf(low, high) {
		return this.isLog() ? d3.scaleSymlog().domain([low, high]) : super.scaleOf(low, high);
	}

	levelsOf(low, high) {
		const powers = d3.range(Math.floor(Math.log10(high)) + 1).map((power) => 10 ** power);
		if (!this.isLog() || powers.length < 2) return super.levelsOf(low, high);
		const step = Math.ceil(powers.length / MOST_LOG_LEVELS);
		return powers.reverse().filter((_, i) => i % step === 0);
	}

	pixelsOf([low, high, total]) {
		if (!this.isLog() || !total) return super.pixelsOf([low, high]);
		const { across } = this.getState();
		return [low, high].map(d3.scaleLinear([0, total], [across(0), across(total)]));
	}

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
		this.drawNames(layers);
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
		const layers = this.layers();
		const areas = this.getState()
			.chart._add('g.area-layer')
			._add('path.area', layers)
			.attr('fill', (d) => d.color)
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.8);
		this.drawLayers(areas, layerShape);
		this.drawNames(layers);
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

	pixelsOf([low, high]) {
		const { across } = this.getState();
		return [across(0), across(high - low)];
	}

	/** All names are at the end of their line. */
	placeInside() {
		return null;
	}

	endOf(edge) {
		return this.pixelsOf(edge)[1];
	}

	drawMarks() {
		const layers = this.layers();
		const lines = this.getState()
			.chart._add('g.line-layer')
			._add('path.line', layers)
			.attr('fill', 'none')
			.attr('stroke', (d) => d.color)
			.attr('stroke-width', 2.2)
			.attr('stroke-linejoin', 'round');
		this.drawLayers(lines, edgeShape);
		this.drawNames(layers);
	}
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
		options: {
			share: { type: 'boolean', default: false },
			log: { type: 'boolean', default: false }
		},
		switches: ({ share }) => (share ? {} : { log: 'Log scale' }),
		heading: '{field}',
		about: ({ share }) =>
			`${share ? 'The colors show shares of the {amount}' : 'A higher area means {more}'}. Drag across the chart to select a range. Drag the selection to move it, or click it to clear it.${share ? '' : ' The log scale makes low points easier to see. The colors still show shares of the total.'}`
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
			'Each color is a value of {color}. A thicker layer means {more}. Drag to select a range, or click a name to filter by it.'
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
		about: ({ share }) =>
			`Each line is a value of {color}. A higher line means ${share ? 'a larger share of the {amount}' : '{more}'}. Drag to select a range, or click a name to filter by it.`
	}
};
