import * as d3 from 'd3';
import { Palette } from 'lucide';
import { readableOn } from '../themes.js';
import { Chart, formatCount, formatShare } from './chart.js';
import { fitText } from './text.js';

const GAP = 2;
const LABEL_SIZE = 12;

/** One column for each value of `x`, wider for more rows, split by the shares of `y`. */
export class Mosaic extends Chart {
	constructor(ownAttrs) {
		super({
			x: null,
			y: null,
			limit: 10,
			height: 340,
			color: undefined,
			marginTop: 24,
			marginBottom: 0,
			...ownAttrs
		});
	}

	sides() {
		const { x, y, store, limit } = this.getState();
		return [x, y].map((name) => store.firstValues(name, this.fieldOf(name).isOrdered ? 24 : limit));
	}

	openViews() {
		return [this.openView(this.sides(), { split: null })];
	}

	/** One item for each column, with its cells from the bottom up. */
	read() {
		const [view] = this.getState().views;
		const [x, y] = this.sides();
		const colors = this.colorsOf(y);
		return d3.range(x.size).map((column) => {
			const values = d3
				.range(y.size)
				.map((row) => this.amountOf(view, column * view.across + row).value);
			const total = d3.sum(values);
			const ends = d3.cumsum(values);
			const cells = values.map((value, row) => ({
				id: `${column} ${row}`,
				x: column,
				y: row,
				value,
				share: total ? value / total : 0,
				from: total ? (ends[row] - value) / total : 0,
				to: total ? ends[row] / total : 0,
				name: `${x.names[column]}, ${y.names[row]}`,
				color: colors[row]
			}));
			return {
				id: column,
				name: x.names[column],
				value: total,
				isOther: x.hasOther && column === x.size - 1,
				cells
			};
		});
	}

	emptied(data) {
		return data.map((d) => ({ ...d, cells: d.cells.map((cell) => ({ ...cell, from: 0, to: 0 })) }));
	}

	draw() {
		const { chart, data, chartWidth, chartHeight, theme } = this.getState();
		const [x, y] = this.sides();
		const total = d3.sum(data, (d) => d.value) || 1;
		const room = chartWidth - GAP * (data.length - 1);
		const ends = d3.cumsum(data, (d) => (d.value / total) * room);
		const columns = data.map((d, i) => ({
			...d,
			left: (i ? ends[i - 1] : 0) + i * GAP,
			width: (d.value / total) * room,
			order: i / data.length
		}));
		const top = d3.scaleLinear().domain([0, 1]).range([chartHeight, 0]);

		const cells = chart
			._add('g.cell-layer')
			._add(
				'rect.cell',
				columns.flatMap(({ left, width, order, cells: own, isOther }) =>
					own.map((cell) => ({
						...cell,
						left,
						width,
						order,
						isOther: isOther || (y.hasOther && cell.y === y.size - 1)
					}))
				)
			)
			.attr('fill', (d) => d.color)
			.attr('rx', Math.min(2, theme.radius));
		this.asButtons(cells, x.name, {
			pick: (d) =>
				d.isOther
					? null
					: this.togglePair([
							[x.name, d.x],
							[y.name, d.y]
						])
		});
		this.animate(cells)
			.attr('x', (d) => d.left)
			.attr('width', (d) => d.width)
			.attr('y', (d) => top(d.to) + (d.to > d.from ? GAP / 2 : 0))
			.attr('height', (d) => Math.max(0, top(d.from) - top(d.to) - GAP))
			.attr('opacity', (d) => this.opacityOf(x.name, d.x) * this.opacityOf(y.name, d.y));

		const heads = this.asButtons(
			chart._add('g.column-name-layer')._add('g.column-name', columns),
			x.name,
			{ pick: (d) => (d.isOther ? null : this.togglePick(x.name, d.id)) }
		);
		heads
			._add('rect.hit-area', (d) => [d])
			.attr('x', (d) => d.left)
			.attr('y', -24)
			.attr('width', (d) => d.width)
			.attr('height', 22)
			.attr('fill', 'transparent');
		heads
			._add('text.column-text', (d) => [d])
			.call((names) => this.move(names, (places) => places.attr('x', (d) => d.left)))
			.attr('y', -9)
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 600)
			.attr('fill', 'var(--cfc-ink)')
			.text((d) => fitText(d.name, d.width - 4, this.textStyle(LABEL_SIZE, 600)));

		// A cell shows its value and share if both fit.
		const labels = columns.flatMap(({ left, width, cells: own }) =>
			own.flatMap((cell) => {
				const text = [
					`${y.names[cell.y]} ${formatShare(cell.share)}`,
					formatShare(cell.share)
				].find((option) => this.widthOf(option, LABEL_SIZE, 600) < width - 10);
				return text && top(cell.from) - top(cell.to) > 19 ? [{ ...cell, left, text }] : [];
			})
		);
		const texts = this.marks(chart._add('g.cell-text-layer'), 'text.cell-text', labels, {
			opacityOf: (d) => this.opacityOf(x.name, d.x) * this.opacityOf(y.name, d.y)
		})
			.attr('dy', '0.35em')
			.attr('pointer-events', 'none')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 600)
			.attr('fill', (d) => readableOn(d.color))
			.text((d) => d.text);
		this.move(texts, (places) =>
			places.attr('x', (d) => d.left + 6).attr('y', (d) => (top(d.from) + top(d.to)) / 2)
		);
		this.showLast(texts);
	}

	keepClear(event, d) {
		return [...super.keepClear(event), ...this.labelsOf('.cell-text', d.id)];
	}

	tipOf(d) {
		return {
			title: d.name,
			value: formatCount(d.value),
			rows:
				d.share === undefined
					? []
					: [{ name: 'of the column', color: d.color, value: formatShare(d.share) }]
		};
	}
}

export const types = {
	mosaic: {
		Chart: Mosaic,
		icon: Palette,
		width: 6,
		shared: ['sum'],
		fields: { x: { accepts: ['category'] }, y: { accepts: ['category'] } },
		options: { limit: { type: 'number', default: 10 } },
		heading: '{y} by {x}',
		about:
			'Wider columns have more {rows}, and the cells show how each column splits by {y}. Click a cell to filter by both values, or click a column name to filter by one.'
	}
};
