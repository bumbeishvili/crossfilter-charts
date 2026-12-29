import { Chart } from './charts/chart.js';
import { titleOf } from './data/fields.js';
import { nearest } from './data/nearest.js';
import { CHART_TYPES, KINDS, SHARED_OPTIONS, isBuiltIn } from './types.js';

/** The class that draws custom types. It is only loaded when a page shows a custom type or links a chart. */
const loadClass = () => import('./charts/custom.js');

const FREE = ['height']; // a setting of all charts that a custom type may redefine
/** The settings of `CustomChart` that `Chart` doesn't have. */
const OWN = ['by', 'roles', 'options', 'hasPairs', 'drawWith', 'stopWith', 'memory'];
const isReserved = (setting) =>
	!FREE.includes(setting) && (OWN.includes(setting) || setting in new Chart().getState());

function problemsOf(name, definition) {
	const { draw, Chart, fields = {}, options = {}, shared = [] } = definition;
	const kinds = Object.entries(fields).flatMap(([role, { accepts = [] }]) =>
		accepts
			.filter((kind) => !KINDS.includes(kind))
			.map((kind) => `fields.${role}.accepts has "${kind}". ${nearest(kind, KINDS)}`)
	);
	const taken = [...Object.keys(fields), ...Object.keys(options)]
		.filter(isReserved)
		.map((setting) => `"${setting}" is a reserved name. Choose another one.`);
	const unknown = shared
		.filter((setting) => !(setting in SHARED_OPTIONS))
		.map((setting) => `shared has "${setting}". ${nearest(setting, Object.keys(SHARED_OPTIONS))}`);
	return [
		(typeof name !== 'string' || !name) && 'the first argument must be the name of the type.',
		isBuiltIn(name) && `a type named "${name}" already exists.`,
		!draw && !Chart && 'it needs a "draw" function or a "Chart" class.',
		...kinds,
		...taken,
		...unknown
	].filter(Boolean);
}

/**
 * Adds a custom chart type that configs can use by name. The library does the counting and filtering,
 * checks the config and creates the card. `draw` draws the chart, with or without another library:
 *
 *   addChartType('list', {
 *     fields: { field: { accepts: ['category'] } },
 *     draw({ element, items, pick }) {
 *       element.replaceChildren(...items.map((item) => {
 *         const button = document.createElement('button');
 *         button.textContent = `${item.name}: ${item.value}`;
 *         button.onclick = () => pick(item);
 *         return button;
 *       }));
 *     }
 *   });
 *
 * `draw` runs again when a filter, the size or the theme changes. `state` is kept between
 * draws, and `destroy({ state })` runs when the chart is removed.
 */
export function addChartType(name, definition) {
	const problems = problemsOf(name, definition);
	if (problems.length)
		throw new Error(`crossfilter-charts: the chart type "${name}": ${problems.join('\n')}`);
	const { fields = {}, options = {}, title = titleOf(name), use = '' } = definition;
	const roles = Object.keys(fields);
	const type = {
		title,
		icon: 'boxes',
		width: 4,
		shared: [],
		use,
		heading: roles.length ? `{${roles[0]}}` : title,
		about: use,
		example: { type: name },
		...definition,
		fields: Object.fromEntries(
			roles.map((role) => [role, { accepts: ['category'], about: '', ...fields[role] }])
		),
		options
	};
	if (!type.Chart) type.load = async () => (type.Chart ??= (await loadClass()).chartClassOf(type));
	CHART_TYPES[name] = type;
}

/**
 * Connects something outside the board to the filters: a chart from another library, a list, a slider.
 * The listener gets the counts of one or two fields as soon as it is connected, and after every change. See
 * `board.link`.
 */
export function linkTo(store, fields, listener, settings = {}) {
	const by = [fields].flat();
	const unknown = by.find((name) => !store.field(name));
	if (unknown !== undefined)
		throw new Error(`crossfilter-charts: the data has no field "${unknown}".`);
	let isStopped = false;
	const opened = loadClass().then(({ openLink }) =>
		isStopped ? null : openLink(store, by, listener, settings)
	);
	// Calls that arrive before the link is open wait for it.
	const soon =
		(method) =>
		async (...values) =>
			(await opened)?.[method](...values);
	return {
		pick: soon('pick'),
		filter: soon('filter'),
		restyle: soon('restyle'),
		stop: () => {
			isStopped = true;
			return soon('stop')();
		}
	};
}
