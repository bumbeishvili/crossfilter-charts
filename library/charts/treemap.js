import * as d3 from 'd3';
import { formatCount } from './chart.js';
import { fitText, wrapText } from './text.js';
import { ROOT, TreeChart } from './tree-chart.js';

const LINE_HEIGHT = 1.22;
const WIDER = 1.7; // tiles come out about this many times wider than high, so that names fit
const NARROW = 560; // below this width the chart leaves out the last level, to keep room for the names
const FILL_OPACITY = 0.42; // light enough for text on every colour
const FADED = 0.22;
const SMALL = 0.7; // the size from which a box grows in the entrance
const SMALLEST = 3; // pixels, below which a tile is not drawn

// How a box looks that holds others, by its level. `gap` is the space after it, `head` the height of
// its heading and `side` the space around what it holds.
const BOXES = {
	1: { gap: 10, head: 32, side: 7, fontSize: 14.5, fill: 'var(--cfc-raised)', icon: 17 },
	2: { gap: 5, head: 25, side: 4, fontSize: 12.5, fill: 'var(--cfc-panel)', icon: 0 }
};
const TILE = { gap: 2, padding: 6, fontSize: 12 };

/** Boxes in boxes, larger for more rows. The innermost ones are tiles, divided by colour. */
export class Treemap extends TreeChart {
	constructor(ownAttrs) {
		super({ height: 460, marginTop: 0, marginBottom: 0, ...ownAttrs });
	}

	/** How many levels are drawn: those the tree has, one less on a narrow chart. */
	depth() {
		const { levels, svgWidth } = this.getState();
		const deepest = d3.max(this.treeField().nodes ?? [], ({ level }) => level) ?? 1;
		const wanted = Math.min(levels, deepest, 3);
		return svgWidth < NARROW ? Math.min(2, wanted) : wanted;
	}

	/** The boxes have their places from the start. `placeGroups` hides them until the entrance. */
	emptied(data) {
		return data;
	}

	draw() {
		const depth = this.depth();
		const nodes = this.layOut(depth).filter((d) => d.width > SMALLEST && d.height > SMALLEST);
		this.drawBoxes(nodes.filter((d) => !d.isTile));
		this.drawTiles(nodes.filter((d) => d.isTile));
	}

	/** The place and size of every box, the outer ones first. */
	layOut(depth) {
		const { data, chartWidth, chartHeight } = this.getState();
		const shown = data.filter((d) => d.level <= depth && d.value > 0);
		const root = d3
			.stratify()
			.id((d) => String(d.id))
			.parentId((d) => (d.id === ROOT ? null : String(d.parent ?? ROOT)))([{ id: ROOT }, ...shown])
			.sum(() => 0)
			.eachAfter(
				(node) =>
					(node.value = node.children
						? d3.sum(node.children, (child) => child.value)
						: (node.data.value ?? 0))
			)
			.sort((a, b) => !!a.data.isRest - !!b.data.isRest || b.value - a.value);
		const boxOf = (node) => (node.children && node.depth ? BOXES[node.depth] : null);
		const gapOf = (node) =>
			node.children
				? BOXES[node.depth].gap
				: node.depth === 1 && depth > 1
					? BOXES[1].gap
					: TILE.gap;
		// The last box in a row needs no gap after it, so the layout may run over the edge by one gap.
		const outerGap = root.children ? d3.max(root.children, gapOf) : 0;
		const after = (node) =>
			boxOf(node)
				? boxOf(node).gap +
					boxOf(node).side -
					(node.depth + 1 < depth ? BOXES[node.depth + 1].gap : TILE.gap)
				: 0;
		d3
			.treemap()
			.tile(d3.treemapSquarify.ratio(1.2))
			.size([(chartWidth + outerGap) / WIDER, chartHeight + outerGap])
			.paddingTop((node) => boxOf(node)?.head ?? 0)
			.paddingLeft((node) => (boxOf(node)?.side ?? 0) / WIDER)
			.paddingRight((node) => after(node) / WIDER)
			.paddingBottom(after)(root);
		return root
			.descendants()
			.slice(1)
			.map((node) => ({
				...node.data,
				isTile: !node.children,
				isOuter: node.depth === 1,
				x: node.x0 * WIDER,
				y: node.y0,
				width: Math.max(0, (node.x1 - node.x0) * WIDER - gapOf(node)),
				height: Math.max(0, node.y1 - node.y0 - gapOf(node)),
				// The entrance goes from the outer boxes to the inner ones, and from the top left.
				order: (node.depth - 1 + (node.x0 * WIDER + node.y0) / (chartWidth + chartHeight)) / depth
			}));
	}

	/** Puts groups in their places and makes them buttons. */
	placeGroups(groups) {
		this.asNodes(groups);
		if (!this.getState().hasEntered) {
			const inset = (size) => (size * (1 - SMALL)) / 2;
			return groups
				.attr(
					'transform',
					(d) => `translate(${d.x + inset(d.width)},${d.y + inset(d.height)}) scale(${SMALL})`
				)
				.attr('opacity', 0);
		}
		const isNew = function () {
			return !this.hasAttribute('transform');
		};
		groups.filter(isNew).attr('transform', (d) => `translate(${d.x},${d.y})`);
		this.animate(groups)
			.attr('transform', (d) => `translate(${d.x},${d.y}) scale(1)`)
			.attr('opacity', (d) => (this.isOn(d) ? 1 : FADED));
		return groups;
	}

