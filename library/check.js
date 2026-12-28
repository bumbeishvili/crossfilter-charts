import { nearest } from './data/nearest.js';
import { placeOf } from './geo/places.js';
import { ICONS } from './icons.js';
import { THEMES, THEME_NAMES, THEME_OPTIONS } from './themes.js';
import {
	CARD_OPTIONS,
	CHART_TYPES,
	SHARED_OPTIONS,
	isAccepted,
	typeNames,
	wordsFor
} from './types.js';

export const BOARD_OPTIONS = {
	data: {
		type: 'data',
		about: 'Rows as objects, columns as arrays, or the address of a CSV, TSV, JSON or packed file.'
	},
	fields: {
		type: 'object',
		about:
			'Overrides the types that are worked out from the data: { price: "number" }. False leaves a column out.'
	},
	charts: { type: 'array', about: 'The charts, in order. Without it the board picks some.' },
	color: { type: 'field', about: 'The category that colours all charts.' },
	title: { type: 'string', about: 'The heading of the page.' },
	subtitle: { type: 'string', about: 'A line under the heading.' },
	rows: { type: 'string', about: 'What one row is, in the plural: "foods".' },
	theme: {
		type: 'theme',
		about: `One of ${THEME_NAMES.join(', ')}, or an object: { base: "paper", accent: "#00f" }.`
	},
	themes: { type: 'boolean', about: 'Shows a switch for the themes.' },
	filters: { type: 'object', about: 'Filters to start with: { grade: ["A"], kcal: [100, 300] }.' },
	hasBar: {
		type: 'boolean',
		about:
			'False hides the bar with the count and the filters, for charts that stand inside your own page.'
	},
	hasSpeed: { type: 'boolean', about: 'Shows how long the last filter took.' }
};
const THEME_KEYS = Object.keys(THEME_OPTIONS);
const FEW_PLACES = 0.3; // fewer names than this on the map is a mistake

const TYPE_TESTS = {
	string: (value) => typeof value === 'string',
	number: (value) => typeof value === 'number' && value > 0,
	boolean: (value) => typeof value === 'boolean'
};

/** The names of all fields, with the parts of dates and the levels of trees. */
export function fieldNames(store) {
	return [...store.fields.values()]
		.filter(({ name }) => !name.includes('.'))
		.flatMap((field) => {
			const parts = field.isDate
				? ['hour', 'weekday', 'month', 'year']
				: field.nodes
					? [...new Set(field.nodes.map(({ level }) => level))]
					: [];
			return [field.name, ...parts.map((part) => `${field.name}.${part}`)];
		});
}

function checkField(store, path, name, accepts) {
	const field = typeof name === 'string' ? store.field(name) : undefined;
	const names = fieldNames(store);
	if (!field)
		return [`${path} is ${JSON.stringify(name)}, which is not a field. ${nearest(name, names)}`];
	if (!accepts || isAccepted(field, accepts)) return [];
	const fitting = names.filter((other) => isAccepted(store.field(other), accepts));
	const kind =
		field.type === 'category' && !field.isOrdered && accepts.includes('ordered')
			? 'category without an order'
			: field.type;
	return [
		`${path} is "${name}", a ${kind}, but it has to be ${wordsFor(accepts)}. ${fitting.length ? `These fit: ${fitting.join(', ')}.` : 'The data has no such field.'}`
	];
}

function checkOption(store, path, value, { type, values, accepts }) {
	if (value === null || value === undefined) return [];
	if (values && !values.includes(value))
		return [`${path} is ${JSON.stringify(value)}. ${nearest(value, values)}`];
	if (type === 'field') return checkField(store, path, value, accepts);
	if (type === 'fields')
		return Array.isArray(value)
			? value.flatMap((name, i) => checkField(store, `${path}[${i}]`, name))
			: [`${path} has to be a list of fields.`];
	if (type === 'icon')
		return Array.isArray(value) || value in ICONS
			? []
			: [`${path} is "${value}". ${nearest(value, Object.keys(ICONS))}`];
	const test = TYPE_TESTS[type];
	return test && !test(value)
		? [`${path} has to be a ${type}, but it is ${JSON.stringify(value)}.`]
		: [];
}

