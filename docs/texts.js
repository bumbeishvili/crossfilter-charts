/**
 * The texts of the docs for every chart type and setting. The library doesn't import this file, because the texts
 * would make every page larger. `npm run docs` fails if a text is missing.
 */

/** The chart types, in the order of the docs. */
export const TYPES = {
	number: {
		title: 'Number',
		use: 'Shows one number for the filtered rows: a count, sum, average, median, minimum or maximum.',
		fields: { field: 'The field to measure. Without it, the chart counts rows.' },
		options: { show: 'The number to show.' },
		example: { type: 'number', field: 'kcal', show: 'median' }
	},
	donut: {
		title: 'Donut',
		use: 'Shows how a category splits into parts. Use it for up to eight values.',
		fields: { field: 'Each value becomes a slice.' },
		options: {
			limit: 'The most slices to show. "Other" has the remaining values.',
			hasLegend: 'Shows the names and values next to the chart.'
		},
		example: { type: 'donut', field: 'grade' }
	},
	parliament: {
		title: 'Parliament',
		use: 'Shows the shares of a category as seats in a half circle, like an election result.',
		fields: { field: 'Each value becomes a group of seats.' },
		options: {
			seats: 'The number of seats. Every seat is the same share of the rows.',
			limit: 'The most groups to show. "Other" has the remaining values.',
			hasLegend: 'Shows the names and values next to the chart.'
		},
		example: { type: 'parliament', field: 'grade' }
	},
	bars: {
		title: 'Bars',
		use: 'Ranks the values of a category or list. With more than 10 values, readers get a search box. It works with thousands of values.',
		fields: { field: 'Each value becomes a row.' },
		options: {
			limit:
				'The most rows to show. By default, the chart shows all of up to 10 values. With more values, it shows as many as fit.',
			search: 'Shows a search box. By default, it appears if the field has more than 10 values.'
		},
		example: { type: 'bars', field: 'brand' }
	},
	columns: {
		title: 'Stacked columns',
		use: 'Compares the values of a category or list as columns, split by color. If there are many values or long names, use bars.',
		fields: { field: 'Each value becomes a column.' },
		options: {
			share: 'Makes every column 100% high, so that readers can compare shares.',
			isGrouped: 'Places the colors next to each other. By default, they are on top of each other.',
			limit: 'The most columns to show. A narrow chart shows fewer.'
		},
		example: { type: 'columns', field: 'allergens', color: 'grade' }
	},
	histogram: {
		title: 'Histogram',
		use: 'Shows how many rows have each value of a number, a date or an ordered category.',
		fields: { field: 'The x axis.' },
		options: {},
		example: { type: 'histogram', field: 'sugar' }
	},
	area: {
		title: 'Area',
		use: 'Shows how totals change over time or along a number, split by color.',
		fields: { field: 'The x axis, usually a date.' },
		options: {
			share: 'Makes every point 100% high, so that the colors show shares.',
			log: 'Starts with a log scale, which makes low points visible next to high ones. The "Log scale" button turns it on and off.'
		},
		example: { type: 'area', field: 'added' }
	},
	stream: {
		title: 'Stream',
		use: 'Shows how the mix of a category changes over time or along a number. Readers see the shape well, but not the exact values.',
		fields: { field: 'The x axis, usually a date.' },
		options: {},
		example: { type: 'stream', field: 'kcal', color: 'kind' }
	},
	lines: {
		title: 'Lines',
		use: 'Compares the values of a category over time or along a number, with a line for each value.',
		fields: { field: 'The x axis, usually a date.' },
		options: { share: 'Shows each value as a share of the total at that point.' },
		example: { type: 'lines', field: 'sugar', color: 'grade', share: true }
	},
	ridgeline: {
		title: 'Ridgeline',
		use: 'Compares the distribution of a number between categories, with a small hill for each one.',
		fields: { x: 'The x axis.', y: 'Each value becomes a ridge, which is one of the hills.' },
		options: { limit: 'The most ridges to show.' },
		example: { type: 'ridgeline', x: 'kcal', y: 'kind.1' }
	},
	box: {
		title: 'Box plot',
		use: 'Compares the median and the range of a number between categories. A box covers the middle 50% of the rows. The thin lines at its sides cover 90%.',
		fields: { x: 'The number to compare.', y: 'Each value becomes a box.' },
		options: { limit: 'The most boxes to show.' },
		example: { type: 'box', x: 'sugar', y: 'grade' }
	},
	heatmap: {
		title: 'Heatmap',
		use: 'Shows which combinations of two fields have the most rows. It can also show the average of a third field.',
		fields: { x: 'The columns.', y: 'The rows.' },
		options: { limit: 'The most columns and the most rows to show for a field without an order.' },
		example: { type: 'heatmap', x: 'fat', y: 'sugar' }
	},
	calendar: {
		title: 'Calendar',
		use: 'Shows a square for each day. Use it to find unusual days and to compare weekdays.',
		fields: { field: 'The date.' },
		options: { years: 'The number of years to show. The last one is the last year in the data.' },
		example: { type: 'calendar', field: 'added' }
	},
	radial: {
		title: 'Radial',
		use: 'Shows values that repeat in a cycle, such as hours, weekdays or months.',
		fields: { field: 'For example, `added.hour`.' },
		options: {},
		example: { type: 'radial', field: 'added.month' }
	},
	treemap: {
		title: 'Treemap',
		use: 'Shows a hierarchy as boxes inside boxes, with up to three levels.',
		fields: { field: 'A tree. A category works too, and has one level.' },
		options: {
			levels: 'The number of levels to show.',
			limit: 'The most boxes inside each box. "Other" has the remaining values.'
		},
		example: { type: 'treemap', field: 'kind' }
	},
	sunburst: {
		title: 'Sunburst',
		use: 'Shows a hierarchy as rings, with the main groups on the inside.',
		fields: { field: 'Each level becomes a ring.' },
		options: {
			levels: 'The number of rings to show.',
			limit: 'The most segments around each segment. "Other" has the remaining values.'
		},
		example: { type: 'sunburst', field: 'kind' }
	},
	pack: {
		title: 'Bubbles',
		use: 'Shows the most common values of a category or list as bubbles. If readers need exact values, use bars.',
		fields: { field: 'Each value becomes a bubble.' },
		options: { limit: 'The most bubbles to show.' },
		example: { type: 'pack', field: 'labels' }
	},
	network: {
		title: 'Network',
		use: 'Shows which values of a list appear together, as circles with lines between them.',
		fields: { field: 'Each value of the list becomes a circle.' },
		options: {
			links:
				'The number of lines for each value. They go to the values that it appears with most often.',
			limit: 'The most circles to show.'
		},
		example: { type: 'network', field: 'labels' }
	},
	map: {
		title: 'World map',
		use: 'Shows countries on a map. It knows their English names and two-letter codes.',
		fields: { field: 'The country names or codes.' },
		options: {
			show: 'Use bubbles for amounts, and fill for averages.',
			hasZoom: 'Shows zoom buttons, and lets readers zoom with two fingers and drag the map.'
		},
		example: { type: 'map', field: 'countries' }
	},
	dotmap: {
		title: 'Dot map',
		use: 'Shows places on a map, with a dot for each row. A large dataset shows an even sample of its rows. Zoom in to see more of them.',
		fields: {
			latitude: 'The degrees north, from -90 to 90.',
			longitude: 'The degrees east, from -180 to 180.'
		},
		options: {
			limit: 'The most dots to show.',
			name: 'The field for the title of the tooltip. By default, the first text field.'
		},
		example: { type: 'dotmap', latitude: 'latitude', longitude: 'longitude' }
	},
	sankey: {
		title: 'Flow',
		use: 'Shows how many rows two categories share, as bands between their values.',
		fields: { from: 'The left side.', to: 'The right side.' },
		options: {
			limit: 'The most values on each side. "Other" has the remaining values.'
		},
		example: { type: 'sankey', from: 'kind.1', to: 'grade' }
	},
	mosaic: {
		title: 'Mosaic',
		use: 'Compares shares in groups of different sizes. A wider column has more rows.',
		fields: { x: 'Each value becomes a column.', y: 'The category that splits each column.' },
		options: { limit: 'The most columns to show. "Other" has the remaining values.' },
		example: { type: 'mosaic', x: 'kind.1', y: 'grade' }
	},
	scatter: {
		title: 'Scatter',
		use: 'Compares two numbers, with a dot for each row. A large dataset shows an even sample of its rows.',
		fields: { x: 'The x axis.', y: 'The y axis.' },
		options: {
			limit: 'The most dots to show.',
			name: 'The field for the title of the tooltip. By default, the first text field.'
		},
		example: { type: 'scatter', x: 'fat', y: 'kcal' }
	},
	parallel: {
		title: 'Parallel coordinates',
		use: 'Compares several numbers. Each number has an axis, and each row is a line across all of them. A large dataset shows an even sample of its rows.',
		fields: {},
		options: {
			fields:
				'The axes, from left to right: numbers, dates or ordered categories. By default, the first six numbers.',
			limit: 'The most lines to show.',
			name: 'The field for the title of the tooltip. By default, the first text field.'
		},
		example: { type: 'parallel', fields: ['kcal', 'fat', 'sugar', 'protein'] }
	},
	table: {
		title: 'Table',
		use: 'Lists the filtered rows. Readers can sort by a column, click a value to filter by it, and save the rows as CSV.',
		fields: {},
		options: {
			columns: 'The columns to show, in order. By default, all fields.',
			sort: 'The field to sort by. A minus sign sorts from high to low, as in "-price".'
		},
		example: {
			type: 'table',
			columns: ['name', 'grade', 'brand', 'kcal', 'countries'],
			sort: '-added'
		}
	}
};

