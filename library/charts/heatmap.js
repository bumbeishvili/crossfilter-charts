import * as d3 from 'd3';
import { Grid3x3 } from 'lucide';
import { GridChart } from './grid-chart.js';

const GAP = 1.5;
const PALEST = 0.09;
const ROOT = 0.4; // makes small counts easier to see

/** A grid of two fields. Darker cells have more rows, or a higher average. */
export class Heatmap extends GridChart {
	constructor(ownAttrs) {
		super({ color: undefined, ...ownAttrs });
	}

	openViews() {
		const { x, y } = this.getState();
		return [this.openView([x, y], { split: null })];
	}

	read() {
		const [view] = this.getState().views;
		const [x, y] = [this.side('x'), this.side('y')];
		return d3.cross(d3.range(x.size), d3.range(y.size)).map(([column, row]) => {
			const { count, value, isEmpty } = this.amountOf(view, column * view.across + row);
			return {
				id: `${column} ${row}`,
				x: column,
				y: row,
				count,
				value,
				isEmpty: isEmpty || !count,
				name: `${y.field.names[row]}, ${x.field.names[column]}`
			};
		});
	}

	drawMarks() {
		const { chart, data, alongX, alongY, theme, average, hasEntered } = this.getState();
		const filled = data.filter(({ isEmpty }) => !isEmpty);
		const [low, high] = average
			? d3.extent(filled, (d) => d.value)
			: [0, d3.max(filled, (d) => d.value)];
		const strength = (average ? d3.scaleLinear() : d3.scalePow().exponent(ROOT))
			.domain([low ?? 0, high || 1])
			.range([PALEST, 1]);
		const shade = d3.interpolateLab(theme.panel, theme.accent);
		const width = Math.abs(alongX(1) - alongX(0));
		const height = Math.abs(alongY(1) - alongY(0));
		const gap = Math.min(width, height) > 6 ? GAP : 0;
		const columns = this.side('x').size;
		const cells = chart
			._add('g.cell-layer')
			._add(
				'rect.cell',
				data.map((d) => ({ ...d, order: d.x / columns }))
			)
			.attr('x', (d) => Math.min(alongX(d.x), alongX(d.x + 1)) + gap / 2)
			.attr('y', (d) => Math.min(alongY(d.y), alongY(d.y + 1)) + gap / 2)
			.attr('width', Math.max(0.5, width - gap))
			.attr('height', Math.max(0.5, height - gap))
			.attr('rx', Math.min(3, width / 6, theme.radius / 3));
		const [xName, yName] = ['x', 'y'].map((name) => this.side(name).field.name);
		if (!this.canDrag())
			this.asButtons(cells, xName, {
				pick: (d) =>
					this.togglePair([
						[xName, d.x],
						[yName, d.y]
					])
			});
		const empty = 'var(--cfc-raised)';
		this.animate(cells)
			.attr('fill', (d) => (d.isEmpty || !hasEntered ? empty : shade(strength(d.value))))
			.attr('opacity', (d) => this.opacityOf(xName, d.x) * this.opacityOf(yName, d.y));
	}

	emptied(data) {
		return data;
	}
}

export const types = {
	heatmap: {
		Chart: Heatmap,
		icon: Grid3x3,
		width: 6,
		shared: ['sum', 'average'],
		fields: {
			x: { accepts: ['number', 'date', 'category', 'list'] },
			y: { accepts: ['number', 'date', 'category', 'list'] }
		},
		options: { limit: { type: 'number', default: 14 } },
		heading: '{y} and {x}',
		about:
			'Darker cells have more {rows}. Click a cell to filter by its row and column. If both axes are ordered, you can also drag to select an area.'
	}
};
