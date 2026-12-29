/**
 * The texts of the docs for every chart type and setting. The library doesn't import this file, so they add nothing
 * to the size of a page. `npm run docs` fails if a text is missing.
 */

/** The chart types, in the order of the docs. */
export const TYPES = {
	number: {
		title: 'Number',
		use: 'Shows a single number for the filtered rows: a count, sum, average, median, minimum or maximum.',
		fields: { field: 'The field to measure. Leave it out to count rows.' },
		options: { show: 'The statistic to show.' },
		example: { type: 'number', field: 'kcal', show: 'median' }
	},
	donut: {
		title: 'Donut',
		use: 'Shows how a category splits into parts. It works best with eight values or fewer.',
		fields: { field: 'Each value becomes a slice.' },
		options: {
			limit: 'The maximum number of slices. The rest are grouped into "Other".',
			hasLegend: 'Writes the names and values next to the shape.'
		},
		example: { type: 'donut', field: 'grade' }
	},
	parliament: {
		title: 'Parliament',
		use: 'Shows the shares of a category as seats in a half circle, the way election results are often shown.',
		fields: { field: 'Each value becomes a group of seats.' },
		options: {
			seats: 'The number of seats. Every seat stands for the same share of the rows.',
			limit: 'The maximum number of groups. The rest are grouped into "Other".',
			hasLegend: 'Writes the names and values next to the shape.'
		},
		example: { type: 'parliament', field: 'grade' }
	},
	bars: {
		title: 'Bars',
		use: 'Ranks the values of a category or list. It shows up to 10 values at once, and adds a search box when there are more. It handles thousands of values.',
		fields: { field: 'Each value becomes a row.' },
		options: {
			limit:
				'The maximum number of rows. By default, all of them if there are up to 10, and otherwise as many as fit.',
			search: 'Shows a search box. By default, it appears when the field has more than 10 values.'
		},
		example: { type: 'bars', field: 'brand' }
	},
	columns: {
		title: 'Stacked columns',
		use: 'Compares the values of a category or list as columns, stacked by color. Use bars if there are many values or the names are long.',
		fields: { field: 'Each value becomes a column.' },
		options: {
			share: 'Stretches every column to 100% to compare shares.',
			isGrouped: 'Places the colors side by side instead of on top of each other.',
			limit: 'The maximum number of columns. A narrow chart shows fewer.'
		},
		example: { type: 'columns', field: 'allergens', color: 'grade' }
	},
	histogram: {
		title: 'Histogram',
		use: 'Shows the distribution of a number, or counts rows by date or ordered category.',
		fields: { field: 'The x axis.' },
		options: {},
		example: { type: 'histogram', field: 'sugar' }
	},
	area: {
		title: 'Area',
		use: 'Shows how totals change over time or across a number range, stacked by color.',
		fields: { field: 'The x axis, usually a date.' },
		options: {
			share: 'Stacks every point to 100% to show shares.',
			log: 'Starts with a logarithmic scale, which makes low points visible next to high ones. Readers can turn it on and off with the "Log scale" button.'
		},
		example: { type: 'area', field: 'added' }
	},
	stream: {
		title: 'Stream',
		use: 'Shows how the mix of a category changes over time or across a number range. Use it when the overall shape matters more than exact values.',
		fields: { field: 'The x axis, usually a date.' },
		options: {},
		example: { type: 'stream', field: 'kcal', color: 'kind' }
	},
	lines: {
		title: 'Lines',
		use: 'Compares the values of a category over time or across a number range, with one line per value.',
		fields: { field: 'The x axis, usually a date.' },
		options: { share: 'Shows each line as a share of the total at that point.' },
		example: { type: 'lines', field: 'sugar', color: 'grade', share: true }
	},
	ridgeline: {
		title: 'Ridgeline',
		use: 'Compares the distribution of a number across categories.',
		fields: { x: 'The x axis.', y: 'Each value becomes a ridge.' },
		options: { limit: 'The maximum number of ridges.' },
		example: { type: 'ridgeline', x: 'kcal', y: 'kind.1' }
	},
	box: {
		title: 'Box plot',
		use: 'Compares the median and range of a number across categories. The box covers the middle 50% of the rows, and the whiskers run from the 5th to the 95th percentile.',
		fields: { x: 'The number to summarize.', y: 'Each value becomes a box.' },
		options: { limit: 'The maximum number of boxes.' },
		example: { type: 'box', x: 'sugar', y: 'grade' }
	},
	heatmap: {
		title: 'Heatmap',
		use: 'Shows which combinations of two fields are most common, or where the average of a third field is highest.',
		fields: { x: 'The columns.', y: 'The rows.' },
		options: { limit: 'The maximum number of columns and rows for a field without an order.' },
		example: { type: 'heatmap', x: 'fat', y: 'sugar' }
	},
	calendar: {
		title: 'Calendar',
		use: 'Shows one square for each day, so that unusual days and weekly patterns stand out.',
		fields: { field: 'The date.' },
		options: { years: 'The number of years to show, counted back from the last one in the data.' },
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
		use: 'Shows a hierarchy with many values, up to three levels at a time.',
		fields: { field: 'A category is drawn as a single level.' },
		options: {
			levels: 'The number of levels to draw.',
			limit: 'The maximum number of boxes inside each box. The rest are grouped into "Other".'
		},
		example: { type: 'treemap', field: 'kind' }
	},
	sunburst: {
		title: 'Sunburst',
		use: 'Shows the shares of a hierarchy as rings, with the top level on the inside.',
		fields: { field: 'Each level becomes a ring.' },
		options: {
			levels: 'The number of rings to draw.',
			limit: 'The maximum number of arcs inside each arc. The rest are grouped into "Other".'
		},
		example: { type: 'sunburst', field: 'kind' }
	},
	pack: {
		title: 'Bubbles',
		use: 'Shows the most common values of a category or list as bubbles. Use bars if readers need to compare exact values.',
		fields: { field: 'Each value becomes a bubble.' },
		options: { limit: 'The maximum number of bubbles.' },
		example: { type: 'pack', field: 'labels' }
	},
	network: {
		title: 'Network',
		use: 'Shows which values of a list appear together, as circles that are linked by lines.',
		fields: { field: 'Each value of the list becomes a circle.' },
		options: {
			links: 'How many links each value gets, starting with the values it appears with most often.',
			limit: 'The maximum number of circles.'
		},
		example: { type: 'network', field: 'labels' }
	},
	map: {
		title: 'World map',
		use: 'Shows countries on a zoomable map. It recognizes English names and two-letter codes.',
		fields: { field: 'The country names or codes.' },
		options: {
			show: 'Use bubbles for amounts and fill for averages.',
			hasZoom: 'Shows zoom buttons, and lets readers pinch and drag the map.'
		},
		example: { type: 'map', field: 'countries' }
	},
	dotmap: {
		title: 'Dot map',
		use: 'Shows places on a zoomable map of the countries, with one dot per row. Large datasets are sampled evenly, and zooming in shows more of the rows.',
		fields: {
			latitude: 'The degrees north, from -90 to 90.',
			longitude: 'The degrees east, from -180 to 180.'
		},
		options: {
			limit: 'The maximum number of dots.',
			name: 'The field to use as the tooltip title. Defaults to the first text field.'
		},
		example: { type: 'dotmap', latitude: 'latitude', longitude: 'longitude' }
	},
	sankey: {
		title: 'Flow',
		use: 'Shows how two categories relate, with bands between their values.',
		fields: { from: 'The left side.', to: 'The right side.' },
		options: {
			limit: 'The maximum number of values on each side. The rest are grouped into "Other".'
		},
		example: { type: 'sankey', from: 'kind.1', to: 'grade' }
	},
	mosaic: {
		title: 'Mosaic',
		use: 'Compares shares across groups of different sizes.',
		fields: { x: 'Each value becomes a column.', y: 'The category that splits each column.' },
		options: { limit: 'The maximum number of columns. The rest are grouped into "Other".' },
		example: { type: 'mosaic', x: 'kind.1', y: 'grade' }
	},
	scatter: {
		title: 'Scatter',
		use: 'Plots two numbers against each other, with one dot per row. Large datasets are sampled evenly.',
		fields: { x: 'The x axis.', y: 'The y axis.' },
		options: {
			limit: 'The maximum number of dots.',
			name: 'The field to use as the tooltip title. Defaults to the first text field.'
		},
		example: { type: 'scatter', x: 'fat', y: 'kcal' }
	},
	parallel: {
		title: 'Parallel coordinates',
		use: 'Compares several numbers at once, with one line per row that crosses an axis for each number. Drag along one or more axes to filter. Large datasets are sampled evenly.',
		fields: {},
		options: {
			fields:
				'The axes, from left to right: numbers, dates or ordered categories. Defaults to the first six number fields.',
			limit: 'The maximum number of lines.',
			name: 'The field to use as the tooltip title. Defaults to the first text field.'
		},
		example: { type: 'parallel', fields: ['kcal', 'fat', 'sugar', 'protein'] }
	},
	table: {
		title: 'Table',
		use: 'Lists the filtered rows. You can sort by any column, click a value to filter by it, and export the rows as CSV.',
		fields: {},
		options: {
			columns: 'The columns to show, in order. Defaults to all fields.',
			sort: 'The field to sort by. Add a minus sign to sort from high to low, as in "-price".'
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
		'The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart.',
	sum: 'Sums this number field instead of counting rows.',
	average: 'Averages this number field instead of counting rows.'
};

/** Settings that work on every chart. */
export const CARD = {
	title: 'The card title. Defaults to the field label.',
	about: 'The text behind the info button. Every chart type has a default.',
	icon: 'The icon next to the title.',
	width: 'The width of the card, out of 12 columns. By default, cards stretch to fill each row.',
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
		about:
			'Overrides the detected field types: { price: "number" }. Set a field to false to leave it out.'
	},
	charts: {
		type: 'array',
		about: 'The charts, in order. If you leave it out, the board chooses charts for your data.'
	},
	color: { type: 'field', about: 'The category that colors all charts.' },
	title: { type: 'string', about: 'The page title.' },
	subtitle: { type: 'string', about: 'A line of text below the title.' },
	rows: { type: 'string', about: 'What the rows are called, in the plural: "orders".' },
	theme: {
		type: 'theme',
		about:
			'Leave it out for the default, the light theme "clean". Otherwise one of {themes}, or an object that customizes one: { base: "paper", accent: "#00f" }.'
	},
	themes: { type: 'boolean', about: 'Shows a theme switcher.' },
	filters: { type: 'object', about: 'The initial filters: { grade: ["A"], kcal: [100, 300] }.' },
	hasBar: {
		type: 'boolean',
		about:
			'Shows the bar with the row count and active filters. Set it to false when you embed charts in an existing page.'
	},
	hasSpeed: { type: 'boolean', about: 'Shows how long the last filter took.' }
};

/**
 * The settings that `fields` accepts. `for` lists the field types that a setting applies to. Without it, the
 * setting applies to all.
 */
export const FIELDS = {
	type: {
		type: 'string',
		values: ['number', 'date', 'category', 'list', 'text', 'tree'],
		about: 'The field type. Set it when the detected type is wrong.'
	},
	label: { type: 'string', about: 'The name shown to readers.' },
	from: {
		type: 'string or function',
		about:
			'The source column, if it has a different name than the field, or a function that calculates the value: `(row) => row.price * row.quantity`.'
	},
	order: {
		for: ['category'],
		type: 'array',
		about:
			'The values in order: `["low", "mid", "high"]`. Charts sort and color the values in this order.'
	},
	labels: {
		for: ['category', 'list'],
		type: 'object',
		about: 'Display names for values: `{ de: "Germany" }`.'
	},
	colors: {
		for: ['category', 'tree'],
		type: 'object',
		about: 'The color of each value, as an object or as a list in value order.'
	},
	icons: {
		for: ['tree', 'category'],
		type: 'object',
		about: 'The icon of each value, used in treemap titles.'
	},
	separator: {
		for: ['list'],
		type: 'string',
		about: 'The character between items. By default it is detected, with a comma as the fallback.'
	},
	levels: {
		for: ['tree'],
		type: 'array',
		about:
			'The columns that form the hierarchy, from the top level down: `["continent", "country", "city"]`.'
	},
	bins: {
		for: ['number'],
		type: 'number or array',
		about: 'The approximate number of bins, or a list of bin edges.'
	},
	scale: {
		for: ['number'],
		type: 'string',
		values: ['linear', 'log'],
		about: 'The scale of the bins. By default, very skewed numbers use a log scale.'
	},
	domain: {
		for: ['number'],
		type: 'array',
		about:
			'The minimum and maximum of the axis. Values outside this range are counted in the first or last bin.'
	},
	prefix: { for: ['number'], type: 'string', about: 'Text before the number, such as `"$"`.' },
	suffix: { for: ['number'], type: 'string', about: 'Text after the number, such as `" kg"`.' },
	format: { for: ['number'], type: 'string', about: 'A d3-format specifier, such as `",.2f"`.' },
	step: {
		for: ['date'],
		type: 'string',
		values: ['hour', '6 hours', 'day', 'week', 'month', 'quarter', 'year'],
		about: 'The length of each time step. By default it depends on the date range.'
	},
	link: {
		for: ['text'],
		type: 'string',
		about:
			'Links the text in the table to a URL. `"https://example.com/{id}"` inserts the `id` field of the row, and `"{value}"` inserts the text itself.'
	}
};

/** The look of each theme, and when to use it. */
export const LOOKS = {
	clean:
		'White, with a green accent. This is the default, and the right choice unless someone asked for another look.',
	midnight:
		'Dark gray, with the colors of `clean`. Use it if someone asked for a dark page, or if the page around the board is always dark.',
	paper: 'Warm paper tones and a serif font.',
	candy: 'Yellow and pink, with thick outlines.',
	swiss: 'Black, white and red, with square corners.'
};

/** The keys of a theme. */
export const THEME = {
	base: 'The theme to start from. The other keys override it.',
	page: 'The page background.',
	panel: 'The card background.',
	raised: 'The background of buttons and empty bars.',
	line: 'The color of thin lines.',
	ink: 'The text color.',
	muted: 'The color of secondary text.',
	accent:
		'The color of buttons, of marks without a color field, and of the border around a card with an active filter.',
	onAccent: 'The color of text on top of the accent color.',
	accentSoft: 'The background of icons and filter labels. Defaults to a light tint of the accent.',
	palette: 'The colors for unordered values, as a list.',
	scale: 'The colors for ordered values, as a list from first to last.',
	other: 'The color of the "Other" group.',
	missing: 'The color of rows without a value. Defaults to the color of "Other".',
	land: 'The color of countries on the map.',
	font: 'A CSS font family. Your page has to load the font.',
	headingFont: 'The font for titles.',
	headingWeight: 'The font weight of titles, from 400 to 900.',
	radius: 'The corner radius in pixels.',
	border: 'The width of the card border in pixels.',
	topRule: 'The width of the line at the top of a card in pixels.',
	frame: 'The color of the card border.',
	shadow: 'A CSS box shadow for cards.',
	isDark: 'Set to true for dark themes.',
	label: 'The name shown in the theme switcher.'
};
