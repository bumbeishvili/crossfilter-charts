/**
 * The scenes of the animated previews in the README. Each one is a board with two to four charts, and the steps that a
 * reader takes on it. Together they use every chart type of the library.
 *
 * A step names a chart, says what happens, and has one of these actions:
 *   drag    [from, to], two places as shares of the width and height. In parallel coordinates: [axis, share of height]
 *   click   the start of a mark's label, or a place
 *   press   the CSS selector of an element in the card, such as a zoom button. `times` repeats it
 *   type    a text for the search box
 */

const FOODS = {
	rows: 'foods',
	data: '/data/foods.cfc',
	color: 'grade',
	fields: { added: { step: 'month' } }
};
const EARTHQUAKES = { rows: 'earthquakes', data: '/data/earthquakes.cfc', color: 'depth_class' };
const ZOOM_IN = '.zoom-step[title="Zoom in"]';

export const SCENES = {
	overview: {
		...FOODS,
		charts: [
			{ type: 'area', field: 'added', width: 7, height: 170 },
			{ type: 'donut', field: 'processing', width: 5, height: 170 },
			{ type: 'treemap', field: 'kind', levels: 2, width: 7, height: 230 },
			{ type: 'map', field: 'countries', width: 5, height: 230 }
		],
		steps: [
			{
				chart: 'area',
				say: 'Drag to select dates',
				drag: [
					[0.5, 0.5],
					[0.95, 0.5]
				]
			},
			{ chart: 'map', say: 'Click a country', click: 'United States' },
			{ chart: 'treemap', say: 'Click a kind of food', click: 'Sugary snacks' },
			{ chart: 'donut', say: 'Click a slice', click: 'Processed' }
		]
	},
	dates: {
		...FOODS,
		charts: [
			{ type: 'area', field: 'added', width: 12, height: 130 },
			{ type: 'calendar', field: 'added', width: 7, height: 200, years: 2 },
			{ type: 'radial', field: 'added.hour', width: 5, height: 200 }
		],
		steps: [
			{ chart: 'area', say: 'Turn on the log scale to see low points', press: '.cfc-toggle' },
			{
				chart: 'area',
				say: 'Drag to select dates',
				drag: [
					[0.78, 0.5],
					[0.92, 0.5]
				]
			},
			{
				chart: 'area',
				say: 'Drag the selection to move it',
				drag: [
					[0.84, 0.5],
					[0.91, 0.5]
				]
			},
			{ chart: 'radial', say: 'Click an hour of the day', click: '15:00' },
			{ chart: 'calendar', say: 'Click a month, a year or a day', click: 'March 2023' }
		]
	},
	shares: {
		...FOODS,
		charts: [
			{ type: 'donut', field: 'processing', width: 7, height: 170 },
			{ type: 'number', field: 'kcal', show: 'median', width: 5, height: 170 },
			{ type: 'parliament', field: 'grade', width: 6, height: 190 },
			{ type: 'columns', field: 'allergens', width: 6, height: 190 }
		],
		steps: [
			{ chart: 'donut', say: 'Click a slice to see its share', click: 'Unprocessed' },
			{ chart: 'donut', say: 'Click a second one to add it', click: 'Ultra-processed' },
			{ chart: 'columns', say: 'Click a column to filter by it', click: 'milk' },
			{ chart: 'parliament', say: 'Click a group of seats', click: 'E:' },
			{ chart: 'number', say: 'Shows a median, sum or average. Click a color', click: 'D' }
		]
	},
	numbers: {
		...FOODS,
		charts: [
			{ type: 'histogram', field: 'sugar', width: 6, height: 170 },
			{ type: 'scatter', x: 'fat', y: 'protein', width: 6, height: 170 },
			{ type: 'ridgeline', x: 'kcal', y: 'grade', width: 5, height: 210 },
			{ type: 'box', x: 'salt', y: 'kind.1', limit: 6, width: 7, height: 210 }
		],
		steps: [
			{
				chart: 'histogram',
				say: 'Drag to select a range',
				drag: [
					[0.12, 0.4],
					[0.62, 0.4]
				]
			},
			{
				chart: 'scatter',
				say: 'Drag to select an area',
				drag: [
					[0.25, 0.95],
					[0.75, 0.6]
				]
			},
			{ chart: 'ridgeline', say: 'Compare distributions. Click a name', click: 'E' },
			{ chart: 'box', say: 'Compare medians and ranges. Click a name', click: 'Sugary snacks' }
		]
	},
	hierarchies: {
		...FOODS,
		charts: [
			{ type: 'treemap', field: 'kind', levels: 2, width: 12, height: 220 },
			{ type: 'sunburst', field: 'kind', width: 5, height: 260 },
			{ type: 'pack', field: 'labels', width: 7, height: 260 }
		],
		steps: [
			{ chart: 'pack', say: 'Click a bubble', click: 'Organic' },
			{
				chart: 'treemap',
				say: 'Click a box, or the title of a group',
				click: 'Fruits and vegetables'
			},
			{ chart: 'sunburst', say: 'Click a ring segment at any level', click: 'Beverages' }
		]
	},
	map: {
		...FOODS,
		charts: [
			{ type: 'map', field: 'countries', width: 8, height: 340 },
			{ type: 'bars', field: 'brand', width: 4, height: 296 }
		],
		steps: [
			{ chart: 'map', say: 'Click a country to see its brands', click: 'United States' },
			{ chart: 'map', say: 'Click it again to clear the filter', click: 'United States' },
			{ chart: 'bars', say: 'Search in 112,060 brands', type: 'lidl' },
			{ chart: 'bars', say: 'Click a brand to see its countries', click: 'Lidl' },
			{ chart: 'map', say: 'Zoom with the buttons, or with two fingers', press: ZOOM_IN, times: 2 }
		]
	},
	earthquakes: {
		...EARTHQUAKES,
		charts: [
			{ type: 'dotmap', latitude: 'latitude', longitude: 'longitude', width: 12, height: 360 },
			{
				type: 'parallel',
				title: 'Each line is an earthquake',
				fields: ['time', 'magnitude', 'depth', 'latitude', 'longitude'],
				width: 12,
				height: 200
			}
		],
		steps: [
			{
				chart: 'dotmap',
				say: 'Drag to select a region',
				drag: [
					[0.27, 0.45],
					[0.4, 0.95]
				]
			},
			{
				chart: 'parallel',
				say: 'Drag along an axis to select a range',
				drag: [
					[2, 0.55],
					[2, 0.98]
				]
			},
			{ chart: 'dotmap', say: 'Zoom in to the selection', press: ZOOM_IN, times: 2 },
			{
				chart: 'parallel',
				say: 'Select on a second axis to narrow it down',
				drag: [
					[1, 0.25],
					[1, 0.95]
				]
			}
		]
	},
	relations: {
		...FOODS,
		charts: [
			{ type: 'sankey', from: 'kind.1', to: 'grade', width: 6, height: 230 },
			{ type: 'network', field: 'labels', width: 6, height: 230 },
			{ type: 'mosaic', x: 'processing', y: 'grade', width: 6, height: 200 },
			{
				type: 'heatmap',
				title: 'When foods were added',
				x: 'added.hour',
				y: 'added.weekday',
				width: 6,
				height: 200
			}
		],
		steps: [
			{
				chart: 'sankey',
				say: 'Click a band to select both of its ends',
				click: 'Sugary snacks, E'
			},
			{ chart: 'sankey', say: 'Click it again to clear the filter', click: 'Sugary snacks, E' },
			{ chart: 'network', say: 'Click a label to select it', click: 'Organic:' },
			{ chart: 'mosaic', say: 'Click a tile to select both values', click: 'Unprocessed, A' },
			{
				chart: 'heatmap',
				say: 'Drag to select several cells',
				drag: [
					[0.32, 0.05],
					[0.72, 0.68]
				]
			}
		]
	},
	details: {
		...FOODS,
		charts: [
			{ type: 'stream', field: 'kcal', color: 'kind', width: 12, height: 130 },
			{ type: 'lines', field: 'sugar', share: true, width: 5, height: 230 },
			{ type: 'table', columns: ['name', 'grade', 'kcal', 'sugar'], width: 7, height: 230 }
		],
		steps: [
			{
				chart: 'stream',
				say: 'Drag to select a range',
				drag: [
					[0.55, 0.5],
					[0.7, 0.5]
				]
			},
			{
				chart: 'lines',
				say: 'Compare the values of a category. Drag to select',
				drag: [
					[0.25, 0.5],
					[0.7, 0.5]
				]
			},
			{ chart: 'table', say: 'Click a heading to sort', press: '.cfc-sort >> nth=3' },
			{ chart: 'table', say: 'Click a value to filter by it', press: '.cfc-pick >> nth=0' }
		]
	},
	custom: {
		...FOODS,
		needs: () =>
			Promise.all([
				import('../../src/lib/own/globe.js'),
				import('../../src/lib/own/chord.js'),
				import('../../src/lib/own/voronoi.js'),
				import('../../src/lib/own/radar.js')
			]),
		charts: [
			{ type: 'chord', field: 'allergens', width: 6, height: 300 },
			{ type: 'voronoi', title: 'Kind of food', field: 'kind', width: 6, height: 300 },
			{ type: 'globe', field: 'countries', width: 6, height: 250 },
			{ type: 'radar', title: 'Weekday', field: 'added.weekday', width: 6, height: 250 }
		],
		steps: [
			{ chart: 'voronoi', say: 'A custom chart. Click a cell', click: 'Dressings' },
			{ chart: 'globe', say: 'Turns to the top country. Click it', click: [0.5, 0.38] },
			{ chart: 'chord', say: 'Shows what occurs together. Click a value', click: 'soybeans' },
			{ chart: 'radar', say: 'Made with Chart.js. Click a point', click: [0.61, 0.88] }
		]
	}
};
