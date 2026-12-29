import * as d3 from 'd3';
import { Boxes } from 'lucide';
import { readableOn } from '../themes.js';
import { Chart } from './chart.js';
import { fitText, wrapText } from './text.js';

const GAP = 3;
const RING = 0.16; // the thickness of the ring, as a share of the radius

/** One circle for each value. A larger circle has more rows. The ring around it is split by color. */
export class Pack extends Chart {
	constructor(ownAttrs) {
		super({ field: null, height: 340, limit: 40, marginTop: 2, marginBottom: 2, ...ownAttrs });
	}

	openViews() {
		return [this.openView([this.getState().field])];
	}

	read() {
		const { views, limit } = this.getState();
		return this.itemsOf(views[0], limit);
	}

	emptied(data) {
		return data;
	}

	draw() {
		const {
			chart,
			data,
			chartWidth,
			chartHeight,
			field: name,
			theme,
			color,
			hasEntered
		} = this.getState();
		const items = data.filter((d) => d.value > 0);
		// The D3 layout fills a circle, which leaves the sides of a wide chart empty. If that circle were
		// stretched, the bubbles would overlap. So a force simulation pulls them to the center.
		const circles = this.layOut(items, chartWidth, chartHeight);
		const field = this.fieldOf(name);
		const own = this.colorsOf(field);
		const fillOf = (d) =>
			field.colors || (!color && field.size <= theme.palette.length) ? own[d.id] : theme.accent;

		const placeAt = (scale) => (d) => `translate(${d.x},${d.y}) scale(${scale})`;
		const groups = this.marks(chart, 'g.bubble', circles, {
			opacityOf: (d) => this.opacityOf(name, d.id),
			leaveTo: (gone) => this.animate(gone).attr('transform', placeAt(0.3))
		});
		this.asButtons(groups, name);
		this.move(groups, (places) => places.attr('transform', placeAt(1)));
		const middles = groups
			._add('circle.middle', (d) => [d])
			.attr('fill', (d) => (color ? 'var(--cfc-raised)' : fillOf(d)))
			.attr('stroke', 'none');
		this.move(middles, (places) => places.attr('r', (d) => (hasEntered ? d.r : 0)));

		// The ring splits the rows by color. The center is plain, so that readers can read the name.
		const arc = d3.arc().cornerRadius(1);
		const rings = groups
			._add('path.part', (d) =>
				color ? d.parts.map((part) => ({ ...part, order: d.order, whole: d.value, r: d.r })) : []
			)
			.attr('fill', (d) => d.color);
		const turn = (value, { whole }) => (hasEntered && whole ? (value / whole) * 2 * Math.PI : 0);
		this.morph(
			rings,
			(d) => [turn(d.from, d), turn(d.to, d), d.r],
			([startAngle, endAngle, r]) =>
				arc({ startAngle, endAngle, innerRadius: r * (1 - RING), outerRadius: r })
		);

		const labels = groups
			._add('text.bubble-name', (d) => [d])
			.attr('text-anchor', 'middle')
			.attr('pointer-events', 'none')
			.attr('fill', (d) => (color ? 'var(--cfc-ink)' : readableOn(fillOf(d))))
			.attr('font-size', (d) => sizeOf(d.r));
		labels
			._add('tspan.bubble-line', (d) => this.linesFor(d))
			.attr('x', 0)
			.attr('y', (d) => `${d.y}em`)
			.attr('font-weight', (d) => (d.isNumber ? 700 : 500))
			.text((d) => d.text);
		this.showLast(labels);
	}

	/** The positioned circles. The layout starts from the last positions, so a filter moves them only a little. */
	layOut(items, width, height) {
		const size = `${width} ${height}`;
		const key = [size, ...items.map(({ id, value }) => `${id}:${value}`)].join();
		const { layout } = this.getState();
		if (layout?.key !== key) {
			const before = layout?.size === size ? layout.places : new Map();
			const places = new Map(spread(items, width, height, before).map((d) => [d.id, d]));
			// Keep the positions of removed circles, because a filter can bring them back.
			this.setState({ layout: { key, size, places: new Map([...before, ...places]) } });
		}
		const { places } = this.getState().layout;
		return items.map((d) => {
			const { x, y, r, order } = places.get(d.id);
			return { ...d, x, y, r, order };
		});
	}

	/** The name in up to two lines and the number, or less if the circle is small. */
	linesFor({ name, value, r }) {
		const size = sizeOf(r);
		if (r < 17) return [];
		const width = r * (this.getState().color ? 1.45 : 1.72);
		const style = this.textStyle(size, 500);
		const wrapped = wrapText(name, width, style);
		const lines =
			wrapped.length && wrapped.length <= (r > 30 ? 2 : 1)
				? wrapped
				: [fitText(name, width, style)].filter((text) => text.length > 3);
		if (!lines.length) return [];
		const all = [
			...lines.map((text) => ({ text })),
			...(r > 27 ? [{ text: this.formatValue(value), isNumber: true }] : [])
		];
		return all.map((line, i) => ({ ...line, id: i, y: 0.35 + (i - (all.length - 1) / 2) * 1.15 }));
	}
}

const sizeOf = (r) => Math.max(10, Math.min(15, r / 3.6));

/** Packs circles into a box, with the large ones in the middle, and makes them as large as possible. */
function spread(items, width, height, before) {
	const total = d3.sum(items, (d) => d.value) || 1;
	const scale = Math.sqrt((width * height * 0.62) / (Math.PI * total));
	const nodes = items.map((d, i) => ({
		...d,
		r: Math.min(Math.min(width, height) * 0.36, Math.sqrt(d.value) * scale),
		order: i / items.length,
		x:
			before.get(d.id)?.x ??
			width / 2 + Math.cos(i * 2.4) * width * 0.3 * Math.sqrt(i / items.length),
		y:
			before.get(d.id)?.y ??
			height / 2 + Math.sin(i * 2.4) * height * 0.3 * Math.sqrt(i / items.length)
	}));
	const keepInside = () =>
		nodes.map((d) => {
			d.x = Math.max(d.r, Math.min(width - d.r, d.x));
			d.y = Math.max(d.r, Math.min(height - d.r, d.y));
		});
	const pull = Math.min(1, width / height);
	d3.forceSimulation(nodes)
		.force('x', d3.forceX(width / 2).strength(0.05 * (height / width)))
		.force('y', d3.forceY(height / 2).strength(0.05 * pull))
		.force('apart', d3.forceCollide((d) => d.r + GAP / 2).iterations(4))
		.force('inside', keepInside)
		.stop()
		.tick(160);
	keepInside();
	// If circles still overlap, all of them shrink by the same factor. Readers can still compare their sizes.
	const most =
		d3.max(nodes, (a) =>
			d3.max(
				nodes,
				(b) => (a === b ? 0 : a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y)) / (a.r + b.r)
			)
		) ?? 0;
	const share = 1 - Math.max(0, most);
	return nodes.map((d) => ({ ...d, r: Math.max(1.5, d.r * share) }));
}

export const types = {
	pack: {
		Chart: Pack,
		icon: Boxes,
		width: 6,
		shared: ['color', 'sum'],
		fields: { field: { accepts: ['category', 'list'] } },
		options: { limit: { type: 'number', default: 40 } },
		heading: '{field}',
		about: 'A larger bubble means {more}. Click one or more bubbles to filter by them.'
	}
};
