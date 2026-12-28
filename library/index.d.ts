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
	/** The theme to start from. The rest changes it. */
	base?: ThemeName;
	/** The background of the page. */
	page?: string;
	/** The background of a card. */
	panel?: string;
	/** The background of buttons, and of empty bars. */
	raised?: string;
	/** Thin lines. */
	line?: string;
	/** The text. */
	ink?: string;
	/** Text that matters less. */
	muted?: string;
	/** Marks without a colour field, buttons, and the frame of a card that filters. */
	accent?: string;
	/** Text on the accent colour. */
	onAccent?: string;
	/** Behind icons and filters. By default a pale accent. */
	accentSoft?: string;
	/** A list of colours for values without an order. */
	palette?: string[];
	/** A list of colours for values with an order, from the first to the last. */
	scale?: string[];
	/** The colour of "Other". */
	other?: string;
	/** The colour of rows without a value. By default that of "Other". */
	missing?: string;
	/** The countries of the map. */
	land?: string;
	/** A CSS font family. Load the font on your page. */
	font?: string;
	/** The font of the headings. */
	headingFont?: string;
	/** How bold the headings are: 400 to 900. */
	headingWeight?: number;
	/** How round the corners are, in pixels. */
	radius?: number;
	/** How thick the frame of a card is, in pixels. */
	border?: number;
	/** How thick the line on top of a card is, in pixels. */
	topRule?: number;
	/** The colour of the frame. */
	frame?: string;
	/** A CSS shadow for the cards. */
	shadow?: string;
	/** True for a dark theme. */
	isDark?: boolean;
	/** The name in the switch. */
	label?: string;
}
export type Theme = ThemeName | ThemeOptions;

export interface FieldOptions {
	/** The type, if the one worked out from the data is wrong. */
	type?: 'number' | 'date' | 'category' | 'list' | 'text' | 'tree';
	/** The name that readers see. */
	label?: string;
	/** The column to read, if the field has another name. */
	from?: string;
	/** The values in their order: `["low", "mid", "high"]`. Charts then keep it, and colours follow it. */
	order?: Array<string | number | boolean>;
	/** Other names for values: `{ de: "Germany" }`. */
	labels?: Record<string, string>;
	/** Fixed colours by value, or a list in the order of the values. */
	colors?: Record<string, string> | string[];
	/** Icons by value, for the headings of a treemap. */
	icons?: Record<string, IconName>;
	/** What stands between the items of a text. By default it is found, or a comma. */
	separator?: string;
	/** The columns from the outside in: `["continent", "country", "city"]`. */
	levels?: string[];
	/** About how many steps, or the edges of the steps themselves. */
	bins?: number | number[];
	/** By default log for numbers that spread over many sizes. */
	scale?: 'linear' | 'log';
	/** The lowest and the highest value of the axis. Values outside go to its ends. */
	domain?: [number, number];
	/** Stands before the number: `"$"`. */
	prefix?: string;
	/** Stands after the number: `" kg"`. */
	suffix?: string;
	/** A d3-format: `",.2f"`. */
	format?: string;
	/** The length of a step. By default it fits the time that the data covers. */
	step?: 'hour' | '6 hours' | 'day' | 'week' | 'month' | 'quarter' | 'year';
	/** Makes the text a link in the table: `"https://example.com/{id}"` takes the field `id` of the row, `"{value}"` the text itself. */
	link?: string;
}

/** The address of a file, rows, or columns. */
export type Data =
	string | object[] | Record<string, ArrayLike<unknown>> | Uint8Array | ArrayBuffer;
/** Values, or [from, to] for numbers and dates, where null leaves a side open. */
export type FilterValue =
	string | number | boolean | null | Array<string | number | boolean | Date | null>;
export type Filters = Record<string, FilterValue>;

export interface CardOptions {
	/** The heading. By default the label of the field. */
	title?: string;
	/** The text behind the info button. By default it is written for you. */
	about?: string;
	/** The icon beside the heading. */
	icon?: IconName;
	/** How many of the 12 columns the card takes. By default cards fill each row. */
	width?: number;
	/** The least height of the chart in pixels. */
	height?: number;
}