/** Settings that several types support. */
export const SHARED = {
	color:
		'The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off.',
	sum: 'Adds up this number field. By default, the chart counts rows.',
	average: 'Shows the average of this number field. By default, the chart counts rows.'
};

/** Settings that work on every chart. */
export const CARD = {
	title: 'The title of the card. By default, it comes from the labels of the fields.',
	about: 'The text behind the info button. Every chart type has a default.',
	icon: 'The icon next to the title.',
	width: 'The width of the card in columns, out of 12. By default, cards stretch to fill each row.',
	height: 'The minimum height of the chart, in pixels.'
};

/** The settings of the board. */
export const BOARD = {
	data: {
		type: 'data',
		about:
			'An array of row objects, an object of column arrays, or the URL of a CSV, TSV, JSON or packed file.'
	},
	fields: {
		type: 'object',
		about: 'Changes the detected field types: { price: "number" }. A field with false is left out.'
	},
	charts: {
		type: 'array',
		about: 'The charts, in order. Without it, the board chooses charts for your data.'
	},
	color: { type: 'field', about: 'The category that sets the colors of all charts.' },
	title: { type: 'string', about: 'The page title.' },
	subtitle: {
		type: 'string',
		about: 'A line of text below the title. Most pages do not need it.'
	},
	rows: { type: 'string', about: 'What the rows are, in the plural: "orders".' },
	theme: {
		type: 'theme',
		about:
			'The default is the light theme "clean". You can set one of {themes}, or an object that changes one: { base: "paper", accent: "#00f" }.'
	},
	themes: { type: 'boolean', about: 'Shows buttons for the themes.' },
	filters: {
		type: 'object',
		about: 'The filters at the start: { grade: ["A"], kcal: [100, 300] }.'
	},
	hasBar: {
		type: 'boolean',
		about:
			'Shows the bar with the number of rows and the active filters. Set it to false for charts inside an existing page.'
	},
	hasSpeed: { type: 'boolean', about: 'Shows how long the last filter took.' }
};

