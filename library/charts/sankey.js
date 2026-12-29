import * as d3 from 'd3';
import { Workflow } from 'lucide';
import { sankey, sankeyJustify } from 'd3-sankey';
import { MISSING } from '../data/fields.js';
import { Chart, formatCount } from './chart.js';
import { linesFor } from './text.js';

const NODE_WIDTH = 12;
const LABEL_SIZE = 12.5;
const LINE_HEIGHT = 14;
const NODE_GAP = 9;
const BAND_ROOM = 12; // pixels, the minimum height of the area that reacts to a finger
const LABEL_SHARE = 0.27; // the maximum share of the width for the names on one side

/** Shows how two categories relate. Wider bands have more rows. */
export class Sankey extends Chart {
	constructor(ownAttrs) {
		super({
			from: null,
			to: null,
			limit: 9,
			height: 380,
			color: undefined,
			marginTop: 6,
			marginBottom: 6,
			...ownAttrs
		});
	}

	sides() {
		const { from, to, store, limit } = this.getState();
		return [from, to].map((name) =>
			store.firstValues(name, this.fieldOf(name).isOrdered ? 24 : limit)
		);
	}

	openViews() {
		return [this.openView(this.sides(), { split: null })];
	}

	read() {
		const [view] = this.getState().views;
		const [first, second] = this.sides();
		const nodeOf = (field, side, code) => ({
			id: `${side} ${code}`,
			side,
			code,
			field: field.name,
			name: field.names[code] ?? MISSING,
			isOther: field.hasOther && code === field.size - 1,
			color: this.colorsOf(field)[code]
		});
		const nodes = [
			...d3.range(first.size + 1).map((code) => nodeOf(first, 'from', code)),
			...d3.range(second.size + 1).map((code) => nodeOf(second, 'to', code))
		];
		const links = d3.cross(d3.range(first.size + 1), d3.range(second.size + 1)).map(([a, b]) => ({
			id: `${a} ${b}`,
			source: `from ${a}`,
			target: `to ${b}`,
			a,
			b,
			...this.amountOf(view, a * view.across + b)
		}));
		return { nodes, links };
	}

	emptied(data) {
		return data;
	}

	measure() {
		super.measure();
		const { svgWidth } = this.getState();
		const widthOf = (field) =>
			Math.min(
				svgWidth * LABEL_SHARE,
				(d3.max([...field.names.slice(0, 24), MISSING], (name) =>
					this.widthOf(name, LABEL_SIZE, 600)
				) ?? 0) + 14
			);
		const [first, second] = this.sides();
		this.setState({ marginLeft: widthOf(first), marginRight: widthOf(second) });
		this.setSize();
	}

