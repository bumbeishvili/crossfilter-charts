import { ChartColumn } from 'lucide';
import { RangeChart } from './range-chart.js';
import { RANGE } from '../types.js';

const BAR_GAP = 0.16; // as a share of the bar width
const PART_GAP = 1;

/** One bar for each bin, stacked by color. */
export class Histogram extends RangeChart {
	drawMarks() {
		const { chart, data, along, across } = this.getState();
		const step = along(1) - along(0);
		const gap = step > 5 ? Math.min(4, step * BAR_GAP) : 0;
		const parts = chart
			._add('g.column-layer')
			._add('g.column', data)
			.attr('transform', (d) => `translate(${along(d.id) + gap / 2},0)`)
			._add('rect.part', (d) => d.parts.map((part) => ({ ...part, order: d.id / data.length })))
			.attr('fill', (d) => d.color);
		const heightOf = (d) => {
			const height = across(d.from) - across(d.to);
			return height > 3 * PART_GAP ? height - PART_GAP : Math.max(0, height);
		};
		parts.attr('width', Math.max(0.5, step - gap));
		this.animate(parts)
			.attr('y', (d) => across(d.to))
			.attr('height', heightOf);
	}
}

export const types = {
	histogram: {
		Chart: Histogram,
		icon: ChartColumn,
		width: 4,
		shared: ['color', 'sum', 'average'],
		fields: { field: { accepts: RANGE } },
		options: {},
		heading: '{field}',
		about:
			'Taller bars have more {rows}. Drag to select a range, or click a single bar. Click the selection to clear it.'
	}
};
