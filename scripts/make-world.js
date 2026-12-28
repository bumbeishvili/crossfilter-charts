/** Creates library/geo/world.js: the shapes of the countries, and points for those too small to have one. */
import { readFileSync, writeFileSync } from 'node:fs';
import * as d3 from 'd3';
import { feature } from 'topojson-client';

const read = (name) => JSON.parse(readFileSync(`node_modules/world-atlas/${name}.json`, 'utf8'));
const featuresOf = (world) => feature(world, world.objects.countries).features;
const round = (point) => point.map((value) => +value.toFixed(1));

const world = read('countries-110m');
delete world.objects.land;
const drawn = new Set(featuresOf(world).map(({ properties }) => properties.name));
const points = featuresOf(read('countries-50m'))
	.filter(({ properties }) => !drawn.has(properties.name))
	.map((country) => [country.properties.name, round(d3.geoCentroid(country))]);

writeFileSync(
	'library/geo/world.js',
	`// Made by scripts/make-world.js from world-atlas, which is Natural Earth data in the public domain.
export const WORLD = JSON.parse(${JSON.stringify(JSON.stringify(world))});
export const SMALL_PLACES = ${JSON.stringify(Object.fromEntries(points))};
`
);
console.log(drawn.size, 'shapes', points.length, 'points');
