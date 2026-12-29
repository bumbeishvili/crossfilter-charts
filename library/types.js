import { loadIcons } from './icons.js';

/**
 * The file of each built-in chart type. A page downloads it when a config uses the type. To add a type:
 *
 *   1. Write the class in `charts/`, and describe the type in `types` at the end of that file:
 *        Chart        the class
 *        fields       what the chart shows: { accepts, isOptional }
 *        options      the settings of this type: { type, default, values? }
 *        shared       the settings from SHARED_OPTIONS that it supports
 *        needsColor   whether it can't be drawn without a color field
 *        width        in columns, out of 12
 *        heading      the default title of the card
 *        about        the text behind the info button. It can contain {rows}, {field}, {x} and so on, which
 *                     become names from the config. {amount} becomes "orders" or "sum of Price", and {more}
 *                     becomes "more orders" or "a higher sum of Price". A function gets the config.
 *        check        optional: returns more messages about mistakes in a config
 *   2. Add the file to this list.
 *   3. Add its texts to `docs/texts.js`, and run `npm run docs`.
 */
const FILES = {
	number: () => import('./charts/number.js'),
	donut: () => import('./charts/donut.js'),
	parliament: () => import('./charts/parliament.js'),
	bars: () => import('./charts/bars.js'),
	columns: () => import('./charts/columns.js'),
	histogram: () => import('./charts/histogram.js'),
	area: () => import('./charts/area.js'),
	stream: () => import('./charts/area.js'),
	lines: () => import('./charts/area.js'),
	ridgeline: () => import('./charts/ridgeline.js'),
	box: () => import('./charts/box.js'),
	heatmap: () => import('./charts/heatmap.js'),
	calendar: () => import('./charts/calendar.js'),
	radial: () => import('./charts/radial.js'),
	treemap: () => import('./charts/treemap.js'),
	sunburst: () => import('./charts/sunburst.js'),
	pack: () => import('./charts/pack.js'),
	network: () => import('./charts/network.js'),
	map: () => import('./charts/map.js'),
	dotmap: () => import('./charts/dotmap.js'),
	sankey: () => import('./charts/sankey.js'),
	mosaic: () => import('./charts/mosaic.js'),
	scatter: () => import('./charts/scatter.js'),
	parallel: () => import('./charts/parallel.js'),
	table: () => import('./board/table.js')
};

/** The types that are loaded so far, and the ones added with `addChartType`. */
export const CHART_TYPES = {};

export const isBuiltIn = (name) => Object.hasOwn(FILES, name);

/** The names of all types, including the ones added with `addChartType`. */
export const typeNames = () => [...new Set([...Object.keys(FILES), ...Object.keys(CHART_TYPES)])];

/** Loads chart types by name and returns them. Unknown names are skipped, and `checkConfig` reports them. */
export async function loadTypes(names) {
	const wanted = [...new Set(names)];
	const files = wanted.filter((name) => !CHART_TYPES[name] && isBuiltIn(name));
	const loaded = await Promise.all(files.map((name) => FILES[name]()));
	loaded.map(({ types }) => Object.assign(CHART_TYPES, types));
	const known = wanted.filter((name) => CHART_TYPES[name]);
	await Promise.all([
		loadIcons(known.map((name) => CHART_TYPES[name].icon)),
		...known.map((name) => CHART_TYPES[name].load?.())
	]);
	return Object.fromEntries(known.map((name) => [name, CHART_TYPES[name]]));
}

/**
 * The names of the field kinds in messages. "ordered" includes hours, weekdays, months and any category with an
 * order.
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
export const KINDS = Object.keys(KIND_WORDS);

/** The kinds that have a range to select. */
export const RANGE = ['number', 'date', 'ordered'];

/** Settings that several types support. Each type lists the ones it supports in `shared`. */
export const SHARED_OPTIONS = {
	color: { type: 'field', accepts: ['category', 'tree'] },
	sum: { type: 'field', accepts: ['number'] },
	average: { type: 'field', accepts: ['number'] }
};

/** Settings that work on every chart. */
export const CARD_OPTIONS = {
	title: { type: 'string' },
	about: { type: 'string' },
	icon: { type: 'icon' },
	width: { type: 'number' },
	height: { type: 'number' }
};

/** Describes what a chart accepts: "a number, a date or an ordered category". */
export function wordsFor(accepts) {
	const words = accepts.map((kind) => `${kind === 'ordered' ? 'an' : 'a'} ${KIND_WORDS[kind]}`);
	return words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : words[0];
}

/** Whether a field is one of the kinds that a chart accepts. */
export const isAccepted = (field, accepts) =>
	accepts.includes(field.type) || (accepts.includes('ordered') && field.isOrdered);
