import * as d3 from 'd3';
import { formatShare } from './chart.js';
import { RangeChart } from './range-chart.js';

const LABEL_SIZE = 12;

/** The items of a chart with layers over the bins. `share` makes every bin 100%. */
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

	/** Each count sits in the middle of its bin. The first and the last also reach the chart's edges. */
	places() {
		const { data, along } = this.getState();
		return [0, ...data.map((d) => d.id + 0.5), data.length].map(along);
	}

	/** One layer for each colour: its low and high edge in every bin. */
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
}

/** A line for all rows, over areas that divide them by colour. */
export class Area extends LayerChart {
	drawMarks() {
		const { chart, across, share, color } = this.getState();
		const places = this.places();
		const layers = this.layers();
		const x = (d, i) => places[i];
		const area = d3
			.area(
				x,
				([low]) => across(low),
				([, high]) => across(high)
			)
			.curve(d3.curveMonotoneX);
		const line = d3.line(x, ([, high]) => across(high)).curve(d3.curveMonotoneX);
		const layer = chart._add('g.area-layer');
		const areas = layer
			._add('path.area', layers)
			.attr('fill', (d) => d.color)
			.attr('fill-opacity', color ? 1 : 0.22);
		this.morph(areas, (d) => d.edges, area);
		const total = layer
			._add('path.total', share ? [] : [layers.at(-1)])
			.attr('fill', 'none')
			.attr('stroke', color ? 'var(--cfc-ink)' : 'var(--cfc-accent)')
			.attr('stroke-width', 2);
		this.morph(total, (d) => d.edges, line);
	}
}

/** Layers around a middle line, thicker where there are more rows. */
export class Stream extends LayerChart {
	constructor(ownAttrs) {
		super({ hasLevels: false, ...ownAttrs });
	}

	/** Moves the layers of each bin so that they flow around the middle, which bends them the least. */
	read() {
		const items = super.read();
		const keys = items[0].parts.map((part, i) => i);
		const stack = d3
			.stack()
			.keys(keys)
			.value((d, key) => d.parts[key].to - d.parts[key].from)
			.offset(d3.stackOffsetSilhouette)(items);
		return items.map((d, bin) => ({
			...d,
			parts: d.parts.map((part, i) => ({ ...part, from: stack[i][bin][0], to: stack[i][bin][1] }))
		}));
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
		const x = (d, i) => places[i];
		const area = d3
			.area(
				x,
				([low]) => across(low),
				([, high]) => across(high)
			)
			.curve(d3.curveMonotoneX);
		const layers = this.layers();
		const areas = chart
			._add('g.area-layer')
			._add('path.area', layers)
			.attr('fill', (d) => d.color)
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.8);
		this.morph(areas, (d) => d.edges, area);

		// Each layer has its name where the name has the most room, if it fits into the layer at all.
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
		const texts = chart
			._add('text.layer-name', labels)
			.attr('x', (d) => d.x)
			.attr('y', (d) => d.y)
			.attr('dy', '0.35em')
			.attr('text-anchor', 'middle')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 600)
			.attr('class', 'layer-name cfc-halo')
			.text((d) => d.name);
		this.showLast(texts);
	}
}

/** One line for each colour. `share` shows what part of each bin has it. */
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
		const places = this.places();
		const x = (d, i) => places[i];
		const line = d3.line(x, ([low, high]) => across(high - low)).curve(d3.curveMonotoneX);
		const layers = this.layers();
		const lines = chart
			._add('g.line-layer')
			._add('path.line', layers)
			.attr('fill', 'none')
			.attr('stroke', (d) => d.color)
			.attr('stroke-width', 2.2)
			.attr('stroke-linejoin', 'round');
		this.morph(lines, (d) => d.edges, line);

		// The names stand at the end of the lines that have any rows, moved apart where they would touch.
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
		const texts = chart
			._add('text.line-name', labels)
			.attr('x', chartWidth + 6)
			.attr('y', (d) => d.y)
			.attr('dy', '0.35em')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 600)
			.attr('fill', 'var(--cfc-ink)')
			.text((d) => d.name);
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

/** Moves labels apart until none touches the next: first down, then up again from the lowest place. */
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