	draw() {
		const {
			chart,
			data,
			chartWidth,
			chartHeight,
			theme,
			marginLeft,
			marginRight,
			mainColor,
			hasEntered
		} = this.getState();
		const links = data.links.filter(({ value }) => value > 0);
		const used = new Set(links.flatMap(({ source, target }) => [source, target]));
		const graph = links.length
			? sankey()
					.nodeId((d) => d.id)
					.nodeAlign(sankeyJustify)
					.nodeSort((a, b) => a.code - b.code)
					.linkSort((a, b) => a.source.code - b.source.code || a.target.code - b.target.code)
					.nodeWidth(NODE_WIDTH)
					.nodePadding(NODE_GAP)
					.extent([
						[0, 2],
						[chartWidth, chartHeight - 2]
					])({
					nodes: data.nodes.filter(({ id }) => used.has(id)).map((d) => ({ ...d })),
					links: links.map((d) => ({ ...d }))
				})
			: { nodes: [], links: [] };
		const [first, second] = this.sides();
		const opacityOf = (d) =>
			this.opacityOf(first.name, this.codeOf(first, d.a)) *
			this.opacityOf(second.name, this.codeOf(second, d.b));

		const bandData = graph.links.map((d) => ({
			...d,
			name: `${d.source.name}, ${d.target.name}`,
			order: d.source.code / first.size
		}));
		const pickBand = (d) =>
			d.source.isOther || d.target.isOther
				? null
				: this.togglePair([
						[first.name, this.codeOf(first, d.a)],
						[second.name, this.codeOf(second, d.b)]
					]);
		// A larger invisible target for each thin band. It is below all bands, so that it doesn't cover another one.
		const rooms = chart
			._add('g.room-layer')
			._add('path.band-room', bandData)
			.attr('fill', 'none')
			.attr('stroke', 'transparent')
			.attr('stroke-width', (d) => Math.max(BAND_ROOM, d.width))
			.style('cursor', 'pointer')
			.on('click', (event, d) => pickBand(d))
			.on('mousemove', (event, d) => this.showTip(event, d))
			.on('mouseleave', (event) => this.showTip(event, null));
		const bands = this.marks(chart._add('g.band-layer'), 'path.band', bandData, {
			opacityOf,
			leaveTo: (gone) => this.animate(gone).attr('stroke-width', 0)
		});
		this.asButtons(bands, first.name, { pick: pickBand });
		const numbersOf = ({ source, target, y0, y1, width }) => [source.x1, y0, target.x0, y1, width];
		const draw = ([x0, y0, x1, y1]) => {
			const middle = (x0 + x1) / 2;
			return `M${x0},${y0}C${middle},${y0},${middle},${y1},${x1},${y1}`;
		};
		bands
			.attr('fill', 'none')
			.attr('stroke', (d) => (second.name === mainColor ? d.target : d.source).color ?? theme.other)
			.attr('stroke-opacity', 0.38);
		this.morph(rooms, numbersOf, draw);
		this.morph(bands, numbersOf, draw);
		this.animate(bands, 'width').attr('stroke-width', (d) =>
			hasEntered ? Math.max(0.6, d.width) : 0
		);

		const nodes = this.marks(chart._add('g.node-layer'), 'g.node', graph.nodes, {
			opacityOf: (d) =>
				this.opacityOf(d.field, this.codeOf(d.side === 'from' ? first : second, d.code))
		});
		this.asButtons(nodes, first.name, {
			pick: (d) =>
				d.isOther
					? null
					: this.togglePick(d.field, this.codeOf(this.fieldOf(d.field), d.code, d.side))
		});
		// The bar, its name and the gap between them are one click target.
		nodes
			._add('rect.node-room', (d) => [d])
			.attr('fill', 'transparent')
			.attr('x', (d) => (d.side === 'from' ? d.x0 - marginLeft : d.x0))
			.attr('y', (d) => d.y0)
			.attr('width', (d) => NODE_WIDTH + (d.side === 'from' ? marginLeft : marginRight))
			.attr('height', (d) => Math.max(1, d.y1 - d.y0));
		const bars = nodes
			._add('rect.node-bar', (d) => [d])
			.attr('fill', (d) => d.color)
			.attr('rx', Math.min(3, theme.radius));
		this.move(bars, (places) =>
			places
				.attr('x', (d) => d.x0)
				.attr('y', (d) => d.y0)
				.attr('width', NODE_WIDTH)
				.attr('height', (d) => Math.max(1, d.y1 - d.y0))
		);
		const labels = nodes
			._add('text.node-name', (d) => [d])
			.attr('text-anchor', (d) => (d.side === 'from' ? 'end' : 'start'))
			.attr('font-size', LABEL_SIZE)
			.attr('font-weight', 500)
			.attr('fill', 'var(--cfc-ink)');
		const linesOf = ({ name, side, y0, y1 }) => {
			const width = (side === 'from' ? marginLeft : marginRight) - 12;
			const room = y1 - y0 + NODE_GAP;
			return linesFor(name, width, room, LINE_HEIGHT, this.textStyle(LABEL_SIZE, 600));
		};
		labels
			._add('tspan.name-line', (d) =>
				linesOf(d).map((text, id, { length }) => ({ id, text, length, side: d.side }))
			)
			.attr('x', (d) => (d.side === 'from' ? -8 : chartWidth + 8))
			.attr('dy', (d) =>
				d.id ? LINE_HEIGHT : LABEL_SIZE * 0.35 - ((d.length - 1) / 2) * LINE_HEIGHT
			)
			.text((d) => d.text);
		this.move(labels, (places) => places.attr('y', (d) => (d.y0 + d.y1) / 2));
		this.showLast(labels);
	}

	/** The shortened field has "no value" after "Other". In the store, its code is the size of the field. */
	codeOf(shown, code) {
		const field = this.fieldOf(shown.name);
		const { size } = this.sides().find(({ name }) => name === shown.name);
		return code === size ? field.size : code;
	}

	tipOf(d) {
		return { title: d.name, value: formatCount(d.count ?? d.value) };
	}
}

export const types = {
	sankey: {
		Chart: Sankey,
		icon: Workflow,
		width: 6,
		shared: ['sum'],
		fields: { from: { accepts: ['category'] }, to: { accepts: ['category'] } },
		options: { limit: { type: 'number', default: 9 } },
		heading: '{from} and {to}',
		about:
			'Wider bands have more {rows} with both values. Click a band to filter by both values, or click a name to filter by one.'
	}
};
