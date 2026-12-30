// Made by scripts/make-docs.js. Change the lists in library/ instead.
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-object-type */

export type ThemeName = 'clean' | 'midnight' | 'paper' | 'candy' | 'swiss';
export type IconName =
	| 'activity'
	| 'alert'
	| 'apple'
	| 'area'
	| 'bars'
	| 'beef'
	| 'boxes'
	| 'briefcase'
	| 'building'
	| 'calendar'
	| 'candy'
	| 'car'
	| 'cart'
	| 'check'
	| 'clock'
	| 'columns'
	| 'cookie'
	| 'croissant'
	| 'donut'
	| 'drink'
	| 'drop'
	| 'factory'
	| 'film'
	| 'fish'
	| 'flame'
	| 'flow'
	| 'gauge'
	| 'globe'
	| 'grid'
	| 'hash'
	| 'heart'
	| 'home'
	| 'info'
	| 'layout'
	| 'leaf'
	| 'line'
	| 'list'
	| 'map'
	| 'milk'
	| 'minus'
	| 'money'
	| 'mountain'
	| 'music'
	| 'package'
	| 'palette'
	| 'percent'
	| 'pin'
	| 'pizza'
	| 'plane'
	| 'plus'
	| 'popcorn'
	| 'range'
	| 'salad'
	| 'save'
	| 'scatter'
	| 'search'
	| 'sparkles'
	| 'star'
	| 'sun'
	| 'swap'
	| 'table'
	| 'tag'
	| 'thermometer'
	| 'trophy'
	| 'truck'
	| 'user'
	| 'users'
	| 'utensils'
	| 'waves'
	| 'wheat'
	| 'wine'
	| 'x'
	| 'zap';
export type FieldType = 'number' | 'date' | 'category' | 'list' | 'text' | 'tree';
/** What a chart can accept. */
export type Kind = 'number' | 'date' | 'ordered' | 'category' | 'list' | 'tree' | 'text';

export interface ThemeOptions {
	/** The theme to start from. The other keys change it. */
	base?: ThemeName;
	/** The background of the page. */
	page?: string;
	/** The background of the cards. */
	panel?: string;
	/** The background of buttons and empty bars. */
	raised?: string;
	/** The color of thin lines. */
	line?: string;
	/** The text color. */
	ink?: string;
	/** The color of secondary text. */
	muted?: string;
	/** The color of buttons, of charts without a color field, and of the border of a card with a filter. */
	accent?: string;
	/** The color of text on top of the accent color. */
	onAccent?: string;
	/** The background of icons and filter labels. By default, a light shade of the accent. */
	accentSoft?: string;
	/** The colors for values without an order, as a list. */
	palette?: string[];
	/** The colors for values with an order, as a list from first to last. */
	scale?: string[];
	/** The color of the "Other" group. */
	other?: string;
	/** The color of rows without a value. By default, the color of "Other". */
	missing?: string;
	/** The color of countries on the map. */
	land?: string;
	/** A CSS font family. Your page has to load the font. */
	font?: string;
	/** The font for titles. */
	headingFont?: string;
	/** The font weight of titles, from 400 to 900. */
	headingWeight?: number;
	/** The radius of the corners in pixels. */
	radius?: number;
	/** The width of the border of a card in pixels. */
	border?: number;
	/** The width of the line at the top of a card in pixels. */
	topRule?: number;
	/** The color of the border of a card. */
	frame?: string;
	/** The CSS box shadow of a card. */
	shadow?: string;
	/** Set it to true for a dark theme. */
	isDark?: boolean;
	/** The name on the button of the theme. */
	label?: string;
}
export type Theme = ThemeName | ThemeOptions;