/** The settings that `fields` accepts. `for` lists the field types of a setting. Without it, all types have it. */
export const FIELDS = {
	type: {
		type: 'string',
		values: ['number', 'date', 'category', 'list', 'text', 'tree'],
		about: 'The field type. Set it if the detected type is wrong.'
	},
	label: { type: 'string', about: 'The name that readers see.' },
	from: {
		type: 'string or function',
		about:
			'The column with the data, if its name is different. Or a function that calculates the value: `(row) => row.price * row.quantity`.'
	},
	order: {
		for: ['category'],
		type: 'array',
		about:
			'The values in order: `["low", "mid", "high"]`. Charts sort and color them in this order.'
	},
	labels: {
		for: ['category', 'list'],
		type: 'object',
		about: 'The names that readers see for the values: `{ de: "Germany" }`.'
	},
	colors: {
		for: ['category', 'tree'],
		type: 'object',
		about: 'The color of each value, as an object or as a list in the order of the values.'
	},
	icons: {
		for: ['tree', 'category'],
		type: 'object',
		about: 'The icon of each value. Bars, donuts and treemaps show it.'
	},
	separator: {
		for: ['list'],
		type: 'string',
		about:
			'The character between the items. The library detects `|` and `;`. Otherwise it uses a comma.'
	},
	levels: {
		for: ['tree'],
		type: 'array',
		about:
			'The columns of the hierarchy, from the top level down: `["continent", "country", "city"]`.'
	},
	bins: {
		for: ['number'],
		type: 'number or array',
		about: 'The approximate number of bins, or a list of their edges.'
	},
	scale: {
		for: ['number'],
		type: 'string',
		values: ['linear', 'log'],
		about:
			'The scale of the bins. By default, a number gets a log scale if its largest values are far above the median.'
	},
	domain: {
		for: ['number'],
		type: 'array',
		about:
			'The minimum and the maximum of the axis. The first and the last bin also count the values outside.'
	},
	prefix: { for: ['number'], type: 'string', about: 'Text before the number, such as `"$"`.' },
	suffix: { for: ['number'], type: 'string', about: 'Text after the number, such as `" kg"`.' },
	format: { for: ['number'], type: 'string', about: 'A d3-format specifier, such as `",.2f"`.' },
	step: {
		for: ['date'],
		type: 'string',
		values: ['hour', '6 hours', 'day', 'week', 'month', 'quarter', 'year'],
		about: 'The length of each step of time. By default, it depends on the first and the last date.'
	},
	link: {
		for: ['text'],
		type: 'string',
		about:
			'Makes the text in the table a link. `"https://example.com/{id}"` gets the `id` field of the row, and `"{value}"` gets the text.'
	}
};

