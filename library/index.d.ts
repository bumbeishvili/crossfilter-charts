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
	/** The theme to start from. The other keys override it. */
	base?: ThemeName;
	/** The page background. */
	page?: string;
	/** The card background. */
	panel?: string;
	/** The background of buttons and empty bars. */
	raised?: string;
	/** The color of thin lines. */
	line?: string;
	/** The text color. */
	ink?: string;
	/** The color of secondary text. */
	muted?: string;
	/** The color of buttons, of marks without a color field, and of the border around a card with an active filter. */
	accent?: string;
	/** The color of text on top of the accent color. */
	onAccent?: string;
	/** The background of icons and filter labels. Defaults to a light tint of the accent. */
	accentSoft?: string;
	/** The colors for unordered values, as a list. */
	palette?: string[];
	/** The colors for ordered values, as a list from first to last. */
	scale?: string[];
	/** The color of the "Other" group. */
	other?: string;
	/** The color of rows without a value. Defaults to the color of "Other". */
	missing?: string;
	/** The color of countries on the map. */
	land?: string;
	/** A CSS font family. Your page has to load the font. */
	font?: string;
	/** The font for titles. */
	headingFont?: string;
	/** The font weight of titles, from 400 to 900. */
	headingWeight?: number;
	/** The corner radius in pixels. */
	radius?: number;
	/** The width of the card border in pixels. */
	border?: number;
	/** The width of the line at the top of a card in pixels. */
	topRule?: number;
	/** The color of the card border. */
	frame?: string;
	/** A CSS box shadow for cards. */
	shadow?: string;
	/** Set to true for dark themes. */
	isDark?: boolean;
	/** The name shown in the theme switcher. */
	label?: string;
}
export type Theme = ThemeName | ThemeOptions;

export interface FieldOptions {
	/** The field type. Set it when the detected type is wrong. */
	type?: 'number' | 'date' | 'category' | 'list' | 'text' | 'tree';
	/** The name shown to readers. */
	label?: string;
	/** The source column, if it has a different name than the field, or a function that calculates the value: `(row) => row.price * row.quantity`. */
	from?: string | ((row: Record<string, any>) => unknown);
	/** The values in order: `["low", "mid", "high"]`. Charts sort and color the values in this order. */
	order?: Array<string | number | boolean>;
	/** Display names for values: `{ de: "Germany" }`. */
	labels?: Record<string, string>;
	/** The color of each value, as an object or as a list in value order. */
	colors?: Record<string, string> | string[];
	/** The icon of each value, used in treemap titles. */
	icons?: Record<string, IconName>;
	/** The character between items. By default it is detected, with a comma as the fallback. */
	separator?: string;
	/** The columns that form the hierarchy, from the top level down: `["continent", "country", "city"]`. */
	levels?: string[];
	/** The approximate number of bins, or a list of bin edges. */
	bins?: number | number[];
	/** The scale of the bins. By default, very skewed numbers use a log scale. */
	scale?: 'linear' | 'log';
	/** The minimum and maximum of the axis. Values outside this range are counted in the first or last bin. */
	domain?: [number, number];
	/** Text before the number, such as `"$"`. */
	prefix?: string;
	/** Text after the number, such as `" kg"`. */
	suffix?: string;
	/** A d3-format specifier, such as `",.2f"`. */
	format?: string;
	/** The length of each time step. By default it depends on the date range. */
	step?: 'hour' | '6 hours' | 'day' | 'week' | 'month' | 'quarter' | 'year';
	/** Links the text in the table to a URL. `"https://example.com/{id}"` inserts the `id` field of the row, and `"{value}"` inserts the text itself. */
	link?: string;
}

/** The URL or content of a file, an array of row objects, or an object of column arrays. */
export type Data =
	string | object[] | Record<string, ArrayLike<unknown>> | Uint8Array | ArrayBuffer;
