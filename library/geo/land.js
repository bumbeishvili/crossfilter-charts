import * as d3 from 'd3';
import { LETTERS, ONE_LETTER } from './letters.js';
import { ARCS, SCALE, SHAPES, START } from './world-shapes.js';

/** Reads the numbers that `scripts/make-world.js` wrote as letters. */
function numbersOf(text) {
	const base = LETTERS.length - ONE_LETTER;
	const numbers = [];
	let number = 0;
	let factor = 1;
	for (const letter of text) {
		const digit = LETTERS.indexOf(letter);
		number += digit * factor;
		factor *= base;
		if (digit >= ONE_LETTER) continue; // more letters follow
		numbers.push(number % 2 ? -(number + 1) / 2 : number / 2);
		number = 0;
		factor = 1;
	}
	return numbers;
}

/** The points of a line, which is stored as the steps from point to point on a grid. */
function pointsOf(text) {
	const steps = numbersOf(text);
	const [xs, ys] = [0, 1].map((side) => {
		const places = d3.cumsum(steps.filter((step, i) => i % 2 === side));
		return Array.from(places, (place) => place * SCALE[side] + START[side]);
	});
	return d3.zip(xs, ys);
}

function prepare() {
	const lines = ARCS.split(' ').map(pointsOf);
	// Neighbors share the line between them, and "~i" is line i in the other direction.
	const lineOf = (i) => (i < 0 ? lines[~i].toReversed() : lines[i]);
	const ringOf = (arcs) => arcs.flatMap((arc, i) => lineOf(arc).slice(i ? 1 : 0));
	return SHAPES.map((arcs) => {
		const hasParts = Array.isArray(arcs[0][0]);
		return {
			type: hasParts ? 'MultiPolygon' : 'Polygon',
			coordinates: hasParts ? arcs.map((part) => part.map(ringOf)) : arcs.map(ringOf)
		};
	});
}

let land; // created when the first map needs it

/** The shapes of all countries as GeoJSON geometries, without their names. */
export const landShapes = () => (land ??= prepare());
