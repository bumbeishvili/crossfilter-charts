import { SHAPE_NAMES, SMALL_PLACES } from './world-names.js';

// Alternative names for countries whose name on the map is different.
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

const plain = (name) =>
	name
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[’']/g, '')
		.replace(/[^a-z]+/g, ' ')
		.trim();

const names = new Map([
	...[...SHAPE_NAMES, ...Object.keys(SMALL_PLACES)].map((name) => [plain(name), name]),
	...Object.entries(OTHER_NAMES).flatMap(([name, others]) =>
		others.map((other) => [plain(other), name])
	)
]);
const regions = new Intl.DisplayNames('en', { type: 'region' });

/** Finds the name that the map uses for a country, from an English name or a two-letter code. */
export const countryNameOf = (text) =>
	names.get(plain(text)) ??
	(/^[A-Z]{2}$/.test(text) ? names.get(plain(regions.of(text))) : undefined);