export interface FieldOptions {
	/** The field type. Set it if the detected type is wrong. */
	type?: 'number' | 'date' | 'category' | 'list' | 'text' | 'tree';
	/** The name that readers see. */
	label?: string;
	/** The column with the data, if its name is different. Or a function that calculates the value: `(row) => row.price * row.quantity`. */
	from?: string | ((row: Record<string, any>) => unknown);
	/** The values in order: `["low", "mid", "high"]`. Charts sort and color them in this order. */
	order?: Array<string | number | boolean>;
	/** The names that readers see for the values: `{ de: "Germany" }`. */
	labels?: Record<string, string>;
	/** The color of each value, as an object or as a list in the order of the values. */
	colors?: Record<string, string> | string[];
	/** The icon of each value. Bars, donuts and treemaps show it. */
	icons?: Record<string, IconName>;
	/** The character between the items. The library detects `|` and `;`. Otherwise it uses a comma. */
	separator?: string;
	/** The columns of the hierarchy, from the top level down: `["continent", "country", "city"]`. */
	levels?: string[];
	/** The approximate number of bins, or a list of their edges. */
	bins?: number | number[];
	/** The scale of the bins. By default, a number gets a log scale if its largest values are far above the median. */
	scale?: 'linear' | 'log';
	/** The minimum and the maximum of the axis. The first and the last bin also count the values outside. */
	domain?: [number, number];
	/** Text before the number, such as `"$"`. */
	prefix?: string;
	/** Text after the number, such as `" kg"`. */
	suffix?: string;
	/** A d3-format specifier, such as `",.2f"`. */
	format?: string;
	/** The length of each step of time. By default, it depends on the first and the last date. */
	step?: 'hour' | '6 hours' | 'day' | 'week' | 'month' | 'quarter' | 'year';
	/** Makes the text in the table a link. `"https://example.com/{id}"` gets the `id` field of the row, and `"{value}"` gets the text. */
	link?: string;
}

/** The URL or content of a file, an array of row objects, or an object of column arrays. */
export type Data =
	string | object[] | Record<string, ArrayLike<unknown>> | Uint8Array | ArrayBuffer;
/**
 * A value, a list of values, or [from, to] for numbers and dates. In [from, to], null is an open end.
 * For lists, { all: [...] } keeps the rows that have every value.
 */
export type FilterValue =
	| string
	| number
	| boolean
	| null
	| Array<string | number | boolean | Date | null>
	| { all: Array<string | number | boolean | null> };
export type Filters = Record<string, FilterValue>;

export interface CardOptions {
	/** The title of the card. By default, it comes from the labels of the fields. */
	title?: string;
	/** The text behind the info button. Every chart type has a default. */
	about?: string;
	/** The icon next to the title. */
	icon?: IconName;
	/** The width of the card in columns, out of 12. By default, cards stretch to fill each row. */
	width?: number;
	/** The minimum height of the chart, in pixels. */
	height?: number;
}

/** Shows one number for the filtered rows: a count, sum, average, median, minimum or maximum. */
export interface NumberChart extends CardOptions {
	type: 'number';
	/** The name of a number field. The field to measure. Without it, the chart counts rows. */
	field?: string;
	/** The number to show. */
	show?: 'count' | 'sum' | 'average' | 'median' | 'min' | 'max';
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
}

