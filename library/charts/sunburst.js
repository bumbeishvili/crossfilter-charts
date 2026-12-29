import * as d3 from 'd3';
import { Sun } from 'lucide';
import { readableOn } from '../themes.js';
import { formatShare } from './chart.js';
import { fitText, linesFor } from './text.js';
import { ROOT, TreeChart } from './tree-chart.js';

const HOLE = 0.3; // of the radius
const LABEL_SIZE = 11;
const LINE_HEIGHT = 13;
const PALER = 0.28; // how much lighter each ring is than the one inside it

/** Rings inside rings, with the main groups on the inside. The middle shows the share of one value. */
export class Sunburst extends TreeChart {
	constructor(ownAttrs) {
		super({
			height: 400,
			levels: 2,
			limit: 10,
			color: undefined,
			marginTop: 2,
			marginBottom: 2,
			...ownAttrs
		});
	}

	openViews() {
		return [this.openView([this.getState().field], { split: null })];
	}

	draw() {
		const { chart, data, chartWidth, chartHeight, theme } = this.getState();
		const radius = Math.min(chartWidth, chartHeight) / 2;
		const deepest = d3.max(data, (d) => d.level) ?? 1;
		const total = d3.sum(
			data.filter((d) => d.level === 1),
			(d) => d.value
		);
		const root = d3
			.stratify()
			.id((d) => String(d.id))
			.parentId((d) => (d.id === ROOT ? null : String(d.parent ?? ROOT)))([{ id: ROOT }, ...data])
			.sum(() => 0)
			.eachAfter(
				(node) =>
					(node.value = node.children
						? d3.sum(node.children, (child) => child.value)
						: (node.data.value ?? 0))
			);
		d3.partition().size([2 * Math.PI, deepest + 1])(root);
		const colors = this.topColors();
		const colorOf = (d) =>
			d3.interpolateRgb(
				colors.get(d.top) ?? theme.other,
				theme.panel
			)((d.level - 1) * PALER + (d.isRest ? 0.25 : 0));
		const ring = (level) => radius * (HOLE + ((1 - HOLE) * level) / deepest);
		const arc = d3
			.arc()
			.startAngle(([start]) => start)
			.endAngle(([, end]) => end)
			.innerRadius(([, , level]) => ring(level - 1) + 1)
			.outerRadius(([, , level]) => ring(level))
			.padAngle(0.006)
			.padRadius(radius)
			.cornerRadius(2);
		const items = root
			.descendants()
			.slice(1)
			.map(({ data: d, x0, x1 }) => ({
				...d,
				angles: [x0, x1, d.level],
				order: x0 / (2 * Math.PI)
			}));

		const layer = chart
			._add('g.sun')
			.attr('transform', `translate(${chartWidth / 2},${chartHeight / 2})`);
		const picks = this.picksOf(this.getState().field);
		const resting =
			items.find((d) => d.id === picks[0]) ??
			d3.greatest(
				items.filter((d) => d.level === 1),
				(d) => d.value
			);
		const writeMiddle = (d) => d && this.drawMiddle(layer, d, total, ring(0));
		const arcs = this.marks(layer._add('g.arc-layer'), 'path.arc', items, {
			opacityOf: (d) => (this.isOn(d) ? 1 : 0.22)
		});
		this.asNodes(arcs)
			.attr('fill', colorOf)
			.on('mouseenter', (event, d) => this.withoutMotion(() => writeMiddle(d)))
			.on('mouseleave.middle', () => this.withoutMotion(() => writeMiddle(resting)));
		this.morph(arcs, (d) => d.angles, arc);
		writeMiddle(resting);

		// Names go from the center outwards. If the arc is wide enough, they use several lines.
		const width = ring(1) - ring(0) - 6;
		const middleOf = (level) => (ring(level) + ring(level - 1)) / 2;
		const named = items.flatMap((d) => {
			const [start, end, level] = d.angles;
			const room = (end - start) * middleOf(level) - 2;
			if (room < LINE_HEIGHT) return [];
			const style = this.textStyle(LABEL_SIZE, d.level === 1 ? 600 : 400);
			const lines = linesFor(d.name, width, room, LINE_HEIGHT, style);
			return lines.map((line, i) => ({
				...d,
				id: `${d.id} ${i}`,
				labelOf: d.id,
				line,
				shift: (i - (lines.length - 1) / 2) * LINE_HEIGHT
			}));
		});
		const texts = this.marks(layer._add('g.arc-name-layer'), 'text.arc-name', named)
			.call((names) => this.move(names, (places) => places.attr('y', (d) => d.shift), 'line'))
			.attr('dy', '0.35em')
			.attr('text-anchor', 'middle')
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', (d) => (d.level === 1 ? 600 : 400))
			.attr('pointer-events', 'none')
			.attr('fill', (d) => readableOn(colorOf(d)))
			.text((d) => d.line);
		// Names turn with their arcs, and are flipped where they would be upside down.
		this.morph(
			texts,
			({ angles: [start, end, level] }) => [(start + end) / 2, middleOf(level)],
			([middle, distance]) => {
				const turn = (middle * 180) / Math.PI - 90;
				return `rotate(${turn}) translate(${distance},0) rotate(${middle > Math.PI ? 180 : 0})`;
			},
			'transform'
		);
		this.showLast(texts);
	}

	keepClear(event, d) {
		const middle = this.getState().chart.selectAll('.share, .share-name');
		return [...this.labelsOf('.arc-name', d.id), ...middle.nodes()];
	}

	drawMiddle(layer, item, total, radius) {
		const d = { ...item, id: 'middle' }; // one id for all items, so that the number is animated
		const size = Math.min(34, radius * 0.5);
		const center = (texts) =>
			texts
				.attr('text-anchor', 'middle')
				.attr('pointer-events', 'none')
				.attr('fill', 'var(--cfc-ink)');
		layer
			._add('text.share', [d])
			.call(center)
			.attr('y', size * 0.2)
			.attr('font-size', size)
			.attr('font-weight', 700)
			.call((texts) =>
				this.writeNumbers(texts, ({ value }) => (total ? value / total : 0), formatShare)
			);
		layer
			._add('text.share-name', [d])
			.call(center)
			.attr('y', size * 0.2 + 18)
			.attr('font-size', 12)
			.text(fitText(this.tipOf(d).title, radius * 1.65, this.textStyle(12)));
	}
}

export const types = {
	sunburst: {
		Chart: Sunburst,
		icon: Sun,
		width: 6,
		shared: ['sum'],
		fields: { field: { accepts: ['tree', 'category'] } },
		options: { levels: { type: 'number', default: 2 }, limit: { type: 'number', default: 10 } },
		heading: '{field}',
		about:
			'The inner ring shows the main groups. The rings around it show what each group contains. A longer segment means {more}. Click a segment to filter by it.'
	}
};
