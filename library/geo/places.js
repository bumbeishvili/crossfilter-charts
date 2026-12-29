import { landShapes } from './land.js';
import { countryNameOf } from './names.js';
import { CENTERS, SHAPE_NAMES, SMALL_PLACES } from './world-names.js';

let world; // created when the first map needs it

function prepare() {
	const countries = landShapes().map((geometry, i) => ({
		type: 'Feature',
		properties: { name: SHAPE_NAMES[i] },
		geometry
	}));
	const places = new Map([
		...countries.map((shape, i) => [shape.properties.name, { shape, point: CENTERS[i] }]),
		...Object.entries(SMALL_PLACES).map(([name, point]) => [name, { point }])
	]);
	return { countries, places };
}

/** The shapes of all countries. */
export const allCountries = () => (world ??= prepare()).countries;

/** Finds a country by its English name or two-letter code. Returns { shape, point }. */
export const placeOf = (name) => (world ??= prepare()).places.get(countryNameOf(name));
