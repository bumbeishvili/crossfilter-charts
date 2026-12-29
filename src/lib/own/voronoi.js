import * as d3 from 'd3';
import { Hexagon } from 'lucide';
import { addChartType } from 'crossfilter-charts';

const ROUNDNESS = 3; // the outline: 2 is an ellipse, and higher numbers are closer to a rectangle
const MOST_STEPS = 150; // for finding the layout
const MOST_ERROR = 0.01; // the share of the area that may be in the wrong cell
const CORRECTION = 0.3; // how much of a wrong area is corrected in each step
const GOLDEN_ANGLE = 2.4; // in radians, spreads the first sites evenly
const FONT_SIZES = [15, 13, 11];
const LINE_LETTERS = [22, 14, 10, 7]; // the line lengths to try for a name
const NO_LABEL = { size: 0, lines: [] };
const GAP = 12; // between the legend and the chart

const areaOf = (polygon) => Math.abs(d3.polygonArea(polygon));
const distance = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** Cuts a polygon between two sites and returns the part that belongs to site `a`. */
function cut(polygon, a, b) {
	const leads = polygon.map(
		([x, y]) => distance({ x, y }, b) - b.weight - distance({ x, y }, a) + a.weight
	);
	if (leads.every((lead) => lead > 0)) return polygon;
	return polygon.flatMap(([x, y], i) => {
		const next = (i + 1) % polygon.length;
		const [nextX, nextY] = polygon[next];
		const share = leads[i] / (leads[i] - leads[next]);
		const crossing = [x + (nextX - x) * share, y + (nextY - y) * share];
		const isCrossing = leads[i] > 0 !== leads[next] > 0;
		return [...(leads[i] > 0 ? [[x, y]] : []), ...(isCrossing ? [crossing] : [])];
	});
}

/** Splits a polygon into one cell for each site. A higher weight makes a cell larger. */
const split = (polygon, sites) =>
	sites.map((a) => sites.reduce((cell, b) => (a === b ? cell : cut(cell, a, b)), polygon));

/** Moves the sites and changes their weights until the area of each cell matches its value. */
function relax(polygon, sites) {
	const area = areaOf(polygon);
	const total = d3.sum(sites, ({ item }) => item.value);
	for (let step = 0; step < MOST_STEPS; step++) {
		const cells = split(polygon, sites);
		const missing = sites.map(({ item }, i) => (item.value / total) * area - areaOf(cells[i]));
		if (d3.sum(missing, Math.abs) < area * MOST_ERROR) return cells;
		sites.map((site, i) => {
			if (cells[i].length) [site.x, site.y] = d3.polygonCentroid(cells[i]);
			site.weight += missing[i] * CORRECTION;
		});
	}
	return split(polygon, sites);
}

/** Draws a polygon with rounded corners. */
function rounded(polygon, radius) {
	const towards = ([x, y], [nextX, nextY]) => {
		const share = Math.min(0.5, radius / (Math.hypot(nextX - x, nextY - y) || 1));
		return [x + (nextX - x) * share, y + (nextY - y) * share];
	};
	const corners = polygon.map((corner, i) => {
		const next = polygon[(i + 1) % polygon.length];
		return `${towards(corner, polygon.at(i - 1))}Q${corner} ${towards(corner, next)}`;
	});
	return corners.length ? `M${corners.join('L')}Z` : null;
}

/** Splits a name into lines of up to `letters` letters. */
const wrap = (name, letters) =>
	name.split(' ').reduce((lines, word) => {
		const longer = `${lines.at(-1)} ${word}`;
		return lines.length && longer.length <= letters
			? [...lines.slice(0, -1), longer]
			: [...lines, word];
	}, []);

/**
 * Finds the largest label that fits a cell: the name and the value, only the name, or nothing. If there is
 * room, the largest cell of a group also has the name of the `group`.
 */
function labelFor(cell, name, value, group) {
	if (!cell.length) return NO_LABEL;
	const [x, y] = d3.polygonCentroid(cell);
	const options = [[group, name, value], [name, value], [name]].slice(group ? 0 : 1);
	const labels = options.flatMap((texts) =>
		d3.cross(FONT_SIZES, LINE_LETTERS, (size, letters) => ({
			size,
			lines: texts.flatMap((text) =>
				wrap(text, letters).map((line) => ({ line, isGroup: text === group }))
			)
		}))
	);
	const label = labels.find(({ size, lines }) => {
		const halfWidth = d3.max(lines, ({ line }) => line.length) * size * 0.29 + 3;
		const halfHeight = lines.length * size * 0.6 + 2;
		return d3
			.cross([x - halfWidth, x + halfWidth], [y - halfHeight, y + halfHeight])
			.every((corner) => d3.polygonContains(cell, corner));
	});
	return label ?? NO_LABEL;
}