/** The look of each theme, and when to use it. */
export const LOOKS = {
	clean:
		'White, with green buttons. This is the default. Use it unless someone asked for another look.',
	midnight:
		'Dark gray, with the colors of `clean`. Use it if someone asked for a dark page, or if your page is always dark.',
	paper: 'The colors of paper, with a serif font.',
	candy: 'Yellow and pink, with thick outlines.',
	swiss: 'Black, white and red, with square corners.'
};

/** The keys of a theme. */
export const THEME = {
	base: 'The theme to start from. The other keys change it.',
	page: 'The background of the page.',
	panel: 'The background of the cards.',
	raised: 'The background of buttons and empty bars.',
	line: 'The color of thin lines.',
	ink: 'The text color.',
	muted: 'The color of secondary text.',
	accent:
		'The color of buttons, of charts without a color field, and of the border of a card with a filter.',
	onAccent: 'The color of text on top of the accent color.',
	accentSoft: 'The background of icons and filter labels. By default, a light shade of the accent.',
	palette: 'The colors for values without an order, as a list.',
	scale: 'The colors for values with an order, as a list from first to last.',
	other: 'The color of the "Other" group.',
	missing: 'The color of rows without a value. By default, the color of "Other".',
	land: 'The color of countries on the map.',
	font: 'A CSS font family. Your page has to load the font.',
	headingFont: 'The font for titles.',
	headingWeight: 'The font weight of titles, from 400 to 900.',
	radius: 'The radius of the corners in pixels.',
	border: 'The width of the border of a card in pixels.',
	topRule: 'The width of the line at the top of a card in pixels.',
	frame: 'The color of the border of a card.',
	shadow: 'The CSS box shadow of a card.',
	isDark: 'Set it to true for a dark theme.',
	label: 'The name on the button of the theme.'
};
