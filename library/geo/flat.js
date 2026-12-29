import * as d3 from 'd3';

const RADIANS = Math.PI / 180;
const EDGE = 180; // the date line, where the flat map begins and ends
const round = (value) => Math.round(value * 100) / 100;

/** The Natural Earth projection by Tom Patterson. The result has no unit yet, and y points down. */
function project([longitude, latitude]) {
	const x = longitude * RADIANS;
	const y = latitude * RADIANS;
	const y2 = y * y;
	const y4 = y2 * y2;
	return [
		x * (0.8707 - 0.131979 * y2 + y4 * (-0.013791 + y4 * (0.003971 * y2 - 0.001529 * y4))),
		-y * (1.007226 + y2 * (0.015085 + y4 * (-0.044475 + 0.028874 * y2 - 0.005916 * y4)))
	];
}

/** The part of a ring that is not beyond the date line on one side: 1 is the east, -1 the west. */
const within = (ring, side) =>
	ring.flatMap(([x, y], i) => {
		const [lastX, lastY] = ring.at(i - 1);
		const isIn = side * x <= EDGE;
		const wasIn = side * lastX <= EDGE;
		const crossing = [side * EDGE, lastY + ((y - lastY) * (side * EDGE - lastX)) / (x - lastX)];
		return [...(isIn === wasIn ? [] : [crossing]), ...(isIn ? [[x, y]] : [])];
	});

/** Cuts a ring that crosses the date line, such as the one of Russia, into its parts on both sides. */
function cut(ring) {
	const turns = d3.cumsum(ring, ([x], i) => {
		const step = i ? x - ring[i - 1][0] : 0;
		return Math.abs(step) > EDGE ? -Math.sign(step) : 0;
	});
	if (turns.every((turn) => !turn)) return [ring];
	const whole = ring.map(([x, y], i) => [x + turns[i] * 360, y]);
	return [-360, 0, 360]
		.map((shift) => whole.map(([x, y]) => [x + shift, y]))
		.map((moved) => within(within(moved, 1), -1))
		.filter((part) => part.length);
}

/** Calls a function once for each geometry and keeps the result, because every redraw needs it. */
function onceFor(make) {
	const known = new WeakMap();
	return (geometry) => {
		if (!known.has(geometry)) known.set(geometry, make(geometry));
		return known.get(geometry);
	};
}

/** The outlines of a GeoJSON geometry, as lists of [longitude, latitude]. */
const ringsOf = onceFor(({ type, coordinates }) =>
	(type === 'Polygon' ? coordinates : coordinates.flat()).flatMap(cut)
);

/** The outlines of a GeoJSON geometry on the flat map. */
const outlinesOf = onceFor((geometry) => ringsOf(geometry).map((ring) => ring.map(project)));

const pathOfRings = (rings, toPixels) =>
	rings.map((ring) => `M${ring.map((point) => toPixels(point).map(round)).join('L')}Z`).join('');

/** Draws a GeoJSON geometry on a map where `toPixels` places a [longitude, latitude]. */
export const pathOn = (geometry, toPixels) => pathOfRings(ringsOf(geometry), toPixels);

/**
 * The largest flat map of some shapes that fits a size in pixels. `at` places a [longitude, latitude],
 * `pathOf` draws a shape, and `boxOf` returns its top left and bottom right corners.
 */
export function flatMap(shapes, size) {
	const cornersOf = (points) => {
		const sides = [0, 1].map((side) => d3.extent(points, (point) => point[side]));
		return [0, 1].map((end) => sides.map((side) => side[end]));
	};
	const [start, end] = cornersOf(shapes.flatMap((shape) => outlinesOf(shape.geometry).flat()));
	const scale = d3.min(size, (pixels, side) => pixels / (end[side] - start[side]));
	const shift = size.map((pixels, side) => (pixels - scale * (start[side] + end[side])) / 2);
	const toPixels = (point) => point.map((value, side) => value * scale + shift[side]);
	return {
		at: (place) => toPixels(project(place)),
		pathOf: (shape) => pathOfRings(outlinesOf(shape.geometry), toPixels),
		boxOf: (shape) => cornersOf(outlinesOf(shape.geometry).flat()).map(toPixels),
		toPixels,
		fromPixels: (pixels) => pixels.map((value, side) => (value - shift[side]) / scale)
	};
}
