import * as d3 from 'd3';
import { Waypoints } from 'lucide';
import { Chart, formatCount, isOver } from './chart.js';
import { fitText } from './text.js';

const LARGEST = 0.085; // the radius of the largest circle, as a share of the shorter side
const SMALLEST = 3;
const RING = 0.22; // the thickness of the ring, as a share of the radius
const THICKEST = 9; // pixels, the width of the strongest link
const FINGER = 14; // pixels, the width of the area of a link that reacts to the pointer
const NAME_SIZE = 12;
const NAME_LENGTH = 110; // pixels
const NAME_ROOM = 18; // below a circle
const DISTANCE = 0.22; // between two linked circles, as a share of the shorter side
const STEPS = 220; // of the first layout
const LATER_STEPS = 60; // of a layout that starts from the previous one

/**
 * The values of a list as circles, linked if rows have both. In most lists, nearly all values appear together
 * at least once. So each value is linked to the few values that it appears with most often.
 */
export class Network extends Chart {
	constructor(ownAttrs) {
		super({ field: null, height: 370, limit: 30, links: 3, ...ownAttrs });
	}

	/** The field with its first values. Later values are grouped, and the group isn't drawn. */
	shownField() {
		const { field, limit, store } = this.getState();
		return store.firstValues(field, limit);
	}

	openViews() {
		const field = this.shownField();
		return [this.openView([field]), this.openView([field, field], { split: null })];
	}

	read() {
		const { views, limit } = this.getState();
		const [single, double] = views;
		const nodes = this.itemsOf(single, limit).filter(({ value }) => value > 0);
		const both = (a, b) => double.counts[a.id * double.across + b.id];
		const strongest = nodes.flatMap((a) =>
			d3
				.sort(
					nodes.filter((b) => b !== a && both(a, b)),
					(b) => -both(a, b)
				)
				.slice(0, this.getState().links)
				.map((b) => d3.sort([a, b], ({ id }) => id))
		);
		const links = d3
			.groups(strongest, ([a, b]) => `${a.id} ${b.id}`)
			.map(([id, [[a, b]]]) => ({
				id,
				a: a.id,
				b: b.id,
				name: `${a.name} + ${b.name}`,
				value: both(a, b),
				count: both(a, b)
			}));
		return { nodes, links };
	}

	emptied(data) {
		return data;
	}

	/** Whether a link passes the filter: with both values, or with one of them if any is enough. */
	isLinkOn({ a, b }) {
		const { store, field } = this.getState();
		const { picks, hasAll } = store.selection(field) ?? {};
		if (!picks) return true;
		return hasAll ? picks.includes(a) && picks.includes(b) : picks.includes(a) || picks.includes(b);
	}

	draw() {
		const {
			chart,
			data,
			chartWidth,
			chartHeight,
			field: name,
			hasEntered,
			theme
		} = this.getState();
		const radius = d3
			.scaleSqrt()
			.domain([0, d3.max(data.nodes, (d) => d.value) || 1])
			.range([0, Math.min(chartWidth, chartHeight) * LARGEST]);
		const nodes = this.layOut(
			data.nodes.map((d, i) => ({
				...d,
				r: Math.max(SMALLEST, radius(d.value)),
				order: i / data.nodes.length
			}))
		);
		const nodeOf = new Map(nodes.map((d) => [d.id, d]));
		const ends = ({ a, b }) => [nodeOf.get(a), nodeOf.get(b)].flatMap(({ x, y }) => [x, y]);
		const thickness = d3
			.scaleSqrt()
			.domain([0, d3.max(data.links, (d) => d.value) || 1])
			.range([0, THICKEST]);

		const links = this.marks(
			chart._add('g.link-layer'),
			'g.link',
			d3.sort(data.links, (d) => -d.value).map((d) => ({ ...d, order: 0.6 })),
			{ opacityOf: (d) => (this.isLinkOn(d) ? 1 : 0.2) }
		);
		this.asButtons(links, name, {
			pick: (d) =>
				this.togglePair([
					[name, d.a],
					[name, d.b]
				])
		});
		const line = ([x1, y1, x2, y2]) => `M${x1},${y1}L${x2},${y2}`;
		this.morph(
			links
				._add('path.link-line', (d) => [d])
				.attr('stroke', theme.other)
				.attr('stroke-linecap', 'round')
				.attr('stroke-width', (d) => Math.max(1, thickness(d.value))),
			ends,
			line
		);
		this.morph(
			links
				._add('path.hit-area', (d) => [d])
				.attr('stroke', 'transparent')
				.attr('stroke-width', FINGER),
			ends,
			line
		);

		const circles = this.marks(chart._add('g.node-layer'), 'g.node', nodes, {
			opacityOf: (d) => this.opacityOf(name, d.id)
		});
		this.asButtons(circles, name)
			.on('mouseenter', (event, d) => this.light(d.id))
			.on('mouseleave.links', () => this.light(null));
		this.move(circles, (places) => places.attr('transform', (d) => `translate(${d.x},${d.y})`));
		this.drawCircles(circles, hasEntered);
		this.drawNames(circles, nodes);
	}

