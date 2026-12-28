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
 * Every chart type, described as data. The board, the config checks, the docs, the JSON schema, the
 * TypeScript types and llms.txt are all generated from this list. To add a type, add an entry here.
 *
 *   fields    what the chart shows: { accepts, isOptional, about }
 *   options   the settings of this type: { type, default, about, values? }
 *   width     in columns, out of 12
 *   about     the text behind the info button. {rows}, {field}, {x} … are replaced with names from the config
 */

const RANGE = ['number', 'date', 'ordered'];
/**
 * The names of the field kinds in messages. "ordered" includes hours, weekdays, months and any category
 * with an order.
 */
export const KIND_WORDS = {
	number: 'number',
	date: 'date',
	ordered: 'ordered category',
	category: 'category',
	list: 'list',
	tree: 'tree',
	text: 'text'
};

const limit = (value, about) => ({ type: 'number', default: value, about });
const share = {
	type: 'boolean',
	default: false,
	about: 'Stacks every point to 100% to show shares.'
};
/** "Kind over time" for a date, and "Kind by sugar" for anything else. */
const alongHeading = (config, field) => (field.isDate ? '{color} over time' : '{color} by {field}');
const measures = ['color', 'sum', 'average'];
const amounts = ['color', 'sum'];

/** Settings that several types support. Each type lists the ones it supports in `shared`. */
export const SHARED_OPTIONS = {
	color: {
		type: 'field',
		accepts: ['category', 'tree'],
		about:
			'The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart.'
	},
	sum: {
		type: 'field',
		accepts: ['number'],
		about: 'Sums this number field instead of counting rows.'
	},
	average: {
		type: 'field',
		accepts: ['number'],
		about: 'Averages this number field instead of counting rows.'
	}
};

/** Settings that work on every chart. */
export const CARD_OPTIONS = {
	title: { type: 'string', about: 'The card title. Defaults to the field label.' },
	about: {
		type: 'string',
		about: 'The text behind the info button. Every chart type has a default.'
	},
	icon: { type: 'icon', about: 'The icon next to the title.' },
	width: {
		type: 'number',
		about: 'The width of the card, out of 12 columns. By default, cards stretch to fill each row.'
	},
	height: { type: 'number', about: 'The minimum height of the chart, in pixels.' }
};