	cornerOf(share) {
		return Math.min(14, this.getState().theme.radius) * share;
	}

	drawBoxes(boxes) {
		const { chart } = this.getState();
		const { icons } = this.treeField();
		const styleOf = (d) => BOXES[d.level];
		const groups = this.placeGroups(chart._add('g.box-layer')._add('g.box', boxes));
		const frames = groups
			._add('rect.box-frame', (d) => [d])
			.attr('fill', (d) => styleOf(d).fill)
			.attr('rx', (d) => this.cornerOf(d.level === 1 ? 0.8 : 0.5));
		this.animate(frames)
			.attr('width', (d) => d.width)
			.attr('height', (d) => d.height);
		const iconSize = (d) => (icons?.[d.name] && d.width > 60 ? styleOf(d).icon : 0);
		const marks = groups
			._add('g.box-icon', (d) => (iconSize(d) ? [d] : []))
			.attr('transform', 'translate(9,8)')
			.attr('stroke', 'var(--cfc-accent)');
		this.drawIcons(marks, (d) => this.iconOf(icons[d.name]), BOXES[1].icon);
		const texts = groups
			._add('text.box-name', (d) => [d])
			.attr('x', (d) => 9 + (iconSize(d) ? iconSize(d) + 7 : 0))
			.attr('y', (d) => styleOf(d).head / 2)
			.attr('dy', '0.36em')
			.attr('font-size', (d) => styleOf(d).fontSize);
		texts
			._add('tspan.box-text', (d) => {
				const { fontSize, head } = styleOf(d);
				if (d.height < head - 6) return [];
				const number = this.formatValue(d.value);
				const room = d.width - 18 - (iconSize(d) ? iconSize(d) + 7 : 0);
				const nameWidth = this.widthOf(d.name, fontSize, 650);
				if (nameWidth + 8 + this.widthOf(number, fontSize) <= room)
					return [
						{ id: 0, text: d.name },
						{ id: 1, text: number }
					];
				return [{ id: 0, text: fitText(d.name, room, this.textStyle(fontSize, 650)) }];
			})
			.attr('dx', (d) => (d.id ? 7 : 0))
			.attr('font-weight', (d) => (d.id ? 400 : 650))
			.attr('fill', (d) => (d.id ? 'var(--cfc-muted)' : 'var(--cfc-ink)'))
			.text((d) => d.text);
	}

	drawTiles(tiles) {
		const { chart, color } = this.getState();
		const topColors = this.topColors();
		const groups = this.placeGroups(chart._add('g.tile-layer')._add('g.tile', tiles));
		const layers = groups
			._add('rect.part', (d) => {
				if (!color)
					return [
						{
							id: 'all',
							color: topColors.get(d.top) ?? 'var(--cfc-muted)',
							y: 0,
							width: d.width,
							height: d.height
						}
					];
				const y = d3
					.scaleLinear()
					.domain([0, d.value || 1])
					.range([d.height, 0]);
				return d.parts.map(({ id, color: fill, from, to }) => ({
					id,
					color: fill,
					y: y(to),
					width: d.width,
					height: Math.max(0, y(from) - y(to))
				}));
			})
			.attr('fill', (d) => d.color)
			.attr('fill-opacity', FILL_OPACITY);
		this.animate(layers)
			.attr('y', (d) => d.y)
			.attr('width', (d) => d.width)
			.attr('height', (d) => d.height);
		groups
			._add('text.tile-name', (d) => [d])
			.attr('font-size', TILE.fontSize)
			.attr('fill', (d) => (d.isRest ? 'var(--cfc-muted)' : 'var(--cfc-ink)'))
			.attr('transform', `translate(${TILE.padding},${TILE.padding - 1})`)
			._add('tspan.tile-line', (d) => this.linesFor(d).map((line, id) => ({ ...line, id })))
			.attr('x', 0)
			.attr('y', (d) => `${0.88 + d.id * LINE_HEIGHT}em`)
			.attr('font-weight', (d) => d.weight)
			.text((d) => d.text);
	}

	/** The name and the number of a tile, or only the name, or nothing: as much as there is room for. */
	linesFor({ name, value, width, height }) {
		const inner = width - 2 * TILE.padding;
		const room = Math.floor((height - 2 * TILE.padding + 4) / (TILE.fontSize * LINE_HEIGHT));
		if (room < 1) return [];
		const wrapped = wrapText(name, inner, this.textStyle(TILE.fontSize, 500));
		const cut = fitText(name, inner, this.textStyle(TILE.fontSize, 500));
		const lines = wrapped.length && wrapped.length <= room ? wrapped : cut.length > 4 ? [cut] : [];
		if (!lines.length) return [];
		const number = this.getState().sum ? this.formatValue(value) : formatCount(value);
		const hasNumber = lines.length < room && this.widthOf(number, TILE.fontSize, 700) <= inner;
		return [
			...lines.map((text) => ({ text, weight: 500 })),
			...(hasNumber ? [{ text: number, weight: 700 }] : [])
		];
	}
}