/** Shows how a category splits into parts. Use it for up to eight values. */
export interface DonutChart extends CardOptions {
	type: 'donut';
	/** The name of a category field. Each value becomes a slice. */
	field: string;
	/** The most slices to show. "Other" has the remaining values. */
	limit?: number;
	/** Shows the names and values next to the chart. */
	hasLegend?: boolean;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Shows the shares of a category as seats in a half circle, like an election result. */
export interface ParliamentChart extends CardOptions {
	type: 'parliament';
	/** The name of a category field. Each value becomes a group of seats. */
	field: string;
	/** The number of seats. Every seat is the same share of the rows. */
	seats?: number;
	/** The most groups to show. "Other" has the remaining values. */
	limit?: number;
	/** Shows the names and values next to the chart. */
	hasLegend?: boolean;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Ranks the values of a category or list. With more than 10 values, readers get a search box. It works with thousands of values. */
export interface BarsChart extends CardOptions {
	type: 'bars';
	/** The name of a category or a list field. Each value becomes a row. */
	field: string;
	/** The most rows to show. By default, the chart shows all of up to 10 values. With more values, it shows as many as fit. */
	limit?: number;
	/** Shows a search box. By default, it appears if the field has more than 10 values. */
	search?: boolean;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
	/** Shows the average of this number field. By default, the chart counts rows. */
	average?: string;
}

/** Compares the values of a category or list as columns, split by color. If there are many values or long names, use bars. */
export interface ColumnsChart extends CardOptions {
	type: 'columns';
	/** The name of a category or a list field. Each value becomes a column. */
	field: string;
	/** Makes every column 100% high, so that readers can compare shares. */
	share?: boolean;
	/** Places the colors next to each other. By default, they are on top of each other. */
	isGrouped?: boolean;
	/** The most columns to show. A narrow chart shows fewer. */
	limit?: number;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
	/** Shows the average of this number field. By default, the chart counts rows. */
	average?: string;
}

/** Shows how many rows have each value of a number, a date or an ordered category. */
export interface HistogramChart extends CardOptions {
	type: 'histogram';
	/** The name of a number, a date or an ordered category field. The x axis. */
	field: string;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
	/** Shows the average of this number field. By default, the chart counts rows. */
	average?: string;
}

/** Shows how totals change over time or along a number, split by color. */
export interface AreaChart extends CardOptions {
	type: 'area';
	/** The name of a number, a date or an ordered category field. The x axis, usually a date. */
	field: string;
	/** Makes every point 100% high, so that the colors show shares. */
	share?: boolean;
	/** Starts with a log scale, which makes low points visible next to high ones. The "Log scale" button turns it on and off. */
	log?: boolean;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
	/** Shows the average of this number field. By default, the chart counts rows. */
	average?: string;
}

/** Shows how the mix of a category changes over time or along a number. Readers see the shape well, but not the exact values. */
export interface StreamChart extends CardOptions {
	type: 'stream';
	/** The name of a number, a date or an ordered category field. The x axis, usually a date. */
	field: string;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Compares the values of a category over time or along a number, with a line for each value. */
export interface LinesChart extends CardOptions {
	type: 'lines';
	/** The name of a number, a date or an ordered category field. The x axis, usually a date. */
	field: string;
	/** Shows each value as a share of the total at that point. */
	share?: boolean;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Compares the distribution of a number between categories, with a small hill for each one. */
export interface RidgelineChart extends CardOptions {
	type: 'ridgeline';
	/** The name of a number, a date or an ordered category field. The x axis. */
	x: string;
	/** The name of a category or a list field. Each value becomes a ridge, which is one of the hills. */
	y: string;
	/** The most ridges to show. */
	limit?: number;
}

/** Compares the median and the range of a number between categories. A box covers the middle 50% of the rows. The thin lines at its sides cover 90%. */
export interface BoxChart extends CardOptions {
	type: 'box';
	/** The name of a number field. The number to compare. */
	x: string;
	/** The name of a category or a list field. Each value becomes a box. */
	y: string;
	/** The most boxes to show. */
	limit?: number;
}

/** Shows which combinations of two fields have the most rows. It can also show the average of a third field. */
export interface HeatmapChart extends CardOptions {
	type: 'heatmap';
	/** The name of a number, a date, a category or a list field. The columns. */
	x: string;
	/** The name of a number, a date, a category or a list field. The rows. */
	y: string;
	/** The most columns and the most rows to show for a field without an order. */
	limit?: number;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
	/** Shows the average of this number field. By default, the chart counts rows. */
	average?: string;
}

/** Shows a square for each day. Use it to find unusual days and to compare weekdays. */
export interface CalendarChart extends CardOptions {
	type: 'calendar';
	/** The name of a date field. The date. */
	field: string;
	/** The number of years to show. The last one is the last year in the data. */
	years?: number;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
	/** Shows the average of this number field. By default, the chart counts rows. */
	average?: string;
}

/** Shows values that repeat in a cycle, such as hours, weekdays or months. */
export interface RadialChart extends CardOptions {
	type: 'radial';
	/** The name of an ordered category field. For example, `added.hour`. */
	field: string;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Shows a hierarchy as boxes inside boxes, with up to three levels. */
export interface TreemapChart extends CardOptions {
	type: 'treemap';
	/** The name of a tree or a category field. A tree. A category works too, and has one level. */
	field: string;
	/** The number of levels to show. */
	levels?: number;
	/** The most boxes inside each box. "Other" has the remaining values. */
	limit?: number;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Shows a hierarchy as rings, with the main groups on the inside. */
export interface SunburstChart extends CardOptions {
	type: 'sunburst';
	/** The name of a tree or a category field. Each level becomes a ring. */
	field: string;
	/** The number of rings to show. */
	levels?: number;
	/** The most segments around each segment. "Other" has the remaining values. */
	limit?: number;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Shows the most common values of a category or list as bubbles. If readers need exact values, use bars. */
export interface PackChart extends CardOptions {
	type: 'pack';
	/** The name of a category or a list field. Each value becomes a bubble. */
	field: string;
	/** The most bubbles to show. */
	limit?: number;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Shows which values of a list appear together, as circles with lines between them. */
export interface NetworkChart extends CardOptions {
	type: 'network';
	/** The name of a list field. Each value of the list becomes a circle. */
	field: string;
	/** The number of lines for each value. They go to the values that it appears with most often. */
	links?: number;
	/** The most circles to show. */
	limit?: number;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
}

/** Shows countries on a map. It knows their English names and two-letter codes. */
export interface MapChart extends CardOptions {
	type: 'map';
	/** The name of a category or a list field. The country names or codes. */
	field: string;
	/** Use bubbles for amounts, and fill for averages. */
	show?: 'bubbles' | 'fill';
	/** Shows zoom buttons, and lets readers zoom with two fingers and drag the map. */
	hasZoom?: boolean;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
	/** Shows the average of this number field. By default, the chart counts rows. */
	average?: string;
}

/** Shows places on a map, with a dot for each row. A large dataset shows an even sample of its rows. Zoom in to see more of them. */
export interface DotmapChart extends CardOptions {
	type: 'dotmap';
	/** The name of a number field. The degrees north, from -90 to 90. */
	latitude: string;
	/** The name of a number field. The degrees east, from -180 to 180. */
	longitude: string;
	/** The most dots to show. */
	limit?: number;
	/** The field for the title of the tooltip. By default, the first text field. */
	name?: string;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
}

/** Shows how many rows two categories share, as bands between their values. */
export interface SankeyChart extends CardOptions {
	type: 'sankey';
	/** The name of a category field. The left side. */
	from: string;
	/** The name of a category field. The right side. */
	to: string;
	/** The most values on each side. "Other" has the remaining values. */
	limit?: number;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Compares shares in groups of different sizes. A wider column has more rows. */
export interface MosaicChart extends CardOptions {
	type: 'mosaic';
	/** The name of a category field. Each value becomes a column. */
	x: string;
	/** The name of a category field. The category that splits each column. */
	y: string;
	/** The most columns to show. "Other" has the remaining values. */
	limit?: number;
	/** Adds up this number field. By default, the chart counts rows. */
	sum?: string;
}

/** Compares two numbers, with a dot for each row. A large dataset shows an even sample of its rows. */
export interface ScatterChart extends CardOptions {
	type: 'scatter';
	/** The name of a number field. The x axis. */
	x: string;
	/** The name of a number field. The y axis. */
	y: string;
	/** The most dots to show. */
	limit?: number;
	/** The field for the title of the tooltip. By default, the first text field. */
	name?: string;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
}

/** Compares several numbers. Each number has an axis, and each row is a line across all of them. A large dataset shows an even sample of its rows. */
export interface ParallelChart extends CardOptions {
	type: 'parallel';
	/** The axes, from left to right: numbers, dates or ordered categories. By default, the first six numbers. */
	fields?: string[];
	/** The most lines to show. */
	limit?: number;
	/** The field for the title of the tooltip. By default, the first text field. */
	name?: string;
	/** The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. */
	color?: string | null;
}

/** Lists the filtered rows. Readers can sort by a column, click a value to filter by it, and save the rows as CSV. */
export interface TableChart extends CardOptions {
	type: 'table';
	/** The columns to show, in order. By default, all fields. */
	columns?: string[];
	/** The field to sort by. A minus sign sorts from high to low, as in "-price". */
	sort?: string;
}

/**
 * Chart types added with `addChartType`. Declare yours here so that configs can use them:
 * declare module 'crossfilter-charts' { interface OwnCharts { waffle: { type: 'waffle'; field: string } } }
 */
export interface OwnCharts {}

export type ChartConfig =
	| OwnCharts[keyof OwnCharts]
	| NumberChart
	| DonutChart
	| ParliamentChart
	| BarsChart
	| ColumnsChart
	| HistogramChart
	| AreaChart
	| StreamChart
	| LinesChart
	| RidgelineChart
	| BoxChart
	| HeatmapChart
	| CalendarChart
	| RadialChart
	| TreemapChart
	| SunburstChart
	| PackChart
	| NetworkChart
	| MapChart
	| DotmapChart
	| SankeyChart
	| MosaicChart
	| ScatterChart
	| ParallelChart
	| TableChart;

export interface BoardConfig {
	/** An array of row objects, an object of column arrays, or the URL of a CSV, TSV, JSON or packed file. */
	data: Data | Store;
	/** Changes the detected field types: { price: "number" }. A field with false is left out. */
	fields?: Record<string, false | FieldType | FieldOptions>;
	/** The charts, in order. Without it, the board chooses charts for your data. */
	charts?: ChartConfig[];
	/** The category that sets the colors of all charts. */
	color?: string | null;
	/** The page title. */
	title?: string;
	/** A line of text below the title. Most pages do not need it. */
	subtitle?: string;
	/** What the rows are, in the plural: "orders". */
	rows?: string;
	/** The default is the light theme "clean". You can set one of clean, midnight, paper, candy, swiss, or an object that changes one: { base: "paper", accent: "#00f" }. */
	theme?: Theme;
	/** Shows buttons for the themes. */
	themes?: boolean;
	/** The filters at the start: { grade: ["A"], kcal: [100, 300] }. */
	filters?: Filters;
	/** Shows the bar with the number of rows and the active filters. Set it to false for charts inside an existing page. */
	hasBar?: boolean;
	/** Shows how long the last filter took. */
	hasSpeed?: boolean;
}

export interface Part {
	name: string;
	color: string;
	value: number;
}

export interface Item {
	id: string | number;
	name: string;
	/** The number of rows, or the sum or average if the config has one. */
	value: number;
	count: number;
	/** The item's part of the total, from 0 to 1. */
	share: number;
	color: string;
	/** False if the chart's own filter excludes the item. */
	isOn: boolean;
	/** The value split by the color field. */
	parts: Part[];
	/** The names of both values, for pairs of values. */
	names?: [string, string];
	from?: number | Date;
	to?: number | Date;
	level?: number;
	parent?: string | null;
}

/** What a linked chart receives when it is connected, and after every change. */
export interface LinkContext {
	items: Item[];
	/** The names of the counted fields, for `filter`. */
	fields: string[];
	total: number;
	passing: number;
	theme: ThemeOptions;
	/** True while the reader is dragging. */
	isLive: boolean;
	/** Whether to animate this change. False during a drag and for readers who prefer reduced motion. */
	isMoving: boolean;
	format(value: number): string;
	rows(limit?: number): Promise<Array<Record<string, unknown>>>;
	/** Filters by an item, or removes that filter if it is already set. Null clears the filter. */
	pick(item: Item | null): void;
	filter(name: string, value: FilterValue): void;
}

export interface DrawContext extends LinkContext {
	/** An element for your chart. It is kept between draws. */
	element: HTMLDivElement;
	width: number;
	height: number;
	/** The values of the chart type's options. */
	settings: Record<string, any>;
	/** Kept between draws. Use it to store the chart instance of another library. */
	state: Record<string, any>;
	tip(event: MouseEvent, item: Item | null): void;
}

export interface ChartTypeDefinition {
	draw?(context: DrawContext): void;
	destroy?(context: { state: Record<string, any> }): void;
	/** A class that extends Chart, as an alternative to `draw`. */
	Chart?: new () => unknown;
	fields?: Record<string, { accepts?: Kind[]; isOptional?: boolean; about?: string }>;
	options?: Record<string, { type?: string; default?: unknown; values?: string[]; about?: string }>;
	/** Counts which values of a list appear together. `items` then has one entry for each pair of values. */
	hasPairs?: boolean;
	shared?: Array<'color' | 'sum' | 'average'>;
	title?: string;
	icon?: IconName;
	width?: number;
	height?: number;
	use?: string;
	about?: string;
	heading?: string;
}

export interface Link {
	pick(item: Item | null): void;
	filter(name: string, value: FilterValue): void;
	stop(): void;
}
export interface LinkSettings {
	color?: string;
	sum?: string;
	average?: string;
	limit?: number;
	levels?: number;
}
export type RowTest = (get: (field: string) => any) => boolean;

export interface Report {
	rows: number;
	passing: number;
	filters: Filters;
	lastFilterMs: number;
	theme: string;
	fields: Array<{
		name: string;
		type: FieldType;
		label: string;
		values?: number;
		first?: string[];
	}>;
	charts: Array<{
		type: string;
		title: string;
		fact: string;
		width: number;
		height: number;
		marks: number;
	}>;
}

export interface Board {
	store: Store;
	filter(name: string, value: FilterValue): this;
	filterRows(name: string, test: RowTest | null): Promise<this>;
	filters(): Filters;
	clear(): this;
	rows(limit?: number): Promise<Array<Record<string, unknown>>>;
	csv(limit?: number): Promise<string>;
	onChange(listener: (board: Board) => void): () => void;
	link(
		fields: string | string[],
		listener: (context: LinkContext) => void,
		settings?: LinkSettings
	): Link;
	theme(): ThemeOptions;
	theme(theme: Theme): this;
	report(): Report;
	destroy(): void;
}

/** Holds the rows, the filters and the counts. Several boards can share a store. */
export class Store {
	readonly count: number;
	readonly passing: number;
	filterRows(name: string, test: RowTest | null): Promise<this>;
	clear(names?: string[]): this;
	onChange(listener: (store: Store) => void): () => void;
}

export function crossfilterCharts(container: string | Element, config: BoardConfig): Promise<Board>;
export default crossfilterCharts;
export function loadStore(
	data: Data | Store,
	options?: {
		fields?: BoardConfig['fields'];
		onProgress?: (share: number) => void;
		/** Runs after each field of a packed file. The page can react to the reader while it waits. */
		pause?: () => Promise<void> | void;
	}
): Promise<Store>;
export function packStore(
	store: Store,
	options?: { name?: string; later?: string[] }
): Promise<Array<{ name: string; bytes: Uint8Array }>>;
/** Checks a config and returns a list of error messages. */
export function checkConfig(config: BoardConfig, store: Store): Promise<string[]>;
/** Adds a custom chart type. */
export function addChartType(name: string, definition: ChartTypeDefinition): void;
/** Connects a chart to a store, without a board. */
export function linkTo(
	store: Store,
	fields: string | string[],
	listener: (context: LinkContext) => void,
	settings?: LinkSettings & { theme?: ThemeOptions }
): Link;
export const THEMES: Record<ThemeName, ThemeOptions>;
/** Sets the colors and fonts of a theme as CSS variables on an element. Your page can use them to match the charts. */
export function applyTheme(element: HTMLElement, theme: ThemeOptions): void;
export function themeOf(theme?: Theme): ThemeOptions;

/** The base class of all charts. `crossfilter-charts/charts` has the classes of the built-in types. */
export class Chart {
	constructor(attributes?: Record<string, unknown>);
	render(): this;
	destroy(): void;
	[setting: string]: any;
}
