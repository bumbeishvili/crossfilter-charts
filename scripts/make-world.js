/**
 * Creates the two map files in library/geo/ from world-atlas, which is Natural Earth data:
 *
 *   world-names.js    the names and centers of the countries, and points for those too small to have a shape
 *   world-shapes.js   the shapes, in the same order. `places.js` reads this format
 *
 *   node scripts/make-world.js
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import { ONE_LETTER, LETTERS } from '../library/geo/letters.js';

// The shapes use a grid with this many steps in each direction. A border moves by up to half a step, or 0.045°.
// On a map that is 1,400 pixels wide, this is a sixth of a pixel.
const STEPS = 4000;
const WITHOUT = ['Antarctica'];
// Places that data often names and world-atlas counts as a part of another country.
const MORE_PLACES = {
	Réunion: [55.5, -21.1],
	Guadeloupe: [-61.5, 16.2],
	Martinique: [-61, 14.6],
	'French Guiana': [-53.1, 4],
	Mayotte: [45.2, -12.8],
	Gibraltar: [-5.35, 36.1],
	'Caribbean Netherlands': [-68.3, 12.2]
};
// Countries with distant territories. These would move the center of the country.
const OWN_CENTERS = {
	'United States of America': [-98, 39],
	France: [2.5, 46.6],
	Norway: [9, 61]
};
const HEAD =
	'// Made by scripts/make-world.js from world-atlas, which is Natural Earth data in the public domain.\n';

const read = (name) => JSON.parse(readFileSync(`node_modules/world-atlas/${name}.json`, 'utf8'));
const featuresOf = (world) => feature(world, world.objects.countries).features;
const round = (point) => point.map((value) => +value.toFixed(1));

const world = read('countries-110m');
const countries = world.objects.countries.geometries.filter(
	({ properties }) => !WITHOUT.includes(properties.name)
);

// A border between two countries is one line, called an arc. "~i" is line i in the other direction.
const lineOf = (arc) => (arc < 0 ? ~arc : arc);
const used = [...new Set(countries.flatMap(({ arcs }) => arcs.flat(Infinity).map(lineOf)))];
const placeOf = new Map(used.map((arc, place) => [arc, place]));
const renumbered = (arcs) =>
	Array.isArray(arcs) ? arcs.map(renumbered) : arcs < 0 ? ~placeOf.get(~arcs) : placeOf.get(arcs);

/** The points of an arc on the grid of world-atlas, which stores the steps from point to point. */
const pointsOf = (arc) => d3.zip(d3.cumsum(arc, ([x]) => x), d3.cumsum(arc, ([, y]) => y)); // prettier-ignore
const [width, height] = [0, 1].map((side) =>
	d3.max(world.arcs, (arc) => d3.max(pointsOf(arc), (point) => point[side]))
);

const sizes = [width, height].map((size) => size / STEPS);
const snapped = (arc) =>
	pointsOf(world.arcs[arc])
		.map((point) => point.map((value, side) => Math.round(value / sizes[side])))
		.filter((point, i, all) => !i || i === all.length - 1 || String(point) !== String(all[i - 1]));

/** Writes a number as one letter if it is small, and as several letters otherwise. */
function lettersOf(number) {
	const base = LETTERS.length - ONE_LETTER;
	if (number < ONE_LETTER) return LETTERS[number];
	const rest = number - ONE_LETTER;
	return LETTERS[ONE_LETTER + (rest % base)] + lettersOf(Math.floor(rest / base));
}
/** Every second number is negative: 0, -1, 1, -2, 2 … */
const withoutSign = (number) => (number < 0 ? -2 * number - 1 : 2 * number);
const textOf = (points) =>
	points
		.flatMap((point, i) => point.map((value, side) => value - (points[i - 1]?.[side] ?? 0)))
		.map((step) => lettersOf(withoutSign(step)))
		.join('');

const drawn = new Set(featuresOf(world).map(({ properties }) => properties.name));
const centers = countries.map((country) => {
	const { name } = country.properties;
	return OWN_CENTERS[name] ?? round(d3.geoCentroid(feature(world, country)));
});
const points = featuresOf(read('countries-50m'))
	.filter(({ properties }) => !drawn.has(properties.name))
	.map((country) => [country.properties.name, round(d3.geoCentroid(country))]);

writeFileSync(
	'library/geo/world-names.js',
	`${HEAD}export const SHAPE_NAMES = ${JSON.stringify(countries.map(({ properties }) => properties.name))};
export const CENTERS = ${JSON.stringify(centers)};
export const SMALL_PLACES = ${JSON.stringify({ ...Object.fromEntries(points), ...MORE_PLACES })};
`
);
writeFileSync(
	'library/geo/world-shapes.js',
	`${HEAD}export const SCALE = ${JSON.stringify(world.transform.scale.map((scale, side) => scale * sizes[side]))};
export const START = ${JSON.stringify(world.transform.translate)};
export const ARCS = ${JSON.stringify(used.map((arc) => textOf(snapped(arc))).join(' '))};
export const SHAPES = ${JSON.stringify(countries.map(({ arcs }) => renumbered(arcs)))};
`
);
console.log(countries.length, 'shapes', points.length, 'points', used.length, 'arcs');
