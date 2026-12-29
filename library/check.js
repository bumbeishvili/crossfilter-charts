import { nearest } from './data/nearest.js';
import { iconNames, iconOf, loadIcons } from './icons.js';
import { THEMES, THEME_KEYS, THEME_NAMES } from './themes.js';
import {
	CARD_OPTIONS,
	CHART_TYPES,
	SHARED_OPTIONS,
	isAccepted,
	loadTypes,
	typeNames,
	wordsFor
} from './types.js';

/** The settings of a board. `docs/texts.js` explains them. */
export const BOARD_OPTIONS = [
	'data',
	'fields',
	'charts',
	'color',
	'title',
	'subtitle',
	'rows',
	'theme',
	'themes',
	'filters',
	'hasBar',
	'hasSpeed'
];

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
				? ['hour', 'day', 'weekday', 'month', 'year']
				: field.nodes
					? [...new Set(field.nodes.map(({ level }) => level))]
					: [];
			return [field.name, ...parts.map((part) => `${field.name}.${part}`)];
		});
}

export function checkField(store, path, name, accepts) {
	const field = typeof name === 'string' ? store.field(name) : undefined;
	const names = fieldNames(store);
	if (!field)
		return [`${path} is ${JSON.stringify(name)}, which is not a field. ${nearest(name, names)}`];
	if (!accepts || isAccepted(field, accepts)) return [];
	const fitting = names.filter((other) => isAccepted(store.field(other), accepts));
	const kind =
		field.type === 'category' && !field.isOrdered && accepts.includes('ordered')
			? 'category with no order'
			: field.type;
	return [
		`${path} is "${name}", a ${kind}, but this setting needs ${wordsFor(accepts)}. ${fitting.length ? `Fields you can use: ${fitting.join(', ')}.` : 'The data has no field of that type.'}`
	];
}

function checkOption(store, path, value, { type, values, accepts }) {
	if (value === null || value === undefined) return [];
	if (values && !values.includes(value))
		return [`${path} is ${JSON.stringify(value)}. ${nearest(value, values)}`];
	if (type === 'field') return checkField(store, path, value, accepts);
	if (type === 'fields')
		return Array.isArray(value)
			? value.flatMap((name, i) => checkField(store, `${path}[${i}]`, name, accepts))
			: [`${path} must be a list of fields.`];
	if (type === 'icon')
		return iconOf(value) ? [] : [`${path} is "${value}". ${nearest(value, iconNames())}`];
	const test = TYPE_TESTS[type];
	return test && !test(value)
		? [`${path} must be a ${type}, but it is ${JSON.stringify(value)}.`]
		: [];
}

function checkChart(store, config, chart, i) {
	const path = `charts[${i}]`;
	if (!chart || typeof chart !== 'object') return [`${path} must be an object with a type.`];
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
	const fieldProblems = Object.entries(fields).flatMap(([role, { accepts, isOptional }]) => {
		const name = chart[role];
		if (name !== undefined) return checkField(store, `${path}.${role}`, name, accepts);
		return isOptional ? [] : [`${path}: a ${chart.type} needs "${role}": ${wordsFor(accepts)}.`];
	});
	const optionProblems = Object.entries(known).flatMap(([name, option]) =>
		checkOption(store, `${path}.${name}`, chart[name], option)
	);
	const both =
		chart.sum && chart.average
			? [`${path} has both "sum" and "average". Use only one of them.`]
			: [];
	const color =
		needsColor && !(chart.color ?? config.color)
			? [`${path}: a ${chart.type} needs "color", the category to compare.`]
			: [];
	const own = fieldProblems.length ? [] : (type.check?.(chart, path, store) ?? []);
	return [...unknown, ...fieldProblems, ...optionProblems, ...both, ...color, ...own];
}

/** The names of the chart types in a config, which may have mistakes. */
export const typesIn = ({ charts }) => [charts ?? []].flat().map((chart) => chart?.type);

/** Returns a message for every problem in a config. Each message says how to fix it. */
export async function checkConfig(config, store) {
	await Promise.all([
		loadTypes(typesIn(config)),
		loadIcons([config.charts ?? []].flat().map((chart) => chart?.icon))
	]);
	return problemsIn(config, store);
}

function problemsIn(config, store) {
	const { charts, color, theme, filters } = config;
	const unknown = Object.keys(config)
		.filter((name) => !BOARD_OPTIONS.includes(name))
		.map((name) => `There is no setting "${name}". ${nearest(name, BOARD_OPTIONS)}`);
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
				: ['charts must be a list.'];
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
