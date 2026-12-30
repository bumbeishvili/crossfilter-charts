import chordCode from './own/chord.js?raw';
import globeCode from './own/globe.js?raw';
import radarCode from './own/radar.js?raw';
import voronoiCode from './own/voronoi.js?raw';
import waffleCode from './own/waffle.js?raw';

/** The dataset of the front page: the products from Open Food Facts that have a Nutri-Score. */
export const FOODS = '/data/foods.cfc';
export const FOOD_COUNT = 1_282_505;
/** A small part of them, which the page shows until all foods have loaded. */
export const FOODS_SAMPLE = '/data/foods-sample.cfc';

export const foodFields = {
	added: { step: 'month' },
	kind: {
		icons: {
			'Fats and sauces': 'drop',
			'Sugary snacks': 'cookie',
			'Composite foods': 'pizza',
			'Cereals and potatoes': 'wheat',
			'Milk and dairy': 'milk',
			'Fruits and vegetables': 'apple',
			'Fish, meat, eggs': 'fish',
			Beverages: 'drink',
			'Salty snacks': 'popcorn',
			'Alcoholic beverages': 'wine'
		}
	}
};

export const shared = { rows: 'foods', color: 'grade' };

/** The charts on the front page, each type once. `span` is the width of the section, in columns, out of 12. */
export const gallery = [
	{ span: 8, chart: { type: 'area', field: 'added' } },
	{ span: 4, chart: { type: 'donut', field: 'processing' } },
	{ span: 12, chart: { type: 'treemap', field: 'kind', levels: 2 } },
	{ span: 6, chart: { type: 'columns', field: 'allergens' } },
	{ span: 6, chart: { type: 'parliament', field: 'grade' } },
	{ span: 4, chart: { type: 'number', field: 'kcal', show: 'median' } },
	{ span: 4, chart: { type: 'histogram', field: 'sugar' } },
	{ span: 4, chart: { type: 'radial', field: 'added.hour' } },
	{ span: 8, chart: { type: 'map', field: 'countries' } },
	{ span: 4, chart: { type: 'bars', field: 'brand' } },
	{ span: 6, chart: { type: 'scatter', x: 'fat', y: 'sugar' } },
	{
		span: 6,
		chart: { type: 'heatmap', title: 'When foods were added', x: 'added.hour', y: 'added.weekday' }
	},
	{ span: 12, chart: { type: 'stream', field: 'kcal', color: 'kind' } },
	{ span: 6, chart: { type: 'box', x: 'protein', y: 'kind.1' } },
	{ span: 6, chart: { type: 'ridgeline', x: 'kcal', y: 'grade' } },
	{
		span: 12,
		chart: {
			type: 'parallel',
			title: 'Nutrients in each food',
			fields: ['kcal', 'fat', 'saturated', 'sugar', 'protein', 'salt']
		}
	},
	{ span: 6, chart: { type: 'sankey', from: 'kind.1', to: 'grade' } },
	{ span: 6, chart: { type: 'mosaic', x: 'processing', y: 'grade' } },
	{ span: 6, chart: { type: 'sunburst', field: 'kind' } },
	{ span: 6, chart: { type: 'pack', field: 'labels' } },
	{ span: 6, chart: { type: 'network', field: 'labels' } },
	{ span: 6, chart: { type: 'calendar', field: 'added' } },
	{ span: 12, chart: { type: 'lines', field: 'sugar', share: true } },
	{
		span: 12,
		chart: {
			type: 'table',
			columns: ['name', 'grade', 'brand', 'kcal', 'sugar', 'fat', 'salt', 'countries', 'added'],
			sort: '-added'
		}
	}
];

/**
 * The height of each card in pixels, on a phone and on a wider page. The page keeps this space free until the
 * chart is ready, so that the charts below don't move. After a change to a chart, measure its card again.
 */
export const HEIGHTS = {
	area: [294, 300],
	donut: [321, 321],
	treemap: [598, 604],
	columns: [391, 397],
	parliament: [284, 290],
	number: [182, 182],
	histogram: [322, 322],
	radial: [354, 354],
	map: [265, 538],
	bars: [442, 442],
	scatter: [442, 448],
	heatmap: [374, 380],
	stream: [404, 300],
	box: [481, 487],
	ridgeline: [294, 300],
	parallel: [715, 578],
	sankey: [475, 472],
	mosaic: [451, 457],
	sunburst: [511, 517],
	pack: [478, 484],
	network: [508, 514],
	calendar: [702, 412],
	lines: [294, 300],
	table: [551, 554],
	dotmap: [313, 526],
	waffle: [314, 320],
	globe: [474, 480],
	chord: [481, 487],
	voronoi: [581, 587],
	radar: [314, 320]
};

/** The dot map has a separate dataset, because the foods have no coordinates. */
export const EARTHQUAKES = '/data/earthquakes.cfc';
export const EARTHQUAKE_COUNT = 87_864;
export const dotMap = {
	rows: 'earthquakes',
	chart: { type: 'dotmap', latitude: 'latitude', longitude: 'longitude', color: 'depth_class' }
};

/** The number of built-in chart types. */
export const TYPE_COUNT = gallery.length + 1;

/** Custom chart types: one without a library, three with D3 and one with Chart.js. */
export const own = [
	{
		title: 'Waffle',
		use: '100 squares, and each one is 1% of the foods. It uses no chart library.',
		code: waffleCode,
		chart: { type: 'waffle', field: 'grade' }
	},
	{
		title: 'Globe',
		use: 'A globe drawn with D3. It turns to the country with the most foods.',
		code: globeCode,
		chart: { type: 'globe', field: 'countries' }
	},
	{
		title: 'Chord',
		use: 'Shows which values of a list appear together, as bands inside a circle. It uses D3.',
		code: chordCode,
		chart: { type: 'chord', field: 'allergens' }
	},
	{
		title: 'Voronoi treemap',
		use: 'Shows a hierarchy as cells inside larger cells. It uses D3.',
		code: voronoiCode,
		chart: { type: 'voronoi', field: 'kind' }
	},
	{
		title: 'Radar',
		use: 'A chart from Chart.js that uses the same filters as the other charts.',
		code: radarCode,
		chart: { type: 'radar', field: 'added.weekday' }
	}
];

/** Registers the custom types. Chart.js loads here, and not with the page. */
export const addOwnTypes = () =>
	Promise.all([
		import('./own/waffle.js'),
		import('./own/globe.js'),
		import('./own/chord.js'),
		import('./own/voronoi.js'),
		import('./own/radar.js')
	]);

/** Formats a config as code: { type: 'donut', field: 'grade' }. */
export function asCode(value) {
	if (Array.isArray(value)) return `[${value.map(asCode).join(', ')}]`;
	if (value && typeof value === 'object')
		return `{ ${Object.entries(value)
			.map(([name, own]) => `${name}: ${asCode(own)}`)
			.join(', ')} }`;
	if (typeof value !== 'string') return String(value);
	return value.includes("'") ? JSON.stringify(value) : `'${value}'`;
}
