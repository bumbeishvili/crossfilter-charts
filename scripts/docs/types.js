import { BOARD_OPTIONS } from '../../library/check.js';
import { FIELD_OPTIONS } from '../../library/data/options.js';
import { ICONS } from '../../library/icons.js';
import { THEME_NAMES, THEME_OPTIONS } from '../../library/themes.js';
import { CARD_OPTIONS, CHART_TYPES, KINDS, SHARED_OPTIONS, wordsFor } from '../../library/types.js';

const TYPES = {
	field: 'string',
	fields: 'string[]',
	icon: 'IconName',
	data: 'Data | Store',
	theme: 'Theme',
	object: 'Record<string, unknown>',
	array: 'unknown[]',
	'number or array': 'number | number[]'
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
/** Options whose type says more than their kind. */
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
		lineOf(name, 'string', `${wordsFor(accepts)}. ${about}`, !isOptional)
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

/** The address of a file, rows, or columns. */
export type Data = string | object[] | Record<string, ArrayLike<unknown>> | Uint8Array | ArrayBuffer;
/** Values, or [from, to] for numbers and dates, where null leaves a side open. */
export type FilterValue = string | number | boolean | null | Array<string | number | boolean | Date | null>;
export type Filters = Record<string, FilterValue>;

export interface CardOptions {
${linesOf(CARD_OPTIONS)}
}

${Object.entries(CHART_TYPES).map(chartType).join('\n\n')}

/**
 * Types that \`addChartType\` added. To let a config use one:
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
	/** Instead of \`draw\`: a class that extends Chart. */
	Chart?: new () => unknown;
	fields?: Record<string, { accepts?: Kind[]; isOptional?: boolean; about?: string }>;
	options?: Record<string, { type?: string; default?: unknown; values?: string[]; about?: string }>;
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
export function allCountries(): Array<{ type: 'Feature'; geometry: unknown; properties: { name: string } }>;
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
${[
	'RangeChart',
	'Area',
	'Bars',
	'Box',
	'Donut',
	'Figure',
	'Heatmap',
	'Histogram',
	'Lines',
	'Mosaic',
	'Pack',
	'Radial',
	'Ridgeline',
	'Sankey',
	'Scatter',
	'Stream',
	'Sunburst',
	'Table',
	'Treemap',
	'WorldMap'
]
	.map((name) => `export class ${name} extends Chart {}`)
	.join('\n')}
`;