/** One headline figure that follows the filters: a count, a sum, an average or a median. */
export interface NumberChart extends CardOptions {
	type: 'number';
	/** a number. The number to measure. Not needed for a count. */
	field?: string;
	/** What is measured. */
	show?: 'count' | 'sum' | 'average' | 'median' | 'min' | 'max';
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
}

/** Shares of a whole for a category with up to about eight values. */
export interface DonutChart extends CardOptions {
	type: 'donut';
	/** a category. One slice for each of its values. */
	field: string;
	/** More values than this become "Other". */
	limit?: number;
	/** Shows the list of values. */
	hasLegend?: boolean;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** A ranking of the values of a category or a list, also with thousands of values. A long list gets a search box. */
export interface BarsChart extends CardOptions {
	type: 'bars';
	/** a category or a list. One row for each of its values. */
	field: string;
	/** The most rows. By default as many as fit. */
	limit?: number;
	/** Shows the search box. By default from 30 values. */
	search?: boolean;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
	/** Shows the average of this number field instead of counting rows. */
	average?: string;
}

/** How a number is spread, or how much there is in each step of a date or an ordered category. */
export interface HistogramChart extends CardOptions {
	type: 'histogram';
	/** a number, a date or a category with an order. What goes along the chart. */
	field: string;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
	/** Shows the average of this number field instead of counting rows. */
	average?: string;
}

/** How much there is over time or along a number, with the parts of each colour. */
export interface AreaChart extends CardOptions {
	type: 'area';
	/** a number, a date or a category with an order. What goes along the chart, usually a date. */
	field: string;
	/** Shows shares: every step is 100%. */
	share?: boolean;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
	/** Shows the average of this number field instead of counting rows. */
	average?: string;
}

/** How the mix of a category changes over time or along a number, when the shape matters more than exact values. */
export interface StreamChart extends CardOptions {
	type: 'stream';
	/** a number, a date or a category with an order. What goes along the chart, usually a date. */
	field: string;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** Compares the values of a category over time or along a number, each from the same base line. */
export interface LinesChart extends CardOptions {
	type: 'lines';
	/** a number, a date or a category with an order. What goes along the chart, usually a date. */
	field: string;
	/** Shows what share of each step a line has. */
	share?: boolean;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** Compares the shape of a spread between the values of a category. */
export interface RidgelineChart extends CardOptions {
	type: 'ridgeline';
	/** a number, a date or a category with an order. The number that is spread. */
	x: string;
	/** a category or a list. One hill for each of its values. */
	y: string;
	/** The most hills. */
	limit?: number;
}

/** Compares the middle and the spread of a number between the values of a category. */
export interface BoxChart extends CardOptions {
	type: 'box';
	/** a number. What the boxes measure. */
	x: string;
	/** a category or a list. One box for each of its values. */
	y: string;
	/** The most boxes. */
	limit?: number;
}

/** Where two fields meet most often, or where the average of a third is high. */
export interface HeatmapChart extends CardOptions {
	type: 'heatmap';
	/** a number, a date, a category or a list. The columns. */
	x: string;
	/** a number, a date, a category or a list. The rows. */
	y: string;
	/** The most columns and rows for a field without an order. */
	limit?: number;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
	/** Shows the average of this number field instead of counting rows. */
	average?: string;
}

/** Values that go round: hours of the day, weekdays, months. */
export interface RadialChart extends CardOptions {
	type: 'radial';
	/** a category with an order. A category with an order, such as `added.hour`. */
	field: string;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** A tree with many values, up to three levels at once. */
export interface TreemapChart extends CardOptions {
	type: 'treemap';
	/** a tree or a category. The tree, or a category for one level. */
	field: string;
	/** How many levels are drawn. */
	levels?: number;
	/** The most boxes in a box. The others become "Other". */
	limit?: number;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** The shares of a tree, from the middle outwards. */
export interface SunburstChart extends CardOptions {
	type: 'sunburst';
	/** a tree or a category. One ring for each of its levels. */
	field: string;
	/** How many rings are drawn. */
	levels?: number;
	/** The most arcs inside one arc. */
	limit?: number;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** A lively view of the most common values of a category or a list. For exact comparison use bars. */
export interface PackChart extends CardOptions {
	type: 'pack';
	/** a category or a list. One circle for each of its values. */
	field: string;
	/** The most circles. */
	limit?: number;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** Countries, by their English names or two-letter codes. */
export interface MapChart extends CardOptions {
	type: 'map';
	/** a category or a list. The country, or a list of countries. */
	field: string;
	/** Bubbles for amounts, or filled countries. Use fill for averages. */
	show?: 'bubbles' | 'fill';
	/** Shows the buttons that zoom, and lets the map be pinched and dragged. */
	hasZoom?: boolean;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
	/** Shows the average of this number field instead of counting rows. */
	average?: string;
}

/** How the values of one category go together with those of another. */
export interface SankeyChart extends CardOptions {
	type: 'sankey';
	/** a category. The left side. */
	from: string;
	/** a category. The right side. */
	to: string;
	/** The most values on a side. The others become "Other". */
	limit?: number;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** Shares inside groups of different size. */
export interface MosaicChart extends CardOptions {
	type: 'mosaic';
	/** a category. One column for each of its values. */
	x: string;
	/** a category. What divides the columns. */
	y: string;
	/** The most columns. The others become "Other". */
	limit?: number;
	/** Adds up this number field instead of counting rows. */
	sum?: string;
}

/** How two numbers go together, row by row. Many rows are shown by an even sample. */
export interface ScatterChart extends CardOptions {
	type: 'scatter';
	/** a number. The number along the bottom. */
	x: string;
	/** a number. The number along the side. */
	y: string;
	/** The most dots. */
	limit?: number;
	/** The field that names a dot in its tip. By default the first text field. */
	name?: string;
	/** The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. */
	color?: string | null;
}

/** The rows themselves. It scrolls through millions, sorts, filters by a press on a value, and saves as CSV. */
export interface TableChart extends CardOptions {
	type: 'table';
	/** The fields to show, in order. By default all. */
	columns?: string[];
	/** The field to sort by. A minus in front puts the largest first: "-price". */
	sort?: string;
}

/**
 * Types that `addChartType` added. To let a config use one:
 * declare module 'crossfilter-charts' { interface OwnCharts { waffle: { type: 'waffle'; field: string } } }
 */
export interface OwnCharts {}

export type ChartConfig =
	| OwnCharts[keyof OwnCharts]
	| NumberChart
	| DonutChart
	| BarsChart
	| HistogramChart
	| AreaChart
	| StreamChart
	| LinesChart
	| RidgelineChart
	| BoxChart
	| HeatmapChart
	| RadialChart
	| TreemapChart
	| SunburstChart
	| PackChart
	| MapChart
	| SankeyChart
	| MosaicChart
	| ScatterChart
	| TableChart;

export interface BoardConfig {
	/** Rows as objects, columns as arrays, or the address of a CSV, TSV, JSON or packed file. */
	data: Data | Store;
	/** Overrides the types that are worked out from the data: { price: "number" }. False leaves a column out. */
	fields?: Record<string, false | FieldType | FieldOptions>;
	/** The charts, in order. Without it the board picks some. */
	charts?: ChartConfig[];
	/** The category that colours all charts. */
	color?: string | null;
	/** The heading of the page. */
	title?: string;
	/** A line under the heading. */
	subtitle?: string;
	/** What one row is, in the plural: "foods". */
	rows?: string;
	/** One of clean, midnight, paper, candy, swiss, or an object: { base: "paper", accent: "#00f" }. */
	theme?: Theme;
	/** Shows a switch for the themes. */
	themes?: boolean;
	/** Filters to start with: { grade: ["A"], kcal: [100, 300] }. */
	filters?: Filters;
	/** False hides the bar with the count and the filters, for charts that stand inside your own page. */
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
	/** Rows, or the sum or average that was asked for. */
	value: number;
	count: number;
	/** Its part of the whole, from 0 to 1. */
	share: number;
	color: string;
	/** False when the filter of its own field leaves it out. */
	isOn: boolean;
	/** The value divided by the colour field. */
	parts: Part[];
	/** The names of both values, when two fields are counted. */
	names?: [string, string];
	from?: number | Date;
	to?: number | Date;
	level?: number;
	parent?: string | null;
}

/** What a linked chart gets, now and after each change. */
export interface LinkContext {
	items: Item[];
	total: number;
	passing: number;
	theme: ThemeOptions;
	/** True while a drag goes on. */
	isLive: boolean;
	/** Whether to show a change as a movement: not during a drag, and not for visitors who want no motion. */
	isMoving: boolean;
	format(value: number): string;
	rows(limit?: number): Promise<Array<Record<string, unknown>>>;
	/** Filters by an item, or takes that back. Null clears the filter. */
	pick(item: Item | null): void;
	filter(name: string, value: FilterValue): void;
}

export interface DrawContext extends LinkContext {
	/** Yours. It stays between two draws. */
	element: HTMLDivElement;
	width: number;
	height: number;
	/** The chart's own settings. */
	settings: Record<string, any>;
	/** Stays between two draws: the place for the chart object of another library. */
	state: Record<string, any>;
	tip(event: MouseEvent, item: Item | null): void;
}

export interface ChartTypeDefinition {
	draw?(context: DrawContext): void;
	destroy?(context: { state: Record<string, any> }): void;
	/** Instead of `draw`: a class that extends Chart. */
	Chart?: new () => unknown;
	fields?: Record<string, { accepts?: Kind[]; isOptional?: boolean; about?: string }>;
	options?: Record<string, { type?: string; default?: unknown; values?: string[]; about?: string }>;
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

/** The rows, their filters and the counts. Several boards can share one. */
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
	options?: { fields?: BoardConfig['fields']; onProgress?: (share: number) => void }
): Promise<Store>;
export function packStore(
	store: Store,
	options?: { name?: string; later?: string[] }
): Promise<Array<{ name: string; bytes: Uint8Array }>>;
/** Everything that is wrong with a config, in sentences. */
export function checkConfig(config: BoardConfig, store: Store): string[];
/** Adds a chart type of your own. */
export function addChartType(name: string, definition: ChartTypeDefinition): void;
/** The shapes of the countries, as GeoJSON features. */
export function allCountries(): Array<{
	type: 'Feature';
	geometry: unknown;
	properties: { name: string };
}>;
/** Where a country is, by its English name or two-letter code: its middle as [longitude, latitude], and its shape. */
export function placeOf(
	name: string
): { point: [number, number]; shape?: ReturnType<typeof allCountries>[number] } | undefined;
/** What board.link does, for a store without a board. */
export function linkTo(
	store: Store,
	fields: string | string[],
	listener: (context: LinkContext) => void,
	settings?: LinkSettings & { theme?: ThemeOptions }
): Link;
export const THEMES: Record<ThemeName, ThemeOptions>;
/** Sets a theme on an element as CSS variables, for a page that wears the look of its charts. */
export function applyTheme(element: HTMLElement, theme: ThemeOptions): void;
export function themeOf(theme?: Theme): ThemeOptions;
export const CHART_TYPES: Record<string, any>;
export const ICONS: Record<IconName, unknown>;

/** The classes behind the types: new Donut().container('#box').store(store).field('region').render() */
export class Chart {
	constructor(attributes?: Record<string, unknown>);
	render(): this;
	destroy(): void;
	[setting: string]: any;
}
export class RangeChart extends Chart {}
export class Area extends Chart {}
export class Bars extends Chart {}
export class Box extends Chart {}
export class Donut extends Chart {}
export class Figure extends Chart {}
export class Heatmap extends Chart {}
export class Histogram extends Chart {}
export class Lines extends Chart {}
export class Mosaic extends Chart {}
export class Pack extends Chart {}
export class Radial extends Chart {}
export class Ridgeline extends Chart {}
export class Sankey extends Chart {}
export class Scatter extends Chart {}
export class Stream extends Chart {}
export class Sunburst extends Chart {}
export class Table extends Chart {}
export class Treemap extends Chart {}
export class WorldMap extends Chart {}
