import { ICONS } from '../../library/icon-names.js';
import { THEME_NAMES } from '../../library/themes.js';
import { KINDS, wordsFor } from '../../library/types.js';
import {
	BOARD_OPTIONS,
	CARD_OPTIONS,
	CHART_TYPES,
	FIELD_OPTIONS,
	SHARED_OPTIONS,
	THEME_OPTIONS
} from './described.js';

const TYPES = {
	field: 'string',
	fields: 'string[]',
	icon: 'IconName',
	data: 'Data | Store',
	theme: 'Theme',
	object: 'Record<string, unknown>',
	array: 'unknown[]',
	'number or array': 'number | number[]',
	'string or function': 'string | ((row: Record<string, any>) => unknown)'
};
const THEME_TYPES = {
	base: 'ThemeName',
	palette: 'string[]',
	scale: 'string[]',
	headingWeight: 'number',
	radius: 'number',
	border: 'number',
	topRule: 'number',
	isDark: 'boolean'
};
/** Options that need a more specific type. */
const FINER = {
	board: {
		fields: 'Record<string, false | FieldType | FieldOptions>',
		charts: 'ChartConfig[]',
		color: 'string | null',
		filters: 'Filters'
	},
	field: {
		order: 'Array<string | number | boolean>',
		labels: 'Record<string, string>',
		colors: 'Record<string, string> | string[]',
		icons: 'Record<string, IconName>',
		levels: 'string[]',
		domain: '[number, number]'
	},
	chart: { color: 'string | null' }
};

const oneOf = (values) => values.map((value) => `'${value}'`).join(' | ');
const typeOf = (option) =>
	option.values ? oneOf(option.values) : (TYPES[option.type] ?? option.type);
const lineOf = (name, type, about, isNeeded = false) =>
	`\t/** ${about} */\n\t${name}${isNeeded ? '' : '?'}: ${type};`;
const linesOf = (options, finer = {}, needed = []) =>
	Object.entries(options)
		.map(([name, option]) =>
			lineOf(name, finer[name] ?? typeOf(option), option.about, needed.includes(name))
		)
		.join('\n');
const nameOf = (type) => `${type[0].toUpperCase()}${type.slice(1)}Chart`;

function chartType([type, { use, fields, options, shared }]) {
	const roles = Object.entries(fields).map(([name, { accepts, isOptional, about }]) =>
		lineOf(name, 'string', `The name of ${wordsFor(accepts)} field. ${about}`, !isOptional)
	);
	const taken = Object.fromEntries(shared.map((name) => [name, SHARED_OPTIONS[name]]));
	const lines = [`\ttype: '${type}';`, ...roles, linesOf(options), linesOf(taken, FINER.chart)];
	return `/** ${use} */\nexport interface ${nameOf(type)} extends CardOptions {\n${lines.filter(Boolean).join('\n')}\n}`;
}

/** The TypeScript types of the library. */
export const typesOf = () => `// Made by scripts/make-docs.js. Change the lists in library/ instead.
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-object-type */

export type ThemeName = ${oneOf(THEME_NAMES)};
export type IconName = ${oneOf(Object.keys(ICONS))};
export type FieldType = ${oneOf(FIELD_OPTIONS.type.values)};
/** What a chart can accept. */
export type Kind = ${oneOf(KINDS)};

export interface ThemeOptions {
${Object.entries(THEME_OPTIONS)
	.map(([name, about]) => lineOf(name, THEME_TYPES[name] ?? 'string', about))
	.join('\n')}
}
export type Theme = ThemeName | ThemeOptions;

export interface FieldOptions {
${linesOf(FIELD_OPTIONS, FINER.field)}
}

/** The URL or content of a file, an array of row objects, or an object of column arrays. */
export type Data = string | object[] | Record<string, ArrayLike<unknown>> | Uint8Array | ArrayBuffer;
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
${linesOf(CARD_OPTIONS)}
}

${Object.entries(CHART_TYPES).map(chartType).join('\n\n')}

/**
 * Chart types added with \`addChartType\`. Declare yours here so that configs can use them:
 * declare module 'crossfilter-charts' { interface OwnCharts { waffle: { type: 'waffle'; field: string } } }
 */
export interface OwnCharts {}

export type ChartConfig =
	| OwnCharts[keyof OwnCharts]
${Object.keys(CHART_TYPES)
	.map((type) => `	| ${nameOf(type)}`)
	.join('\n')};

export interface BoardConfig {
${linesOf(BOARD_OPTIONS, FINER.board, ['data'])}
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
	/** The names of the counted fields, for \`filter\`. */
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
	/** A class that extends Chart, as an alternative to \`draw\`. */
	Chart?: new () => unknown;
	fields?: Record<string, { accepts?: Kind[]; isOptional?: boolean; about?: string }>;
	options?: Record<string, { type?: string; default?: unknown; values?: string[]; about?: string }>;
	/** Counts which values of a list appear together. \`items\` then has one entry for each pair of values. */
	hasPairs?: boolean;
	shared?: Array<${oneOf(Object.keys(SHARED_OPTIONS))}>;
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
	fields: Array<{ name: string; type: FieldType; label: string; values?: number; first?: string[] }>;
	charts: Array<{ type: string; title: string; fact: string; width: number; height: number; marks: number }>;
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
	link(fields: string | string[], listener: (context: LinkContext) => void, settings?: LinkSettings): Link;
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

/** The base class of all charts. \`crossfilter-charts/charts\` has the classes of the built-in types. */
export class Chart {
	constructor(attributes?: Record<string, unknown>);
	render(): this;
	destroy(): void;
	[setting: string]: any;
}
`;

const CLASSES = [
	'RangeChart',
	'Area',
	'Bars',
	'Box',
	'Calendar',
	'Columns',
	'Donut',
	'DotMap',
	'Figure',
	'Heatmap',
	'Histogram',
	'Lines',
	'Mosaic',
	'Network',
	'Pack',
	'Parallel',
	'Parliament',
	'Radial',
	'Ridgeline',
	'Sankey',
	'Scatter',
	'Stream',
	'Sunburst',
	'Table',
	'Treemap',
	'WorldMap'
];

/** The types of `crossfilter-charts/charts`. */
export const chartClassesOf = () => `// Made by scripts/make-docs.js.
import { Chart } from './index.js';

export { Chart };
/** To use a chart without a board: new Donut().container('#box').store(store).field('region').render() */
${CLASSES.map((name) => `export class ${name} extends Chart {}`).join('\n')}
`;

/** The types of `crossfilter-charts/map`. */
export const mapOf = () => `// Made by scripts/make-docs.js.
/** Returns the country shapes as GeoJSON features. */
export function allCountries(): Array<{ type: 'Feature'; geometry: unknown; properties: { name: string } }>;
/** Finds a country by its English name or two-letter code. Returns its center as [longitude, latitude], and its shape. */
export function placeOf(
	name: string
): { point: [number, number]; shape?: ReturnType<typeof allCountries>[number] } | undefined;
`;