	/** While the pointer is on a value, only its links are visible. */
	light(id) {
		this.getState()
			.chart.selectAll('.link-line')
			.style('stroke', (d) => (id === d.a || id === d.b ? 'var(--cfc-accent)' : null))
			.style('stroke-opacity', (d) => (id === null || id === d.a || id === d.b ? null : 0.25));
	}

	/** A plain circle, or a ring that is split by color. */
	drawCircles(groups, hasEntered) {
		const { color, theme } = this.getState();
		const field = this.shownField();
		const own = this.colorsOf(field);
		const fillOf = (d) => (field.colors && !color ? own[d.id] : theme.accent);
		const middles = groups
			._add('circle.middle', (d) => [d])
			.attr('fill', (d) => (color ? 'var(--cfc-panel)' : fillOf(d)))
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 3);
		this.move(middles, (places) => places.attr('r', (d) => (hasEntered ? d.r : 0)));
		// Each part is a circle drawn with one dash. With a path length of 1, a dash is as long as the share.
		const rings = groups
			._add('circle.part', (d) =>
				color
					? d.parts.map((part) => ({
							...part,
							order: d.order,
							r: hasEntered ? d.r : 0,
							start: part.from / d.value,
							share: (part.to - part.from) / d.value
						}))
					: []
			)
			.attr('fill', 'none')
			.attr('stroke', (d) => d.color)
			.attr('pathLength', 1)
			.attr('transform', 'rotate(-90)');
		const ringWidth = (d) => Math.min(d.r, Math.max(2.5, d.r * RING));
		this.move(rings, (places) =>
			places
				.attr('r', (d) => Math.max(0, d.r - ringWidth(d) / 2))
				.attr('stroke-width', ringWidth)
				.attr('stroke-dasharray', (d) => `${d.share} ${1 - d.share}`)
				.attr('stroke-dashoffset', (d) => -d.start)
		);
	}

	/**
	 * Writes the names, starting with the largest circle. A name is below its circle, or else above or next to
	 * it. A name that would cover another name or circle is left out.
	 */
	drawNames(groups, nodes) {
		const { chartWidth, chartHeight } = this.getState();
		const taken = nodes.map(({ x, y, r }) => ({
			left: x - r,
			right: x + r,
			top: y - r,
			bottom: y + r
		}));
		const names = new Map();
		d3.sort(nodes, (d) => -d.value).map(({ id, name, x, y, r }) => {
			const text = fitText(name, NAME_LENGTH, this.textStyle(NAME_SIZE, 500));
			const half = this.widthOf(text, NAME_SIZE, 500) / 2;
			const away = NAME_SIZE / 2 + 3;
			const place = [
				[0, r + away],
				[0, -r - away],
				[r + half + 5, 0],
				[-r - half - 5, 0]
			].find(([right, down]) => {
				const box = {
					left: x + right - half,
					right: x + right + half,
					top: y + down - NAME_SIZE / 2,
					bottom: y + down + NAME_SIZE / 2
				};
				const isInside =
					box.left >= 0 && box.right <= chartWidth && box.top >= 0 && box.bottom <= chartHeight;
				if (!isInside || taken.some((other) => isOver(box, other))) return false;
				taken.push(box);
				return true;
			});
			if (place) names.set(id, { text, place });
		});
		const labels = groups
			._add('text.node-name', (d) => (names.has(d.id) ? [{ ...d, ...names.get(d.id) }] : []))
			.attr('text-anchor', 'middle')
			.attr('dy', '0.35em')
			.attr('font-size', NAME_SIZE)
			.attr('font-weight', 500)
			.attr('fill', 'var(--cfc-ink)')
			.attr('stroke', 'var(--cfc-panel)') // keeps the name readable on top of a link
			.attr('stroke-width', 3)
			.attr('paint-order', 'stroke')
			.text((d) => d.text);
		this.move(labels, (places) => places.attr('x', (d) => d.place[0]).attr('y', (d) => d.place[1]));
		this.showLast(labels);
	}

	/**
	 * Positions the circles, so that linked ones are close to each other. The layout starts from the last
	 * positions, so a filter moves them only a little.
	 */
	layOut(items) {
		const { data, chartWidth: width, chartHeight: height, layout } = this.getState();
		const size = `${width} ${height}`;
		const key = [size, ...items.map(({ id, r }) => `${id}:${r}`)].join();
		if (layout?.key !== key) {
			const before = layout?.size === size ? layout.places : new Map();
			const places = new Map(
				spread(items, data.links, width, height, before).map(({ id, x, y }) => [id, { x, y }])
			);
			// Keep the positions of removed circles, because a filter can bring them back.
			this.setState({ layout: { key, size, places: new Map([...before, ...places]) } });
		}
		return items.map((d) => ({ ...d, ...this.getState().layout.places.get(d.id) }));
	}

	tipOf(d) {
		if (d.a === undefined) return super.tipOf(d);
		return { title: d.name, value: formatCount(d.value), rows: [] };
	}
}

