import { Area, Lines, Stream } from './charts/area.js';
import { Bars } from './charts/bars.js';
import { Box } from './charts/box.js';
import { Donut } from './charts/donut.js';
import { Heatmap } from './charts/heatmap.js';
import { Histogram } from './charts/histogram.js';
import { WorldMap } from './charts/map.js';
import { Mosaic } from './charts/mosaic.js';
import { Figure } from './charts/number.js';
import { Pack } from './charts/pack.js';
import { Radial } from './charts/radial.js';
import { Ridgeline } from './charts/ridgeline.js';
import { Sankey } from './charts/sankey.js';
import { Scatter } from './charts/scatter.js';
import { Sunburst } from './charts/sunburst.js';
import { Treemap } from './charts/treemap.js';
import { Table } from './board/table.js';

/**
 * Every chart type, in data. The board, the checks of a config, the docs, the JSON schema, the TypeScript
 * types and the file for AI tools are all made from this list, so a new type needs one entry here.
 *
 *   fields    what the chart shows: { accepts, isOptional, about }
 *   options   settings of its own: { type, default, about, values? }
 *   width     of 12 columns
 *   about     what the reader is told. {rows}, {field}, {x} … become the names of the config
 */

const RANGE = ['number', 'date', 'ordered'];
/** What a chart can accept, in words. "ordered" also fits hours, weekdays, months and any category with an order. */
export const KIND_WORDS = {
	number: 'number',
	date: 'date',
	ordered: 'category with an order',
	category: 'category',
	list: 'list',
	tree: 'tree',
	text: 'text'
};

const limit = (value, about) => ({ type: 'number', default: value, about });
const share = { type: 'boolean', default: false, about: 'Shows shares: every step is 100%.' };
/** "Kind over time" for a date, and "Kind by sugar" for anything else. */
const alongHeading = (config, field) => (field.isDate ? '{color} over time' : '{color} by {field}');
const measures = ['color', 'sum', 'average'];
const amounts = ['color', 'sum'];

/** Settings that charts share. A type lists in `shared` which of them it takes. */
export const SHARED_OPTIONS = {
	color: {
		type: 'field',
		accepts: ['category', 'tree'],
		about:
			'The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart.'
	},
	sum: {
		type: 'field',
		accepts: ['number'],
		about: 'Adds up this number field instead of counting rows.'
	},
	average: {
		type: 'field',
		accepts: ['number'],
		about: 'Shows the average of this number field instead of counting rows.'
	}
};

/** Settings that every chart takes. */
export const CARD_OPTIONS = {
	title: { type: 'string', about: 'The heading. By default the label of the field.' },
	about: {
		type: 'string',
		about: 'The text behind the info button. By default it is written for you.'
	},
	icon: { type: 'icon', about: 'The icon beside the heading.' },
	width: {
		type: 'number',
		about: 'How many of the 12 columns the card takes. By default cards fill each row.'
	},
	height: { type: 'number', about: 'The least height of the chart in pixels.' }
};