/**
 * A value, a list of values, or [from, to] for numbers and dates, with null for an open end.
 * For lists, { all: [...] } keeps only the rows that have every value.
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
	/** The card title. Defaults to the field label. */
	title?: string;
	/** The text behind the info button. Every chart type has a default. */
	about?: string;
	/** The icon next to the title. */
	icon?: IconName;
	/** The width of the card, out of 12 columns. By default, cards stretch to fill each row. */
	width?: number;
	/** The minimum height of the chart, in pixels. */
	height?: number;
}

/** Shows a single number for the filtered rows: a count, sum, average, median, minimum or maximum. */
export interface NumberChart extends CardOptions {
	type: 'number';
	/** The name of a number field. The field to measure. Leave it out to count rows. */
	field?: string;
	/** The statistic to show. */
	show?: 'count' | 'sum' | 'average' | 'median' | 'min' | 'max';
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
}

/** Shows how a category splits into parts. It works best with eight values or fewer. */
export interface DonutChart extends CardOptions {
	type: 'donut';
	/** The name of a category field. Each value becomes a slice. */
	field: string;
	/** The maximum number of slices. The rest are grouped into "Other". */
	limit?: number;
	/** Writes the names and values next to the shape. */
	hasLegend?: boolean;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Shows the shares of a category as seats in a half circle, the way election results are often shown. */
export interface ParliamentChart extends CardOptions {
	type: 'parliament';
	/** The name of a category field. Each value becomes a group of seats. */
	field: string;
	/** The number of seats. Every seat stands for the same share of the rows. */
	seats?: number;
	/** The maximum number of groups. The rest are grouped into "Other". */
	limit?: number;
	/** Writes the names and values next to the shape. */
	hasLegend?: boolean;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Ranks the values of a category or list. It shows up to 10 values at once, and adds a search box when there are more. It handles thousands of values. */
export interface BarsChart extends CardOptions {
	type: 'bars';
	/** The name of a category or a list field. Each value becomes a row. */
	field: string;
	/** The maximum number of rows. By default, all of them if there are up to 10, and otherwise as many as fit. */
	limit?: number;
	/** Shows a search box. By default, it appears when the field has more than 10 values. */
	search?: boolean;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
	/** Averages this number field instead of counting rows. */
	average?: string;
}

/** Compares the values of a category or list as columns, stacked by color. Use bars if there are many values or the names are long. */
export interface ColumnsChart extends CardOptions {
	type: 'columns';
	/** The name of a category or a list field. Each value becomes a column. */
	field: string;
	/** Stretches every column to 100% to compare shares. */
	share?: boolean;
	/** Places the colors side by side instead of on top of each other. */
	isGrouped?: boolean;
	/** The maximum number of columns. A narrow chart shows fewer. */
	limit?: number;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
	/** Averages this number field instead of counting rows. */
	average?: string;
}

/** Shows the distribution of a number, or counts rows by date or ordered category. */
export interface HistogramChart extends CardOptions {
	type: 'histogram';
	/** The name of a number, a date or an ordered category field. The x axis. */
	field: string;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
	/** Averages this number field instead of counting rows. */
	average?: string;
}

/** Shows how totals change over time or across a number range, stacked by color. */
export interface AreaChart extends CardOptions {
	type: 'area';
	/** The name of a number, a date or an ordered category field. The x axis, usually a date. */
	field: string;
	/** Stacks every point to 100% to show shares. */
	share?: boolean;
	/** Starts with a logarithmic scale, which makes low points visible next to high ones. Readers can turn it on and off with the "Log scale" button. */
	log?: boolean;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
	/** Averages this number field instead of counting rows. */
	average?: string;
}

/** Shows how the mix of a category changes over time or across a number range. Use it when the overall shape matters more than exact values. */
export interface StreamChart extends CardOptions {
	type: 'stream';
	/** The name of a number, a date or an ordered category field. The x axis, usually a date. */
	field: string;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Compares the values of a category over time or across a number range, with one line per value. */
export interface LinesChart extends CardOptions {
	type: 'lines';
	/** The name of a number, a date or an ordered category field. The x axis, usually a date. */
	field: string;
	/** Shows each line as a share of the total at that point. */
	share?: boolean;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Compares the distribution of a number across categories. */
export interface RidgelineChart extends CardOptions {
	type: 'ridgeline';
	/** The name of a number, a date or an ordered category field. The x axis. */
	x: string;
	/** The name of a category or a list field. Each value becomes a ridge. */
	y: string;
	/** The maximum number of ridges. */
	limit?: number;
}

/** Compares the median and range of a number across categories. The box covers the middle 50% of the rows, and the whiskers run from the 5th to the 95th percentile. */
export interface BoxChart extends CardOptions {
	type: 'box';
	/** The name of a number field. The number to summarize. */
	x: string;
	/** The name of a category or a list field. Each value becomes a box. */
	y: string;
	/** The maximum number of boxes. */
	limit?: number;
}

/** Shows which combinations of two fields are most common, or where the average of a third field is highest. */
export interface HeatmapChart extends CardOptions {
	type: 'heatmap';
	/** The name of a number, a date, a category or a list field. The columns. */
	x: string;
	/** The name of a number, a date, a category or a list field. The rows. */
	y: string;
	/** The maximum number of columns and rows for a field without an order. */
	limit?: number;
	/** Sums this number field instead of counting rows. */
	sum?: string;
	/** Averages this number field instead of counting rows. */
	average?: string;
}

/** Shows one square for each day, so that unusual days and weekly patterns stand out. */
export interface CalendarChart extends CardOptions {
	type: 'calendar';
	/** The name of a date field. The date. */
	field: string;
	/** The number of years to show, counted back from the last one in the data. */
	years?: number;
	/** Sums this number field instead of counting rows. */
	sum?: string;
	/** Averages this number field instead of counting rows. */
	average?: string;
}

/** Shows values that repeat in a cycle, such as hours, weekdays or months. */
export interface RadialChart extends CardOptions {
	type: 'radial';
	/** The name of an ordered category field. For example, `added.hour`. */
	field: string;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Shows a hierarchy with many values, up to three levels at a time. */
export interface TreemapChart extends CardOptions {
	type: 'treemap';
	/** The name of a tree or a category field. A category is drawn as a single level. */
	field: string;
	/** The number of levels to draw. */
	levels?: number;
	/** The maximum number of boxes inside each box. The rest are grouped into "Other". */
	limit?: number;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Shows the shares of a hierarchy as rings, with the top level on the inside. */
export interface SunburstChart extends CardOptions {
	type: 'sunburst';
	/** The name of a tree or a category field. Each level becomes a ring. */
	field: string;
	/** The number of rings to draw. */
	levels?: number;
	/** The maximum number of arcs inside each arc. The rest are grouped into "Other". */
	limit?: number;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Shows the most common values of a category or list as bubbles. Use bars if readers need to compare exact values. */
export interface PackChart extends CardOptions {
	type: 'pack';
	/** The name of a category or a list field. Each value becomes a bubble. */
	field: string;
	/** The maximum number of bubbles. */
	limit?: number;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Shows which values of a list appear together, as circles that are linked by lines. */
export interface NetworkChart extends CardOptions {
	type: 'network';
	/** The name of a list field. Each value of the list becomes a circle. */
	field: string;
	/** How many links each value gets, starting with the values it appears with most often. */
	links?: number;
	/** The maximum number of circles. */
	limit?: number;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
}

/** Shows countries on a zoomable map. It recognizes English names and two-letter codes. */
export interface MapChart extends CardOptions {
	type: 'map';
	/** The name of a category or a list field. The country names or codes. */
	field: string;
	/** Use bubbles for amounts and fill for averages. */
	show?: 'bubbles' | 'fill';
	/** Shows zoom buttons, and lets readers pinch and drag the map. */
	hasZoom?: boolean;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
	/** Sums this number field instead of counting rows. */
	sum?: string;
	/** Averages this number field instead of counting rows. */
	average?: string;
}

/** Shows places on a zoomable map of the countries, with one dot per row. Large datasets are sampled evenly, and zooming in shows more of the rows. */
export interface DotmapChart extends CardOptions {
	type: 'dotmap';
	/** The name of a number field. The degrees north, from -90 to 90. */
	latitude: string;
	/** The name of a number field. The degrees east, from -180 to 180. */
	longitude: string;
	/** The maximum number of dots. */
	limit?: number;
	/** The field to use as the tooltip title. Defaults to the first text field. */
	name?: string;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
}

/** Shows how two categories relate, with bands between their values. */
export interface SankeyChart extends CardOptions {
	type: 'sankey';
	/** The name of a category field. The left side. */
	from: string;
	/** The name of a category field. The right side. */
	to: string;
	/** The maximum number of values on each side. The rest are grouped into "Other". */
	limit?: number;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Compares shares across groups of different sizes. */
export interface MosaicChart extends CardOptions {
	type: 'mosaic';
	/** The name of a category field. Each value becomes a column. */
	x: string;
	/** The name of a category field. The category that splits each column. */
	y: string;
	/** The maximum number of columns. The rest are grouped into "Other". */
	limit?: number;
	/** Sums this number field instead of counting rows. */
	sum?: string;
}

/** Plots two numbers against each other, with one dot per row. Large datasets are sampled evenly. */
export interface ScatterChart extends CardOptions {
	type: 'scatter';
	/** The name of a number field. The x axis. */
	x: string;
	/** The name of a number field. The y axis. */
	y: string;
	/** The maximum number of dots. */
	limit?: number;
	/** The field to use as the tooltip title. Defaults to the first text field. */
	name?: string;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
}

/** Compares several numbers at once, with one line per row that crosses an axis for each number. Drag along one or more axes to filter. Large datasets are sampled evenly. */
export interface ParallelChart extends CardOptions {
	type: 'parallel';
	/** The axes, from left to right: numbers, dates or ordered categories. Defaults to the first six number fields. */
	fields?: string[];
	/** The maximum number of lines. */
	limit?: number;
	/** The field to use as the tooltip title. Defaults to the first text field. */
	name?: string;
	/** The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. */
	color?: string | null;
}

/** Lists the filtered rows. You can sort by any column, click a value to filter by it, and export the rows as CSV. */
export interface TableChart extends CardOptions {
	type: 'table';
	/** The columns to show, in order. Defaults to all fields. */
	columns?: string[];
	/** The field to sort by. Add a minus sign to sort from high to low, as in "-price". */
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
	/** Overrides the detected field types: { price: "number" }. Set a field to false to leave it out. */
	fields?: Record<string, false | FieldType | FieldOptions>;
	/** The charts, in order. If you leave it out, the board chooses charts for your data. */
	charts?: ChartConfig[];
	/** The category that colors all charts. */
	color?: string | null;
	/** The page title. */
	title?: string;
	/** A line of text below the title. */
	subtitle?: string;
	/** What the rows are called, in the plural: "orders". */
	rows?: string;
	/** Leave it out for the default, the light theme "clean". Otherwise one of clean, midnight, paper, candy, swiss, or an object that customizes one: { base: "paper", accent: "#00f" }. */
	theme?: Theme;
	/** Shows a theme switcher. */
	themes?: boolean;
	/** The initial filters: { grade: ["A"], kcal: [100, 300] }. */
	filters?: Filters;
	/** Shows the bar with the row count and active filters. Set it to false when you embed charts in an existing page. */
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
	/** The number of rows, or the sum or average if the config asks for one. */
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

/** What a linked chart receives, first when it is connected and then after every change. */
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
		/** Runs after each field of a packed file, so that a page can react while it reads a large one. */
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
/** Connects a chart to a store directly, like board.link does for a board. */
export function linkTo(
	store: Store,
	fields: string | string[],
	listener: (context: LinkContext) => void,
	settings?: LinkSettings & { theme?: ThemeOptions }
): Link;
export const THEMES: Record<ThemeName, ThemeOptions>;
/** Sets the theme's colors and fonts as CSS variables on an element, so that your page can match the charts. */
export function applyTheme(element: HTMLElement, theme: ThemeOptions): void;
export function themeOf(theme?: Theme): ThemeOptions;

/** The base class of all charts. `crossfilter-charts/charts` has the classes of the built-in types. */
export class Chart {
	constructor(attributes?: Record<string, unknown>);
	render(): this;
	destroy(): void;
	[setting: string]: any;
}
