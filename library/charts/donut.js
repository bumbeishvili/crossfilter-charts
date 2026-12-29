import * as d3 from 'd3';
import { ChartPie } from 'lucide';
import { ShareChart } from './share-chart.js';

const RING = 0.3; // the thickness of the ring, as a share of the radius

/** The share of each value, as a slice of a ring. */
export class Donut extends ShareChart {
	draw() {
		const { chart, data, chartHeight } = this.getState();
		const { size, left, top } = this.places();
		const { name } = this.shownField();
		const radius = Math.max(20, size / 2);
		const arc = d3
			.arc()
			.innerRadius(radius * (1 - RING))
			.outerRadius(radius)
			.cornerRadius(3)
			.padAngle(0.02);
		const ends = d3.cumsum(data, (d) => d.value);
		const angleOf = (value) => (value / (ends.at(-1) || 1)) * 2 * Math.PI;
		const middle = top + size / 2;
		const layer = chart._add('g.ring').attr('transform', `translate(${left + size / 2},${middle})`);
		const slices = this.asButtons(
			layer._add(
				'path.slice',
				data.map((d, i) => ({ ...d, end: ends[i], angle: angleOf(ends[i] - d.value / 2) }))
			),
			name,
			this.pickOptions()
		).attr('fill', (d) => d.color);
		const showOwn = this.drawResting(layer, 2 * radius * (1 - RING));
		showOwn(slices);
		this.fade(slices, (d) => this.opacityOf(name, d.id));
		this.morph(
			slices,
			(d) => ({ startAngle: angleOf(d.end - d.value), endAngle: angleOf(d.end) }),
			arc
		);
		const box = { radius, top: -middle, bottom: chartHeight - middle };
		this.drawNames(layer, slices.data(), box, name)?.call(showOwn);
	}
}

export const types = {
	donut: {
		Chart: Donut,
		icon: ChartPie,
		width: 4,
		shared: ['sum'],
		fields: { field: { accepts: ['category'] } },
		options: {
			limit: { type: 'number', default: 8 },
			hasLegend: { type: 'boolean', default: true }
		},
		heading: '{field}',
		about:
			'Each slice is a share of the {amount}. Click a slice or its name to filter by it. Click it again to clear the filter.'
	}
};
