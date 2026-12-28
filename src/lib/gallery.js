import globeCode from './own/globe.js?raw';
import radarCode from './own/radar.js?raw';
import waffleCode from './own/waffle.js?raw';

/**
 * What the front page shows: every chart type once, all on one set of data, the products of Open Food
 * Facts that have a Nutri-Score. `span` is the width of the section, of 12 columns.
 */
export const FOODS = '/data/foods.cfc';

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

export const gallery = [
	{ span: 8, chart: { type: 'area', field: 'added' } },
	{ span: 4, chart: { type: 'donut', field: 'processing' } },
	{ span: 12, chart: { type: 'treemap', field: 'kind', levels: 2 } },
	{ span: 4, chart: { type: 'number', field: 'kcal', show: 'median' } },
	{ span: 4, chart: { type: 'histogram', field: 'sugar' } },
	{ span: 4, chart: { type: 'radial', field: 'added.hour' } },
	{ span: 8, chart: { type: 'map', field: 'countries' } },
	{ span: 4, chart: { type: 'bars', field: 'brand' } },
	{ span: 6, chart: { type: 'scatter', x: 'fat', y: 'sugar' } },
	{ span: 6, chart: { type: 'heatmap', x: 'fat', y: 'kcal' } },
	{ span: 12, chart: { type: 'stream', field: 'kcal', color: 'kind' } },
	{ span: 6, chart: { type: 'box', x: 'protein', y: 'kind.1' } },
	{ span: 6, chart: { type: 'ridgeline', x: 'kcal', y: 'grade' } },
	{ span: 6, chart: { type: 'sankey', from: 'kind.1', to: 'grade' } },
	{ span: 6, chart: { type: 'mosaic', x: 'processing', y: 'grade' } },
	{ span: 6, chart: { type: 'sunburst', field: 'kind' } },
	{ span: 6, chart: { type: 'pack', field: 'labels' } },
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

/** Types that are not in the library: drawn by hand, with D3, and by another library. */
export const own = [
	{ code: waffleCode, chart: { type: 'waffle', field: 'grade' } },
	{ code: globeCode, chart: { type: 'globe', field: 'countries' } },
	{ code: radarCode, chart: { type: 'radar', field: 'added.weekday' } }
];

/** Registers them. Chart.js is loaded only here. */
export const addOwnTypes = () =>
	Promise.all([import('./own/waffle.js'), import('./own/globe.js'), import('./own/radar.js')]);

/** A config as it is written in code: { type: 'donut', field: 'grade' }. */
export function asCode(value) {
	if (Array.isArray(value)) return `[${value.map(asCode).join(', ')}]`;
	if (value && typeof value === 'object')
		return `{ ${Object.entries(value)
			.map(([name, own]) => `${name}: ${asCode(own)}`)
			.join(', ')} }`;
	if (typeof value !== 'string') return String(value);
	return value.includes("'") ? JSON.stringify(value) : `'${value}'`;
}
