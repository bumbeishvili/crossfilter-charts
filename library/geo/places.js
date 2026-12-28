import * as d3 from 'd3';
import { feature } from 'topojson-client';
import { SMALL_PLACES, WORLD } from './world.js';

// Other names for the same country, next to the one the map uses.
const OTHER_NAMES = {
	'United States of America': ['United States', 'USA', 'U.S.', 'America'],
	'United Kingdom': ['UK', 'Great Britain', 'England'],
	'United Arab Emirates': ['UAE'],
	Russia: ['Russian Federation'],
	Czechia: ['Czech Republic'],
	Turkey: ['Türkiye', 'Turkiye'],
	Macedonia: ['North Macedonia'],
	eSwatini: ['Eswatini', 'Swaziland'],
	Myanmar: ['Burma', 'Myanmar (Burma)'],
	Congo: ['Republic of the Congo', 'Congo, Rep.', 'Congo - Brazzaville'],
	'Dem. Rep. Congo': [
		'Democratic Republic of the Congo',
		'DR Congo',
		'Congo, Dem. Rep.',
		'Congo - Kinshasa'
	],
	'Dominican Rep.': ['Dominican Republic'],
	'Central African Rep.': ['Central African Republic'],
	'Eq. Guinea': ['Equatorial Guinea'],
	'Bosnia and Herz.': ['Bosnia and Herzegovina'],
	'S. Sudan': ['South Sudan'],
	'W. Sahara': ['Western Sahara'],
	'N. Cyprus': ['Northern Cyprus'],
	'Solomon Is.': ['Solomon Islands'],
	'Falkland Is.': ['Falkland Islands'],
	"Côte d'Ivoire": ['Ivory Coast'],
	'Timor-Leste': ['East Timor'],
	'South Korea': ['Korea', 'Korea, Rep.', 'Republic of Korea'],
	'North Korea': ['Korea, Dem. People’s Rep.'],
	Iran: ['Iran, Islamic Rep.'],
	Egypt: ['Egypt, Arab Rep.'],
	Venezuela: ['Venezuela, RB'],
	Vietnam: ['Viet Nam'],
	Laos: ['Lao PDR'],
	Syria: ['Syrian Arab Republic'],
	Slovakia: ['Slovak Republic'],
	Kyrgyzstan: ['Kyrgyz Republic'],
	Brunei: ['Brunei Darussalam'],
	Palestine: ['State of Palestine', 'Palestinian territories', 'West Bank and Gaza'],
	Bahamas: ['The Bahamas', 'Bahamas, The'],
	Gambia: ['The Gambia', 'Gambia, The'],
	'Fr. S. Antarctic Lands': ['French Southern and Antarctic Lands'],
	'Fr. Polynesia': ['French Polynesia'],
	'Faeroe Is.': ['Faroe Islands'],
	Åland: ['Åland Islands'],
	Macao: ['Macau', 'Macao SAR China'],
	'Hong Kong': ['Hong Kong SAR China', 'Hong Kong SAR, China'],
	'Cabo Verde': ['Cape Verde'],
	Vatican: ['Vatican City'],
	'N. Mariana Is.': ['Northern Mariana Islands'],
	'U.S. Virgin Is.': ['Virgin Islands of the United States', 'U.S. Virgin Islands'],
	'British Virgin Is.': ['British Virgin Islands'],
	'Turks and Caicos Is.': ['Turks and Caicos Islands'],
	'Cayman Is.': ['Cayman Islands'],
	'Cook Is.': ['Cook Islands'],
	'Marshall Is.': ['Marshall Islands'],
	'Antigua and Barb.': ['Antigua and Barbuda'],
	'St. Vin. and Gren.': ['Saint Vincent and the Grenadines'],
	'St. Kitts and Nevis': ['Saint Kitts and Nevis'],
	'St. Pierre and Miquelon': ['Saint Pierre and Miquelon'],
	'Wallis and Futuna Is.': ['Wallis and Futuna'],
	'St-Martin': ['Saint Martin'],
	'St-Barthélemy': ['Saint-Barthélemy', 'Saint Barthélemy'],
	'Br. Indian Ocean Ter.': ['British Indian Ocean Territory']
};

// Places without a shape of their own on this map, and countries whose far parts pull the middle away.
const POINTS = {
	'United States of America': [-98, 39],
	France: [2.5, 46.6],
	Norway: [9, 61],
	Réunion: [55.5, -21.1],
	Guadeloupe: [-61.5, 16.2],
	Martinique: [-61, 14.6],
	'French Guiana': [-53.1, 4],
	Mayotte: [45.2, -12.8],
	Gibraltar: [-5.35, 36.1],
	'Caribbean Netherlands': [-68.3, 12.2]
};

const plain = (name) =>
	name
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[’']/g, '')
		.replace(/[^a-z]+/g, ' ')
		.trim();

let world; // made when the first map asks for it

function prepare() {
	const countries = feature(WORLD, WORLD.objects.countries).features.filter(
		({ properties }) => properties.name !== 'Antarctica'
	);
	const places = new Map([
		...countries.map((shape) => [shape.properties.name, { shape, point: d3.geoCentroid(shape) }]),
		...Object.entries(SMALL_PLACES).map(([name, point]) => [name, { point }])
	]);
	Object.entries(POINTS).map(([name, point]) => places.set(name, { ...places.get(name), point }));
	const names = new Map([...places.keys()].map((name) => [plain(name), name]));
	Object.entries(OTHER_NAMES).map(([name, others]) =>
		others.map((other) => names.set(plain(other), name))
	);
	return { countries, places, names, regions: new Intl.DisplayNames('en', { type: 'region' }) };
}

/** The shapes of all countries. */
export const allCountries = () => (world ??= prepare()).countries;

/** Where a country is: { shape, point }. It goes by its English name or by its two-letter code. */
export function placeOf(name) {
	const { places, names, regions } = (world ??= prepare());
	const found = names.get(plain(name));
	if (found) return places.get(found);
	if (!/^[A-Z]{2}$/.test(name)) return undefined;
	return places.get(names.get(plain(regions.of(name))));
}