export const CHART_TYPES = {
	number: {
		Chart: Figure,
		title: 'Number',
		icon: 'hash',
		width: 3,
		shared: ['color'],
		use: 'Shows a single number for the filtered rows: a count, sum, average, median, minimum or maximum.',
		fields: {
			field: {
				accepts: ['number'],
				isOptional: true,
				about: 'The field to measure. Leave it out to count rows.'
			}
		},
		options: {
			show: {
				type: 'string',
				default: 'count',
				values: ['count', 'sum', 'average', 'median', 'min', 'max'],
				about: 'The statistic to show.'
			}
		},
		heading: ({ field, show }) => (show === 'count' || !field ? 'All {rows}' : '{field}'),
		about:
			'This number covers the {rows} that match every filter. Click a segment of the bar to filter by it.',
		example: { type: 'number', field: 'kcal', show: 'median' }
	},
	donut: {
		Chart: Donut,
		title: 'Donut',
		icon: 'donut',
		width: 4,
		shared: ['sum'],
		use: 'Shows how a category splits into parts. It works best with eight values or fewer.',
		fields: { field: { accepts: ['category'], about: 'Each value becomes a slice.' } },
		options: {
			limit: limit(8, 'The maximum number of slices. The rest are grouped into "Other".'),
			hasLegend: { type: 'boolean', default: true, about: 'Shows the values in a legend.' }
		},
		heading: '{field}',
		about:
			'Each slice is a share of the {rows}. Click a slice or a legend entry to filter by it. Click it again to clear the filter.',
		example: { type: 'donut', field: 'grade' }
	},
	bars: {
		Chart: Bars,
		title: 'Bars',
		icon: 'bars',
		width: 4,
		shared: measures,
		use: 'Ranks the values of a category or list. It handles thousands of values and adds a search box when there are more than 30.',
		fields: { field: { accepts: ['category', 'list'], about: 'Each value becomes a row.' } },
		options: {
			limit: {
				type: 'number',
				default: null,
				about: 'The maximum number of rows. By default, as many as fit.'
			},
			search: {
				type: 'boolean',
				default: null,
				about: 'Shows a search box. By default, it appears when the field has more than 30 values.'
			}
		},
		heading: '{field}',
		about:
			'The most common values, ranked by number of {rows}. Click one or more rows to filter by them.',
		example: { type: 'bars', field: 'brand' }
	},
	histogram: {
		Chart: Histogram,
		title: 'Histogram',
		icon: 'columns',
		width: 4,
		shared: measures,
		use: 'Shows the distribution of a number, or counts rows by date or ordered category.',
		fields: { field: { accepts: RANGE, about: 'The x axis.' } },
		options: {},
		heading: '{field}',
		about:
			'Taller bars have more {rows}. Drag to select a range, or click a single bar. Click the selection to clear it.',
		example: { type: 'histogram', field: 'sugar' }
	},
	area: {
		Chart: Area,
		title: 'Area',
		icon: 'area',
		width: 8,
		shared: measures,
		use: 'Shows how totals change over time or across a number range, stacked by color.',
		fields: { field: { accepts: RANGE, about: 'The x axis, usually a date.' } },
		options: { share },
		heading: '{field}',
		about:
			'The number of {rows} at each point of {field}. Drag to select a range, then drag the selection to move it or click it to clear it.',
		example: { type: 'area', field: 'added' }
	},
	stream: {
		Chart: Stream,
		title: 'Stream',
		icon: 'waves',
		width: 8,
		shared: amounts,
		needsColor: true,
		use: 'Shows how the mix of a category changes over time or across a number range. Use it when the overall shape matters more than exact values.',
		fields: { field: { accepts: RANGE, about: 'The x axis, usually a date.' } },
		options: {},
		heading: alongHeading,
		about:
			'Each layer is a value of {color}, and thicker layers have more {rows}. Drag to select a range.',
		example: { type: 'stream', field: 'kcal', color: 'kind' }
	},
	lines: {
		Chart: Lines,
		title: 'Lines',
		icon: 'line',
		width: 6,
		shared: amounts,
		needsColor: true,
		use: 'Compares the values of a category over time or across a number range, with one line per value.',
		fields: { field: { accepts: RANGE, about: 'The x axis, usually a date.' } },
		options: {
			share: { ...share, about: 'Shows each line as a share of the total at that point.' }
		},
		heading: alongHeading,
		about: 'Each line is a value of {color}. Drag to select a range.',
		example: { type: 'lines', field: 'sugar', color: 'grade', share: true }
	},
	ridgeline: {
		Chart: Ridgeline,
		title: 'Ridgeline',
		icon: 'activity',
		width: 6,
		shared: [],
		use: 'Compares the distribution of a number across categories.',
		fields: {
			x: { accepts: RANGE, about: 'The x axis.' },
			y: { accepts: ['category', 'list'], about: 'Each value becomes a ridge.' }
		},
		options: { limit: limit(10, 'The maximum number of ridges.') },
		heading: '{x} by {y}',
		about:
			'The distribution of {x} for each value of {y}. All ridges have the same height, so compare their shapes. Drag to select a range of {x}, or click a name to filter by it.',
		example: { type: 'ridgeline', x: 'kcal', y: 'kind.1' }
	},
	box: {
		Chart: Box,
		title: 'Box plot',
		icon: 'range',
		width: 6,
		shared: [],
		use: 'Compares the median and range of a number across categories.',
		fields: {
			x: { accepts: ['number'], about: 'The number to summarize.' },
			y: { accepts: ['category', 'list'], about: 'Each value becomes a box.' }
		},
		options: { limit: limit(10, 'The maximum number of boxes.') },
		heading: '{x} by {y}',
		about:
			'Each box covers the middle 50% of the {rows}, with a line at the median. The whiskers run from the 5th to the 95th percentile. Drag to select a range of {x}, or click a name to filter by it.',
		example: { type: 'box', x: 'sugar', y: 'grade' }
	},
	heatmap: {
		Chart: Heatmap,
		title: 'Heatmap',
		icon: 'grid',
		width: 6,
		shared: ['sum', 'average'],
		use: 'Shows which combinations of two fields are most common, or where the average of a third field is highest.',
		fields: {
			x: { accepts: ['number', 'date', 'category', 'list'], about: 'The columns.' },
			y: { accepts: ['number', 'date', 'category', 'list'], about: 'The rows.' }
		},
		options: {
			limit: limit(14, 'The maximum number of columns and rows for a field without an order.')
		},
		heading: '{y} and {x}',
		about:
			'Darker cells have more {rows}. Click a cell to filter by its row and column. If both axes are ordered, you can also drag to select an area.',
		example: { type: 'heatmap', x: 'fat', y: 'sugar' }
	},
	radial: {
		Chart: Radial,
		title: 'Radial',
		icon: 'clock',
		width: 4,
		shared: amounts,
		use: 'Shows values that repeat in a cycle, such as hours, weekdays or months.',
		fields: {
			field: { accepts: ['ordered'], about: 'For example, `added.hour`.' }
		},
		options: {},
		heading: '{field}',
		about:
			'Each segment is one step of the cycle, and longer segments have more {rows}. Click one or more segments to filter by them.',
		example: { type: 'radial', field: 'added.month' }
	},
	treemap: {
		Chart: Treemap,
		title: 'Treemap',
		icon: 'layout',
		width: 12,
		shared: amounts,
		use: 'Shows a hierarchy with many values, up to three levels at a time.',
		fields: {
			field: { accepts: ['tree', 'category'], about: 'A category is drawn as a single level.' }
		},
		options: {
			levels: limit(3, 'The number of levels to draw.'),
			limit: limit(
				12,
				'The maximum number of boxes inside each box. The rest are grouped into "Other".'
			)
		},
		heading: '{field}',
		about:
			'Larger boxes have more {rows}. Click one or more boxes, or their titles, to filter by them.',
		example: { type: 'treemap', field: 'kind' }
	},
	sunburst: {
		Chart: Sunburst,
		title: 'Sunburst',
		icon: 'sun',
		width: 6,
		shared: ['sum'],
		use: 'Shows the shares of a hierarchy as rings, with the top level on the inside.',
		fields: { field: { accepts: ['tree', 'category'], about: 'Each level becomes a ring.' } },
		options: {
			levels: limit(2, 'The number of rings to draw.'),
			limit: limit(
				10,
				'The maximum number of arcs inside each arc. The rest are grouped into "Other".'
			)
		},
		heading: '{field}',
		about:
			'The inner ring shows the main groups, and the outer ring shows what each group contains. Click an arc to filter by it.',
		example: { type: 'sunburst', field: 'kind' }
	},
	pack: {
		Chart: Pack,
		title: 'Bubbles',
		icon: 'boxes',
		width: 6,
		shared: amounts,
		use: 'Shows the most common values of a category or list as bubbles. Use bars if readers need to compare exact values.',
		fields: {
			field: { accepts: ['category', 'list'], about: 'Each value becomes a bubble.' }
		},
		options: { limit: limit(40, 'The maximum number of bubbles.') },
		heading: '{field}',
		about: 'Larger bubbles have more {rows}. Click one or more bubbles to filter by them.',
		example: { type: 'pack', field: 'labels' }
	},
	map: {
		Chart: WorldMap,
		title: 'World map',
		icon: 'globe',
		width: 8,
		shared: measures,
		use: 'Shows countries on a zoomable map. It recognizes English names and two-letter codes.',
		fields: {
			field: {
				accepts: ['category', 'list'],
				isPlace: true,
				about: 'The country names or codes.'
			}
		},
		options: {
			show: {
				type: 'string',
				default: 'bubbles',
				values: ['bubbles', 'fill'],
				about: 'Use bubbles for amounts and fill for averages.'
			},
			hasZoom: {
				type: 'boolean',
				default: true,
				about: 'Shows zoom buttons, and lets readers pinch and drag the map.'
			}
		},
		heading: '{field}',
		about:
			'Larger bubbles have more {rows}. Click one or more countries to filter by them. To zoom, use the + and − buttons, pinch, or hold Ctrl or ⌘ and scroll. Drag to move the map once you have zoomed in.',
		example: { type: 'map', field: 'countries' }
	},
	sankey: {
		Chart: Sankey,
		title: 'Flow',
		icon: 'flow',
		width: 6,
		shared: ['sum'],
		use: 'Shows how two categories relate, with bands between their values.',
		fields: {
			from: { accepts: ['category'], about: 'The left side.' },
			to: { accepts: ['category'], about: 'The right side.' }
		},
		options: {
			limit: limit(
				9,
				'The maximum number of values on each side. The rest are grouped into "Other".'
			)
		},
		heading: '{from} and {to}',
		about:
			'Wider bands have more {rows} with both values. Click a band to filter by both values, or click a name to filter by one.',
		example: { type: 'sankey', from: 'kind.1', to: 'grade' }
	},
	mosaic: {
		Chart: Mosaic,
		title: 'Mosaic',
		icon: 'palette',
		width: 6,
		shared: ['sum'],
		use: 'Compares shares across groups of different sizes.',
		fields: {
			x: { accepts: ['category'], about: 'Each value becomes a column.' },
			y: { accepts: ['category'], about: 'The category that splits each column.' }
		},
		options: {
			limit: limit(10, 'The maximum number of columns. The rest are grouped into "Other".')
		},
		heading: '{y} by {x}',
		about:
			'Wider columns have more {rows}, and the cells show how each column splits by {y}. Click a cell to filter by both values, or click a column name to filter by one.',
		example: { type: 'mosaic', x: 'kind.1', y: 'grade' }
	},
	scatter: {
		Chart: Scatter,
		title: 'Scatter',
		icon: 'scatter',
		width: 6,
		shared: ['color'],
		use: 'Plots two numbers against each other, with one dot per row. Large datasets are sampled evenly.',
		fields: {
			x: { accepts: ['number'], about: 'The x axis.' },
			y: { accepts: ['number'], about: 'The y axis.' }
		},
		options: {
			limit: limit(20_000, 'The maximum number of dots.'),
			name: {
				type: 'field',
				default: null,
				about: 'The field to use as the tooltip title. Defaults to the first text field.'
			}
		},
		heading: '{x} and {y}',
		about:
			'Each dot is one of the {rows}. Large datasets are shown as an even sample. Drag to select an area, and click the selection to clear it.',
		example: { type: 'scatter', x: 'fat', y: 'kcal' }
	},
	table: {
		Chart: Table,
		title: 'Table',
		icon: 'table',
		width: 12,
		shared: [],
		use: 'Lists the filtered rows. You can sort by any column, click a value to filter by it, and export the rows as CSV.',
		fields: {},
		options: {
			columns: {
				type: 'fields',
				default: null,
				about: 'The columns to show, in order. Defaults to all fields.'
			},
			sort: {
				type: 'string',
				default: null,
				about: 'The field to sort by. Add a minus sign to sort from high to low, as in "-price".'
			}
		},
		heading: '{Rows}',
		about:
			'All {rows} that match the filters. Click a column title to sort. Click a value to filter by it.',
		example: {
			type: 'table',
			columns: ['name', 'grade', 'brand', 'kcal', 'countries'],
			sort: '-added'
		}
	}
};

/** The names of all types, including the ones added with `addChartType`. */
export const typeNames = () => Object.keys(CHART_TYPES);

export const KINDS = Object.keys(KIND_WORDS);

/** Describes what a chart accepts: "a number, a date or an ordered category". */
export function wordsFor(accepts) {
	const words = accepts.map((kind) => `${kind === 'ordered' ? 'an' : 'a'} ${KIND_WORDS[kind]}`);
	return words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : words[0];
}

/** Whether a field is one of the kinds that a chart accepts. */
export const isAccepted = (field, accepts) =>
	accepts.includes(field.type) || (accepts.includes('ordered') && field.isOrdered);