function checkChart(store, config, chart, i) {
	const path = `charts[${i}]`;
	if (!chart || typeof chart !== 'object') return [`${path} has to be an object with a type.`];
	const type = CHART_TYPES[chart.type];
	if (!type)
		return [`${path}.type is ${JSON.stringify(chart.type)}. ${nearest(chart.type, typeNames())}`];
	const { fields, options, shared, needsColor } = type;
	const known = {
		...CARD_OPTIONS,
		...options,
		...Object.fromEntries(shared.map((name) => [name, SHARED_OPTIONS[name]]))
	};
	const names = ['type', ...Object.keys(fields), ...Object.keys(known)];
	const unknown = Object.keys(chart)
		.filter((name) => !names.includes(name) && !(name === 'color' && chart.color === null))
		.map((name) => `${path}: a ${chart.type} has no setting "${name}". ${nearest(name, names)}`);
	const fieldProblems = Object.entries(fields).flatMap(
		([role, { accepts, isOptional, isPlace }]) => {
			const name = chart[role];
			if (name === undefined)
				return isOptional
					? []
					: [`${path}: a ${chart.type} needs "${role}": ${wordsFor(accepts)}.`];
			const problems = checkField(store, `${path}.${role}`, name, accepts);
			return problems.length || !isPlace
				? problems
				: checkPlaces(store.field(name), `${path}.${role}`);
		}
	);
	const optionProblems = Object.entries(known).flatMap(([name, option]) =>
		checkOption(store, `${path}.${name}`, chart[name], option)
	);
	const both =
		chart.sum && chart.average ? [`${path} has both "sum" and "average". Choose one.`] : [];
	const color =
		needsColor && !(chart.color ?? config.color)
			? [`${path}: a ${chart.type} needs "color", the category whose values it compares.`]
			: [];
	const measure =
		chart.type === 'number' && chart.show && chart.show !== 'count' && !chart.field
			? [`${path}: show "${chart.show}" needs "field", a number.`]
			: [];
	const sort =
		chart.type === 'table' && chart.sort
			? checkField(store, `${path}.sort`, chart.sort.replace(/^-/, ''))
			: [];
	return [...unknown, ...fieldProblems, ...optionProblems, ...both, ...color, ...measure, ...sort];
}

function checkPlaces(field, path) {
	const names = field.names.slice(0, 40);
	const found = names.filter(placeOf);
	return found.length >= names.length * FEW_PLACES
		? []
		: [
				`${path} is "${field.name}", but only ${found.length} of its ${names.length} most common values are countries. Use English names or two-letter codes.`
			];
}

/** Everything that is wrong with a config, in sentences that say how to put it right. */
export function checkConfig(config, store) {
	const { charts, color, theme, filters } = config;
	const unknown = Object.keys(config)
		.filter((name) => !(name in BOARD_OPTIONS))
		.map((name) => `There is no setting "${name}". ${nearest(name, Object.keys(BOARD_OPTIONS))}`);
	const themeProblems =
		typeof theme === 'string' && !THEMES[theme]
			? [`theme is "${theme}". ${nearest(theme, THEME_NAMES)}`]
			: [];
	const ownTheme =
		theme && typeof theme === 'object'
			? Object.keys(theme)
					.filter((name) => !THEME_KEYS.includes(name))
					.map((name) => `theme has no setting "${name}". ${nearest(name, THEME_KEYS)}`)
			: [];
	const base =
		theme?.base && !THEMES[theme.base]
			? [`theme.base is "${theme.base}". ${nearest(theme.base, THEME_NAMES)}`]
			: [];
	const colorProblems = color
		? checkField(store, 'color', color, SHARED_OPTIONS.color.accepts)
		: [];
	const chartProblems =
		charts === undefined
			? []
			: Array.isArray(charts)
				? charts.flatMap((chart, i) => checkChart(store, config, chart, i))
				: ['charts has to be a list.'];
	const filterProblems = Object.keys(filters ?? {}).flatMap((name) =>
		checkField(store, `filters.${name}`, name)
	);
	return [
		...unknown,
		...themeProblems,
		...ownTheme,
		...base,
		...colorProblems,
		...chartProblems,
		...filterProblems
	];
}