export const CHART_TYPES = {
	number: {
		Chart: Figure,
		title: 'Number',
		icon: 'hash',
		width: 3,
		shared: ['color'],
		use: 'One headline figure that follows the filters: a count, a sum, an average or a median.',
		fields: {
			field: {
				accepts: ['number'],
				isOptional: true,
				about: 'The number to measure. Not needed for a count.'
			}
		},
		options: {
			show: {
				type: 'string',
				default: 'count',
				values: ['count', 'sum', 'average', 'median', 'min', 'max'],
				about: 'What is measured.'
			}
		},
		heading: ({ field, show }) => (show === 'count' || !field ? 'All {rows}' : '{field}'),
		about:
			'This figure is for the {rows} that pass every filter. Press a part of the bar to filter by it.',
		example: { type: 'number', field: 'kcal', show: 'median' }
	},
	donut: {
		Chart: Donut,
		title: 'Donut',
		icon: 'donut',
		width: 4,
		shared: ['sum'],
		use: 'Shares of a whole for a category with up to about eight values.',
		fields: { field: { accepts: ['category'], about: 'One slice for each of its values.' } },
		options: {
			limit: limit(8, 'More values than this become "Other".'),
			hasLegend: { type: 'boolean', default: true, about: 'Shows the list of values.' }
		},
		heading: '{field}',
		about:
			'The share of each value among the {rows}. Press a slice or a name to filter by it. Press it again to take the filter off.',
		example: { type: 'donut', field: 'grade' }
	},
	bars: {
		Chart: Bars,
		title: 'Bars',
		icon: 'bars',
		width: 4,
		shared: measures,
		use: 'A ranking of the values of a category or a list, also with thousands of values. A long list gets a search box.',
		fields: { field: { accepts: ['category', 'list'], about: 'One row for each of its values.' } },
		options: {
			limit: { type: 'number', default: null, about: 'The most rows. By default as many as fit.' },
			search: {
				type: 'boolean',
				default: null,
				about: 'Shows the search box. By default from 30 values.'
			}
		},
		heading: '{field}',
		about:
			'The values with the most {rows}. Press a row to filter by it. You can press more than one.',
		example: { type: 'bars', field: 'brand' }
	},
	histogram: {
		Chart: Histogram,
		title: 'Histogram',
		icon: 'columns',
		width: 4,
		shared: measures,
		use: 'How a number is spread, or how much there is in each step of a date or an ordered category.',
		fields: { field: { accepts: RANGE, about: 'What goes along the chart.' } },
		options: {},
		heading: '{field}',
		about:
			'How many {rows} there are at each step. Drag to pick a range, or press one bar. Press the range to take it off.',
		example: { type: 'histogram', field: 'sugar' }
	},
	area: {
		Chart: Area,
		title: 'Area',
		icon: 'area',
		width: 8,
		shared: measures,
		use: 'How much there is over time or along a number, with the parts of each colour.',
		fields: { field: { accepts: RANGE, about: 'What goes along the chart, usually a date.' } },
		options: { share },
		heading: '{field}',
		about:
			'How many {rows} there are at each step of {field}. Drag to pick a stretch, and drag the stretch to move it. Press it to take it off.',
		example: { type: 'area', field: 'added' }
	},
	stream: {
		Chart: Stream,
		title: 'Stream',
		icon: 'waves',
		width: 8,
		shared: amounts,
		needsColor: true,
		use: 'How the mix of a category changes over time or along a number, when the shape matters more than exact values.',
		fields: { field: { accepts: RANGE, about: 'What goes along the chart, usually a date.' } },
		options: {},
		heading: alongHeading,
		about:
			'Each layer is one value of {color}. It is thicker where there are more {rows}. Drag to pick a stretch.',
		example: { type: 'stream', field: 'kcal', color: 'kind' }
	},
	lines: {
		Chart: Lines,
		title: 'Lines',
		icon: 'line',
		width: 6,
		shared: amounts,
		needsColor: true,
		use: 'Compares the values of a category over time or along a number, each from the same base line.',
		fields: { field: { accepts: RANGE, about: 'What goes along the chart, usually a date.' } },
		options: { share: { ...share, about: 'Shows what share of each step a line has.' } },
		heading: alongHeading,
		about: 'One line for each value of {color}. Drag to pick a stretch.',
		example: { type: 'lines', field: 'sugar', color: 'grade', share: true }
	},
	ridgeline: {
		Chart: Ridgeline,
		title: 'Ridgeline',
		icon: 'activity',
		width: 6,
		shared: [],
		use: 'Compares the shape of a spread between the values of a category.',
		fields: {
			x: { accepts: RANGE, about: 'The number that is spread.' },
			y: { accepts: ['category', 'list'], about: 'One hill for each of its values.' }
		},
		options: { limit: limit(10, 'The most hills.') },
		heading: '{x} by {y}',
		about:
			'How {x} is spread for each value of {y}. All hills are equally high, so compare their shapes. Drag to pick a range of {x}, or press a name.',
		example: { type: 'ridgeline', x: 'kcal', y: 'kind.1' }
	},
	box: {
		Chart: Box,
		title: 'Box plot',
		icon: 'range',
		width: 6,
		shared: [],
		use: 'Compares the middle and the spread of a number between the values of a category.',
		fields: {
			x: { accepts: ['number'], about: 'What the boxes measure.' },
			y: { accepts: ['category', 'list'], about: 'One box for each of its values.' }
		},
		options: { limit: limit(10, 'The most boxes.') },
		heading: '{x} by {y}',
		about:
			'The box holds the middle half of the {rows}, with a line at the median. The whiskers go from 5% to 95%. Drag to pick a range of {x}, or press a name.',
		example: { type: 'box', x: 'sugar', y: 'grade' }
	},
	heatmap: {
		Chart: Heatmap,
		title: 'Heatmap',
		icon: 'grid',
		width: 6,
		shared: ['sum', 'average'],
		use: 'Where two fields meet most often, or where the average of a third is high.',
		fields: {
			x: { accepts: ['number', 'date', 'category', 'list'], about: 'The columns.' },
			y: { accepts: ['number', 'date', 'category', 'list'], about: 'The rows.' }
		},
		options: { limit: limit(14, 'The most columns and rows for a field without an order.') },
		heading: '{y} and {x}',
		about:
			'The darker a cell, the higher its number of {rows}. Press a cell to filter by both sides. If both sides have an order you can also drag a box.',
		example: { type: 'heatmap', x: 'fat', y: 'sugar' }
	},
	radial: {
		Chart: Radial,
		title: 'Radial',
		icon: 'clock',
		width: 4,
		shared: amounts,
		use: 'Values that go round: hours of the day, weekdays, months.',
		fields: {
			field: { accepts: ['ordered'], about: 'A category with an order, such as `added.hour`.' }
		},
		options: {},
		heading: '{field}',
		about:
			'One petal for each step round the clock. A larger petal means more {rows}. Press petals to filter by them.',
		example: { type: 'radial', field: 'added.month' }
	},
	treemap: {
		Chart: Treemap,
		title: 'Treemap',
		icon: 'layout',
		width: 12,
		shared: amounts,
		use: 'A tree with many values, up to three levels at once.',
		fields: {
			field: { accepts: ['tree', 'category'], about: 'The tree, or a category for one level.' }
		},
		options: {
			levels: limit(3, 'How many levels are drawn.'),
			limit: limit(12, 'The most boxes in a box. The others become "Other".')
		},
		heading: '{field}',
		about:
			'A larger box has more {rows}. Press a box or its heading to filter by it. You can press more than one.',
		example: { type: 'treemap', field: 'kind' }
	},
	sunburst: {
		Chart: Sunburst,
		title: 'Sunburst',
		icon: 'sun',
		width: 6,
		shared: ['sum'],
		use: 'The shares of a tree, from the middle outwards.',
		fields: { field: { accepts: ['tree', 'category'], about: 'One ring for each of its levels.' } },
		options: {
			levels: limit(2, 'How many rings are drawn.'),
			limit: limit(10, 'The most arcs inside one arc.')
		},
		heading: '{field}',
		about:
			'The inner ring holds the main groups, the outer ring what is in them. Press an arc to filter by it.',
		example: { type: 'sunburst', field: 'kind' }
	},
	pack: {
		Chart: Pack,
		title: 'Bubbles',
		icon: 'boxes',
		width: 6,
		shared: amounts,
		use: 'A lively view of the most common values of a category or a list. For exact comparison use bars.',
		fields: {
			field: { accepts: ['category', 'list'], about: 'One circle for each of its values.' }
		},
		options: { limit: limit(40, 'The most circles.') },
		heading: '{field}',
		about: 'A larger circle has more {rows}. Press circles to filter by them.',
		example: { type: 'pack', field: 'labels' }
	},
	map: {
		Chart: WorldMap,
		title: 'World map',
		icon: 'globe',
		width: 8,
		shared: measures,
		use: 'Countries, by their English names or two-letter codes.',
		fields: {
			field: {
				accepts: ['category', 'list'],
				isPlace: true,
				about: 'The country, or a list of countries.'
			}
		},
		options: {
			show: {
				type: 'string',
				default: 'bubbles',
				values: ['bubbles', 'fill'],
				about: 'Bubbles for amounts, or filled countries. Use fill for averages.'
			},
			hasZoom: {
				type: 'boolean',
				default: true,
				about: 'Shows the buttons that zoom, and lets the map be pinched and dragged.'
			}
		},
		heading: '{field}',
		about:
			'A larger bubble has more {rows}. Press a country to filter by it. You can press more than one. Zoom with + and −, two fingers, or Ctrl or ⌘ and the wheel, then drag the map.',
		example: { type: 'map', field: 'countries' }
	},
	sankey: {
		Chart: Sankey,
		title: 'Flow',
		icon: 'flow',
		width: 6,
		shared: ['sum'],
		use: 'How the values of one category go together with those of another.',
		fields: {
			from: { accepts: ['category'], about: 'The left side.' },
			to: { accepts: ['category'], about: 'The right side.' }
		},
		options: { limit: limit(9, 'The most values on a side. The others become "Other".') },
		heading: '{from} and {to}',
		about:
			'A wider band means more {rows} with both values. Press a band to filter by both, or a name to filter by one.',
		example: { type: 'sankey', from: 'kind.1', to: 'grade' }
	},
	mosaic: {
		Chart: Mosaic,
		title: 'Mosaic',
		icon: 'palette',
		width: 6,
		shared: ['sum'],
		use: 'Shares inside groups of different size.',
		fields: {
			x: { accepts: ['category'], about: 'One column for each of its values.' },
			y: { accepts: ['category'], about: 'What divides the columns.' }
		},
		options: { limit: limit(10, 'The most columns. The others become "Other".') },
		heading: '{y} by {x}',
		about:
			'A wider column has more {rows}. Its height is divided by {y}. Press a cell to filter by both, or a column name to filter by one.',
		example: { type: 'mosaic', x: 'kind.1', y: 'grade' }
	},
	scatter: {
		Chart: Scatter,
		title: 'Scatter',
		icon: 'scatter',
		width: 6,
		shared: ['color'],
		use: 'How two numbers go together, row by row. Many rows are shown by an even sample.',
		fields: {
			x: { accepts: ['number'], about: 'The number along the bottom.' },
			y: { accepts: ['number'], about: 'The number along the side.' }
		},
		options: {
			limit: limit(20_000, 'The most dots.'),
			name: {
				type: 'field',
				default: null,
				about: 'The field that names a dot in its tip. By default the first text field.'
			}
		},
		heading: '{x} and {y}',
		about:
			'One dot for each of the {rows}, or an even sample when there are many. Drag a box to filter by both numbers. Press the box to take it off.',
		example: { type: 'scatter', x: 'fat', y: 'kcal' }
	},
	table: {
		Chart: Table,
		title: 'Table',
		icon: 'table',
		width: 12,
		shared: [],
		use: 'The rows themselves. It scrolls through millions, sorts, filters by a press on a value, and saves as CSV.',
		fields: {},
		options: {
			columns: {
				type: 'fields',
				default: null,
				about: 'The fields to show, in order. By default all.'
			},
			sort: {
				type: 'string',
				default: null,
				about: 'The field to sort by. A minus in front puts the largest first: "-price".'
			}
		},
		heading: '{Rows}',
		about:
			'Every one of the {rows} that passes the filters. Press a heading to sort. Press a value to filter by it.',
		example: {
			type: 'table',
			columns: ['name', 'grade', 'brand', 'kcal', 'countries'],
			sort: '-added'
		}
	}
};

/** The names of all types, with those that `addChartType` added. */
export const typeNames = () => Object.keys(CHART_TYPES);

export const KINDS = Object.keys(KIND_WORDS);

/** The words for what a chart accepts: "a number, a date or a category with an order". */
export function wordsFor(accepts) {
	const words = accepts.map((kind) => `a ${KIND_WORDS[kind]}`);
	return words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : words[0];
}

/** Whether a field is one of the kinds that a chart accepts. */
export const isAccepted = (field, accepts) =>
	accepts.includes(field.type) || (accepts.includes('ordered') && field.isOrdered);
