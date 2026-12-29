import * as d3 from 'd3';
import { Activity } from 'lucide';
import { formatCount } from './chart.js';
import { RowsChart } from './rows-chart.js';
import { RANGE } from '../types.js';

const OVERLAP = 1.35; // a ridge can overlap the row above

/** One ridge for each value of `y`, with the distribution of its rows along `x`. All ridges have the same height. */
export class Ridgeline extends RowsChart {
	constructor(ownAttrs) {
		super({ marginTop: 18, ...ownAttrs });
	}

	drawRows(layer, height, opacityOf) {
		const { data, along } = this.getState();
		const size = this.rangeField().size;
		const places = [0, ...d3.range(size).map((bin) => bin + 0.5), size].map(along);
		const x = (d, i) => places[i];
		const y = (d) => -d * (height - 4) * OVERLAP;
		const area = d3.area(x, 0, y).curve(d3.curveMonotoneX);
		const line = d3.line(x, y).curve(d3.curveMonotoneX);
		const sharesOf = ({ counts }) => {
			const highest = d3.max(counts) || 1;
			return [counts[0], ...counts, counts.at(-1)].map((count) => count / highest);
		};
		const hills = layer
			._add(
				'g.hill',
				data.map((d, i) => ({ ...d, order: i / data.length }))
			)
			.attr('transform', (d, i) => `translate(0,${(i + 1) * height})`);
		this.fade(hills, opacityOf);
		this.morph(
			hills
				._add('path.hill-area', (d) => [d])
				.attr('fill', (d) => d.color)
				.attr('fill-opacity', 0.55),
			sharesOf,
			area
		);
		this.morph(
			hills
				._add('path.hill-line', (d) => [d])
				.attr('fill', 'none')
				.attr('stroke', (d) => d.color)
				.attr('stroke-width', 1.8),
			sharesOf,
			line
		);
	}

	itemAt(event, bin) {
		return { ...this.rowAt(event), bin };
	}

	tipOf(d) {
		if (d.bin === undefined) return { title: d.name, value: formatCount(d.value) };
		const count = d.counts[d.bin];
		return {
			title: d.name,
			value: d.value ? d3.format('.1%')(count / d.value) : '',
			rows: [{ name: this.rangeField().names[d.bin], color: d.color, value: formatCount(count) }]
		};
	}
}

export const types = {
	ridgeline: {
		Chart: Ridgeline,
		icon: Activity,
		width: 6,
		shared: [],
		fields: { x: { accepts: RANGE }, y: { accepts: ['category', 'list'] } },
		options: { limit: { type: 'number', default: 10 } },
		heading: '{x} by {y}',
		about:
			'Each hill is a value of {y}. It is high where there are many {rows}. All hills have the same height, so compare their shapes. Drag to select a range of {x}, or click a name to filter by it.'
	}
};
