import * as d3 from 'd3';
import { readableOn } from '../themes.js';

/** Places the names of the colors on the marks or next to them, so that readers don't have to look for a legend. */

const LINE = 14; // pixels from a circle to the names around it
const LINE_GAP = 3; // between the end of a line and its name
const HALF_TEXT = 7; // half the height of a line of text
const PART_NAME_SIZE = 12;

/** The space that a name needs in a part: [width around the text, height], in pixels. */
const PART_ROOM = [4, 11];

/** The path of a line between a mark and its name: [x, y, x, y]. `d3.line` would add more code to a page. */
export const lineShape = ([x0, y0, x1, y1]) => `M${x0},${y0}L${x1},${y1}`;

/** Moves labels until none overlap: first down from `top`, then up again from `bottom`. `y` is their middle. */
export function spread(labels, { top = -Infinity, bottom }) {
	const between = (a, b) => (a.height + b.height) / 2;
	const down = d3
		.sort(labels, (d) => d.y)
		.reduce((all, d) => {
			const last = all.at(-1);
			const least = last ? last.y + between(last, d) : top + d.height / 2;
			return [...all, { ...d, y: Math.max(d.y, least) }];
		}, []);
	return down.reduceRight((all, d) => {
		const most = all.length ? all[0].y - between(all[0], d) : bottom - d.height / 2;
		return [{ ...d, y: Math.min(d.y, most) }, ...all];
	}, []);
}

/** The width that a chart needs on each side of a circle for names that are `width` wide. */
export const roomAround = (width) => LINE + width;

/**
 * Places labels around a circle, each one next to its slice. A label has a `width`, a `height` and the `angle` of the
 * middle of its slice, clockwise from the top. The center of the circle is the origin. Returns the labels with `x`
 * and `y`, the `anchor` of their text, and the `line` from the slice to the text, for `lineShape`.
 */
export function placeAround(labels, { radius, top, bottom }) {
	const reach = radius + LINE;
	const placed = [1, -1].flatMap((side) =>
		spread(
			labels
				.filter(({ angle }) => (Math.sin(angle) < 0 ? -1 : 1) === side)
				.map((d) => ({ ...d, side, y: -Math.cos(d.angle) * (reach + d.height / 2) })),
			{ top, bottom }
		).map((d) => {
			// The closer a label is to the top or the bottom of the circle, the closer it can be to the middle.
			const nearest = Math.max(0, Math.abs(d.y) - d.height / 2);
			return { ...d, beside: Math.sqrt(Math.max(0, reach ** 2 - nearest ** 2)) };
		})
	);
	return placed.map(({ side, beside, ...d }) => {
		const isCrowded = placed.some(
			(other) =>
				other.side !== side &&
				Math.abs(other.y - d.y) < (other.height + d.height) / 2 &&
				other.beside < d.width / 2 + LINE
		);
		const isCentered = !beside && !isCrowded;
		const x = isCentered ? Math.sin(d.angle) * reach : side * Math.max(beside, LINE_GAP);
		const left = isCentered ? x - d.width / 2 : side > 0 ? x : x - d.width;
		const inset = isCentered ? 0 : HALF_TEXT;
		const start = [Math.sin(d.angle) * (radius + 1), -Math.cos(d.angle) * (radius + 1)];
		const within = (value, low, high) => Math.max(low, Math.min(high, value));
		const end = [
			within(start[0], left - LINE_GAP, left + d.width + LINE_GAP),
			within(start[1], d.y - d.height / 2 + inset, d.y + d.height / 2 - inset)
		];
		const anchor = isCentered ? 'middle' : side > 0 ? 'start' : 'end';
		return { ...d, x, left, anchor, line: [...start, ...end] };
	});
}

/**
 * Writes the name of each color once. The mark with room for the most names gets them, such as the highest column. The
 * others get the names that don't fit there. `spots` are the parts with room for their name: { id, name, color, mark, x, y,
 * room }, where `x` and `y` are the middle, and `room` is the height.
 */
export function nameParts(chart, layer, spots) {
	const marks = d3.sort(
		d3.groups(spots, ({ mark }) => mark),
		([, own]) => -own.length,
		([, own]) => -d3.sum(own, ({ room }) => room)
	);
	const named = d3.rollups(
		marks.flatMap(([, own]) => own),
		([first]) => first,
		({ id }) => id
	);
	const texts = chart
		.marks(
			layer,
			'text.part-name',
			named.map(([, spot]) => spot)
		)
		.attr('dy', '0.35em')
		.attr('text-anchor', 'middle')
		.attr('font-size', PART_NAME_SIZE)
		.attr('font-weight', 600)
		.attr('pointer-events', 'none')
		.attr('fill', ({ color }) => readableOn(color))
		.text(({ name }) => name);
	chart.move(texts, (places) => places.attr('x', ({ x }) => x).attr('y', ({ y }) => y));
	return chart.showLast(texts);
}

/** Whether a name that is `width` wide fits into a part. */
export const hasRoom = (width, partWidth, partHeight = Infinity) =>
	width + PART_ROOM[0] <= partWidth && PART_ROOM[1] <= partHeight;

/** The width of a name, as `nameParts` writes it. */
export const partNameWidth = (chart, name) => chart.widthOf(name, PART_NAME_SIZE, 600);

/** The width of the widest name of a color. */
export const widestName = (chart) =>
	d3.max(chart.colorNames(), (name) => partNameWidth(chart, name)) ?? 0;