addChartType('voronoi', {
	title: 'Voronoi treemap',
	icon: Hexagon,
	about:
		'A larger cell has more {rows}. Each color is a main group. Click a cell or a group to filter by it.',
	fields: { field: { accepts: ['tree'] } },
	options: {
		levels: { type: 'number', default: 2 },
		limit: { type: 'number', default: 12 } // cells in each group, before the rest become "Other"
	},
	height: 470,
	draw({ element, items, pick, tip, format, width, height, theme, state, isMoving }) {
		const isFirst = !state.now;
		state.now ??= new Map(); // the sites that are on the screen
		state.places ??= new Map(); // where each site was first, so that a filter moves it only a little
		const duration = isFirst ? 900 : 500;
		const root = d3.select(element);

		const buttons = root
			.selectAll('div')
			.data([0])
			.join('div')
			.attr('style', 'display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12.5px')
			.selectAll('button')
			.data(
				items.filter(({ level }) => level === 1),
				({ id }) => id
			)
			.join((enter) => {
				const button = enter.append('button');
				button.attr('style', 'display: flex; gap: 6px; align-items: center');
				button.append('i').attr('style', 'width: 10px; height: 10px; border-radius: 3px');
				button.append('span');
				return button;
			})
			.style('opacity', ({ isOn }) => (isOn ? 1 : 0.35))
			.on('click', (event, item) => pick(item));
		buttons.select('i').style('background', ({ color }) => color);
		buttons.select('span').text(({ name }) => name);

		const top = root.select('div').node().offsetHeight + GAP;
		const [middleX, middleY] = [width / 2, (height - top) / 2];
		const bend = (share) => Math.sign(share) * Math.abs(share) ** (2 / ROUNDNESS);
		const outline = d3
			.range(0, 2 * Math.PI, Math.PI / 40)
			.map((angle) => [
				middleX + bend(Math.cos(angle)) * (middleX - 1),
				middleY + bend(Math.sin(angle)) * (middleY - 1)
			]);

		// Find the final site and cell of every item, from the main groups down.
		const childrenOf = d3.group(items, ({ parent }) => parent);
		const names = new Map(items.map(({ id, name }) => [id, name]));
		const final = new Map();
		const layOut = (parent, polygon) => {
			const children = (childrenOf.get(parent) ?? []).filter(({ value }) => value > 0);
			if (!children.length || !polygon.length) return;
			const [x, y] = d3.polygonCentroid(polygon);
			const size = Math.sqrt(areaOf(polygon));
			const sites = children.map((item, i) => {
				const reach = 0.4 * Math.sqrt((i + 0.5) / children.length);
				const angle = i * GOLDEN_ANGLE;
				const spiral = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, weight: 0 };
				const place = state.places.get(item.id) ?? spiral;
				return {
					item,
					x: x + place.x * size,
					y: y + place.y * size,
					weight: place.weight * size ** 2
				};
			});
			const cells = relax(polygon, sites);
			sites.map((site, i) => {
				const { id } = site.item;
				if (!state.places.has(id))
					state.places.set(id, {
						x: (site.x - x) / size,
						y: (site.y - y) / size,
						weight: site.weight / size ** 2
					});
				final.set(id, { ...site, cell: cells[i] });
				layOut(id, cells[i]);
			});
		};
		layOut(null, outline);

		// Every site moves from its place on the screen to its final place. A new cell grows from a point, and a
		// removed cell shrinks to a point.
		const before = d3.group(state.now.values(), ({ item }) => item.parent);
		const after = d3.group(final.values(), ({ item }) => item.parent);
		const hidden = (site, others) =>
			others
				? { ...site, weight: d3.max(others, (other) => other.weight - distance(other, site)) }
				: site;
		const nodes = [...new Set([...final.keys(), ...state.now.keys()])].map((id) => {
			const [old, next] = [state.now.get(id), final.get(id)];
			const { item } = next ?? old;
			const siblings = childrenOf.get(item.parent) ?? [];
			const rank = siblings.findIndex((sibling) => sibling.id === id);
			return {
				id,
				item,
				isLeaving: !next,
				isGroup: (childrenOf.has(id) ? childrenOf : before).has(id),
				from: old ?? hidden(next, before.get(item.parent)),
				to: next ?? hidden(old, after.get(item.parent)),
				label: next
					? labelFor(next.cell, item.name, format(item.value), rank === 0 && names.get(item.parent))
					: NO_LABEL,
				// The largest value of a group has its color, and the others are lighter.
				fill: d3.interpolateLab(
					item.color,
					theme.panel
				)(item.level > 1 ? 0.08 + (0.5 * rank) / siblings.length : 0)
			};
		});
		const nodesOf = d3.group(nodes, ({ item }) => item.parent);

		const svg = root
			.selectAll('svg')
			.data([0])
			.join('svg')
			.attr('width', width)
			.attr('height', height - top)
			.style('position', 'absolute')
			.style('left', 0)
			.style('top', `${top}px`);
		const layerOf = (name) => svg.selectAll(`g.${name}`).data([0]).join('g').attr('class', name);
		const cells = layerOf('cells')
			.selectAll('g')
			.data(
				nodes.filter(({ isGroup }) => !isGroup),
				({ id }) => id
			)
			.join((enter) => {
				const cell = enter.append('g').style('opacity', 0);
				cell.append('path');
				cell.append('text').style('opacity', 0);
				return cell;
			})
			.style('cursor', 'pointer')
			.attr('role', 'button')
			.attr('tabindex', 0)
			.attr('aria-label', ({ item }) => `${item.name}: ${format(item.value)}`)
			.on('click', (event, { item }) => pick(item))
			.on('keydown', (event, { item }) => {
				if (event.key !== 'Enter' && event.key !== ' ') return;
				event.preventDefault();
				pick(item);
			})
			.on('mousemove', (event, { item }) => tip(event, item))
			.on('mouseenter', (event) => d3.select(event.currentTarget).attr('fill-opacity', 0.8))
			.on('mouseleave', (event) => {
				d3.select(event.currentTarget).attr('fill-opacity', null);
				tip(event, null);
			});
		const shapes = cells
			.select('path')
			.attr('fill', ({ fill }) => fill)
			.attr('stroke', theme.panel)
			.attr('stroke-width', 1.5);
		const labels = cells
			.select('text')
			.attr('text-anchor', 'middle')
			.attr('pointer-events', 'none')
			.attr('font-size', ({ label }) => label.size)
			.attr('fill', ({ fill }) => (d3.lab(fill).l > 55 ? '#111' : '#fff'));
		labels
			.selectAll('tspan')
			.data(({ label: { lines, size } }) => lines.map((line, i) => ({ ...line, i, lines, size })))
			.join('tspan')
			.attr('x', 0)
			.attr('y', ({ i, lines, size }) => (i - (lines.length - 1) / 2) * size * 1.2 + size * 0.35)
			.attr('font-weight', ({ isGroup }) => (isGroup ? 700 : null))
			.text(({ line }) => line);
		const borders = layerOf('borders')
			.attr('pointer-events', 'none')
			.selectAll('path')
			.data(
				nodes.filter(({ isGroup }) => isGroup),
				({ id }) => id
			)
			.join('path')
			.attr('fill', 'none')
			.attr('stroke', theme.panel)
			.attr('stroke-width', ({ item }) => (item.level === 1 ? 5 : 3));

		const paint = (share) => {
			const polygons = new Map();
			const place = (parent, polygon) => {
				const group = nodesOf.get(parent) ?? [];
				const sites = group.map(({ item, from, to }) => {
					const mix = (key) => from[key] + (to[key] - from[key]) * share;
					// The first time, the finished chart zooms in from the middle.
					const zoom = 0.1 + 0.9 * share;
					return isFirst
						? {
								item,
								x: middleX + (to.x - middleX) * zoom,
								y: middleY + (to.y - middleY) * zoom,
								weight: to.weight * zoom ** 2
							}
						: { item, x: mix('x'), y: mix('y'), weight: mix('weight') };
				});
				split(polygon, sites).map((cell, i) => {
					state.now.set(group[i].id, sites[i]);
					polygons.set(group[i].id, cell);
					place(group[i].id, cell);
				});
			};
			place(null, outline);
			shapes.attr('d', ({ id }) => rounded(polygons.get(id), 5));
			borders.attr('d', ({ id }) => rounded(polygons.get(id), 8));
			labels.attr('transform', ({ id }) =>
				polygons.get(id).length ? `translate(${d3.polygonCentroid(polygons.get(id))})` : null
			);
			if (share < 1) return;
			const isGone = ({ isLeaving }) => isLeaving;
			nodes.filter(isGone).map(({ id }) => state.now.delete(id));
			cells.filter(isGone).remove();
			borders.filter(isGone).remove();
		};
		const opacityOf = ({ isLeaving, item }) => (isLeaving ? 0 : item.isOn ? 1 : 0.2);
		if (isMoving) {
			svg
				.transition()
				.duration(duration)
				.ease(d3.easeCubicInOut)
				.tween('cells', () => paint);
			cells.transition('fade').duration(duration).style('opacity', opacityOf);
			labels
				.transition('fade')
				.delay(duration / 2)
				.duration(duration / 2)
				.style('opacity', 1);
		} else {
			svg.interrupt();
			cells.interrupt('fade').style('opacity', opacityOf);
			labels.interrupt('fade').style('opacity', 1);
			paint(1);
		}
	}
});