function spread(items, links, width, height, before) {
	const side = Math.min(width, height);
	const isFirst = !before.size;
	const nodes = items.map((d, i) => {
		// The first positions are a spiral with the most common values in the middle.
		const away = 0.4 * Math.sqrt(i / items.length);
		const start = [
			width * (0.5 + Math.cos(i * 2.4) * away),
			height * (0.5 + Math.sin(i * 2.4) * away)
		];
		const { x, y } = before.get(d.id) ?? { x: start[0], y: start[1] };
		return { id: d.id, r: d.r, x, y };
	});
	const keepInside = () =>
		nodes.map((d) => {
			const room = Math.max(d.r, NAME_LENGTH / 3);
			d.x = Math.max(room, Math.min(width - room, d.x));
			d.y = Math.max(d.r + 2, Math.min(height - d.r - NAME_ROOM, d.y));
		});
	d3.forceSimulation(nodes)
		.alpha(isFirst ? 1 : 0.15)
		.force(
			'links',
			d3
				.forceLink(links.map(({ a, b }) => ({ source: a, target: b })))
				.id((d) => d.id)
				.distance(side * DISTANCE)
				.strength(0.25)
		)
		.force('apart', d3.forceManyBody().strength(-side))
		.force('x', d3.forceX(width / 2).strength(0.1 * (height / width) ** 2))
		.force('y', d3.forceY(height / 2).strength(0.1 * Math.max(1, width / height)))
		.force('room', d3.forceCollide((d) => d.r + NAME_ROOM / 2).iterations(3))
		.force('inside', keepInside)
		.stop()
		.tick(isFirst ? STEPS : LATER_STEPS);
	const middleOf = (side) => d3.mean(d3.extent(nodes, (d) => d[side]));
	const [right, down] = [width / 2 - middleOf('x'), (height - NAME_ROOM) / 2 - middleOf('y')];
	nodes.map((d) => {
		d.x += right;
		d.y += down;
	});
	keepInside();
	return nodes;
}

export const types = {
	network: {
		Chart: Network,
		icon: Waypoints,
		width: 6,
		shared: ['color'],
		fields: { field: { accepts: ['list'] } },
		options: {
			links: { type: 'number', default: 3 },
			limit: { type: 'number', default: 30 }
		},
		heading: '{field}',
		about:
			'A larger circle has more {rows}. A thicker line joins values that appear together more often. Click a circle to filter by its value, or a line to filter by both values.'
	}
};
