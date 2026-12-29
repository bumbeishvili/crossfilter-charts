import * as d3 from 'd3';
import { Clock } from 'lucide';
import { Chart } from './chart.js';
import { hasRoom, nameParts, partNameWidth, widestName } from './labels.js';

const HOLE = 0.26; // as a share of the radius
const LABEL_ROOM = 20;
const NAMED = 0.7; // a part this far from the center has room for the name of its color, as a share of the radius

/**
 * Values that repeat in a cycle, such as the hours of a day. Each value is a segment. A longer one has more
 * rows.
 */
export class Radial extends Chart {
	constructor(ownAttrs) {
		super({ field: null, height: 280, marginTop: 0, marginBottom: 0, ...ownAttrs });
	}

	/** The radius of the chart, if `room` is the smaller side of its space. */
	radiusIn(room) {
		return Math.max(30, room / 2 - LABEL_ROOM);
	}

	/** The names are in the segments, if all of them are short enough. */
	needsLegend() {
		const { svgWidth, height, field } = this.getState();
		const around = 2 * Math.PI * NAMED * this.radiusIn(Math.min(svgWidth, height));
		return super.needsLegend() && !hasRoom(widestName(this), around / this.fieldOf(field).size);
	}

	openViews() {
		return [this.openView([this.getState().field])];
	}

	read() {
		const items = this.itemsOf(this.getState().views[0]);
		return items.map((d) => ({ ...d, order: d.id / items.length }));
	}

	draw() {
		const { chart, data, chartWidth, chartHeight, field: name } = this.getState();
		const outer = this.radiusIn(Math.min(chartWidth, chartHeight));
		const angle = d3
			.scaleLinear()
			.domain([0, data.length])
			.range([0, 2 * Math.PI]);
		// People compare areas, so the length uses a square root scale.
		const radius = d3
			.scaleRadial()
			.domain([0, d3.max(data, (d) => d.value) || 1])
			.range([outer * HOLE, outer]);
		const layer = chart
			._add('g.clock')
			.attr('transform', `translate(${chartWidth / 2},${chartHeight / 2})`);
		layer
			._add(
				'circle.round',
				[0.5, 1].map((share, id) => ({ id, share }))
			)
			.attr('r', (d) => radius(radius.domain()[1] * d.share))
			.attr('fill', 'none')
			.attr('stroke', 'var(--cfc-line)');

		const petals = this.asButtons(layer._add('g.petal', data), name);
		this.fade(petals, (d) => this.opacityOf(name, d.id));
		const arc = d3
			.arc()
			.startAngle((d) => d[2])
			.endAngle((d) => d[3])
			.innerRadius((d) => d[0])
			.outerRadius((d) => d[1])
			.padAngle(0.02)
			.padRadius(outer * 0.6)
			.cornerRadius(2);
		petals
			._add('path.hit-area', (d) => [d])
			.attr('d', (d) => arc([outer * HOLE, outer, angle(d.id), angle(d.id + 1)]))
			.attr('fill', 'transparent');
		const parts = petals
			._add('path.part', (d) => d.parts.map((part) => ({ ...part, bin: d.id, order: d.order })))
			.attr('fill', (d) => d.color);
		this.morph(parts, (d) => [radius(d.from), radius(d.to), angle(d.bin), angle(d.bin + 1)], arc);

		const spots = data
			.filter((d) => this.opacityOf(name, d.id) === 1)
			.flatMap((d) =>
				d.parts.map((part) => {
					const [from, to] = [radius(part.from), radius(part.to)];
					const [middle, turn] = [(from + to) / 2, angle(d.id + 0.5)];
					const width = middle * (angle(1) - angle(0));
					const [x, y] = [Math.sin(turn) * middle, -Math.cos(turn) * middle];
					return { ...part, mark: d.id, x, y, width, room: to - from };
				})
			)
			.filter((d) => d.name && hasRoom(partNameWidth(this, d.name), d.width, d.room));
		nameParts(this, layer._add('g.part-name-layer'), spots);

		const step = Math.ceil(data.length / Math.max(4, Math.floor((outer * 2 * Math.PI) / 44)));
		layer
			._add(
				'text.clock-label',
				data.filter((d) => d.id % step === 0)
			)
			.attr('x', (d) => Math.sin(angle(d.id + 0.5)) * (outer + 11))
			.attr('y', (d) => -Math.cos(angle(d.id + 0.5)) * (outer + 11))
			.attr('dy', '0.35em')
			.attr('text-anchor', 'middle')
			.attr('font-size', 11.5)
			.attr('fill', 'var(--cfc-muted)')
			.text((d) => (d.name.includes(':') ? d.name.slice(0, 2) : d.name.slice(0, 3)));
	}

	keepClear(event, d) {
		return this.labelsOf('.clock-label', d.id);
	}
}

export const types = {
	radial: {
		Chart: Radial,
		icon: Clock,
		width: 4,
		shared: ['color', 'sum'],
		fields: { field: { accepts: ['ordered'] } },
		options: {},
		heading: '{field}',
		about:
			'The segments are in order around the circle. A longer segment means {more}. Click one or more segments to filter by them.'
	}
};
