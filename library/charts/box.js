import * as d3 from 'd3';
import { ChartNoAxesGantt } from 'lucide';
import { inParts } from '../data/fields.js';
import { formatCount } from './chart.js';
import { RowsChart } from './rows-chart.js';

const PARTS = 16; // each bin is split into this many parts, for a more precise median
const SHARES = { low: 0.05, first: 0.25, middle: 0.5, third: 0.75, high: 0.95 };
const THICKNESS = 0.46; // of a row

/**
 * One box for each value of `y`. It covers the middle 50% of the rows, with a line at the median and
 * whiskers from the 5th to the 95th percentile.
 */
export class Box extends RowsChart {
	countedField() {
		const field = this.rangeField();
		this.fine ??= field.isUnit ? field : inParts(field, PARTS);
		return this.fine;
	}

	read() {
		const { isUnit } = this.rangeField();
		return super.read().map((d) => ({ ...d, marks: marksOf(d.counts, d.value, isUnit) }));
	}

	emptied(data) {
		const start = Object.fromEntries(Object.keys(SHARES).map((name) => [name, 0]));
		return data.map((d) => ({ ...d, marks: d.marks && start }));
	}

	drawRows(layer, height, opacityOf) {
		const { data, along } = this.getState();
		const boxes = layer
			._add(
				'g.box-row',
				data.map((d, i) => ({ ...d, order: i / data.length }))
			)
			.attr('transform', (d, i) => `translate(0,${(i + 0.5) * height})`);
		this.fade(boxes, opacityOf);
		const thickness = Math.min(26, height * THICKNESS);
		const known = (d) => (d.marks ? [d] : []);
		const line = (name, from, to) => {
			const lines = this.marks(boxes, `line.${name}`, known)
				.attr('stroke', 'var(--cfc-muted)')
				.attr('stroke-width', 1.5);
			return this.move(lines, (places) =>
				places.attr('x1', (d) => along(d.marks[from])).attr('x2', (d) => along(d.marks[to]))
			);
		};
		line('whisker', 'low', 'high');
		line('low-end', 'low', 'low')
			.attr('y1', -thickness / 4)
			.attr('y2', thickness / 4);
		line('high-end', 'high', 'high')
			.attr('y1', -thickness / 4)
			.attr('y2', thickness / 4);
		const bodies = this.marks(boxes, 'rect.body', known)
			.attr('y', -thickness / 2)
			.attr('height', thickness)
			.attr('rx', 3)
			.attr('fill', (d) => d.color);
		this.move(bodies, (places) =>
			places
				.attr('x', (d) => along(d.marks.first))
				.attr('width', (d) => Math.max(2, along(d.marks.third) - along(d.marks.first)))
		);
		line('median', 'middle', 'middle')
			.attr('y1', -thickness / 2 - 3)
			.attr('y2', thickness / 2 + 3)
			.attr('stroke', 'var(--cfc-ink)')
			.attr('stroke-width', 2.5);
	}

	itemAt(event) {
		return this.rowAt(event);
	}

	/** Converts a position among the bins to a value of `x`. */
	valueAt(place) {
		const { edges, size } = this.rangeField();
		const bin = Math.min(size - 1, Math.floor(place));
		return edges[bin] + (place - bin) * (edges[bin + 1] - edges[bin]);
	}

	tipOf(d) {
		const { format, isUnit } = this.rangeField();
		const write = (place) =>
			format(isUnit ? Math.floor(this.valueAt(place)) : +this.valueAt(place).toPrecision(2));
		const rows = d.marks
			? [
					['95% are below', d.marks.high],
					['75% are below', d.marks.third],
					['Middle', d.marks.middle],
					['25% are below', d.marks.first],
					['5% are below', d.marks.low]
				]
			: [];
		return {
			title: d.name,
			value: formatCount(d.value),
			rows: rows.map(([name, place]) => ({ name, value: `about ${write(place)}` }))
		};
	}
}

/**
 * Finds percentiles as positions among the bins, assuming that rows are spread evenly inside a bin. If a bin is one
 * whole number, the position is its middle, where the axis has the label of that number.
 */
function marksOf(counts, total, isUnit) {
	if (!total) return null;
	const upTo = d3.cumsum(counts);
	return Object.fromEntries(
		Object.entries(SHARES).map(([name, share]) => {
			const wanted = share * total;
			const bin = Math.min(counts.length - 1, d3.bisectLeft(upTo, wanted));
			if (isUnit) return [name, bin + 0.5];
			const before = bin ? upTo[bin - 1] : 0;
			return [name, (bin + (counts[bin] ? (wanted - before) / counts[bin] : 0)) / PARTS];
		})
	);
}

export const types = {
	box: {
		Chart: Box,
		icon: ChartNoAxesGantt,
		width: 6,
		shared: [],
		fields: { x: { accepts: ['number'] }, y: { accepts: ['category', 'list'] } },
		options: { limit: { type: 'number', default: 10 } },
		heading: '{x} by {y}',
		about:
			'Each box covers the middle 50% of the {rows}, with a line at the median. The whiskers run from the 5th to the 95th percentile. Drag to select a range of {x}, or click a name to filter by it.'
	}
};
