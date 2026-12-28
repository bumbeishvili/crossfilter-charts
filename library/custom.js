import { CustomChart } from './charts/custom.js';
import { titleOf } from './data/fields.js';
import { nearest } from './data/nearest.js';
import { CHART_TYPES, KINDS, SHARED_OPTIONS } from './types.js';

const FREE = ['limit', 'levels', 'height', 'field']; // settings of the library that a type may define anew
const RESERVED = Object.keys(new CustomChart().getState()).filter((name) => !FREE.includes(name));

function problemsOf(name, definition) {
	const { draw, Chart, fields = {}, options = {}, shared = [] } = definition;
	const isBuiltIn = CHART_TYPES[name] && !CHART_TYPES[name].isCustom;
	const kinds = Object.entries(fields).flatMap(([role, { accepts = [] }]) =>
		accepts
			.filter((kind) => !KINDS.includes(kind))
			.map((kind) => `fields.${role}.accepts has "${kind}". ${nearest(kind, KINDS)}`)
	);
	const taken = [...Object.keys(fields), ...Object.keys(options)]
		.filter((setting) => RESERVED.includes(setting))
		.map((setting) => `"${setting}" is a name that the library uses. Take another one.`);
	const unknown = shared
		.filter((setting) => !(setting in SHARED_OPTIONS))
		.map((setting) => `shared has "${setting}". ${nearest(setting, Object.keys(SHARED_OPTIONS))}`);
	return [
		(typeof name !== 'string' || !name) && 'the first argument has to be the name of the type.',
		isBuiltIn && `there is a type "${name}" already.`,
		!draw && !Chart && 'it needs a function "draw", or a class "Chart".',
		...kinds,
		...taken,
		...unknown
	].filter(Boolean);
}

/** The class behind a type that only has a function to draw with. */
function chartClassOf({ draw, destroy, fields, options, height }) {
	const roles = Object.keys(fields);
	const defaults = Object.fromEntries(
		Object.entries(options).map(([name, option]) => [name, option.default ?? null])
	);
	return class extends CustomChart {
		constructor() {
			super({
				...Object.fromEntries(roles.map((role) => [role, null])),
				...(height ? { height } : {}),
				...defaults,
				roles,
				options: Object.keys(options),
				drawWith: draw,
				stopWith: destroy
			});
		}
	};
}

/**
 * Adds a chart type of your own, which configs then use by its name like any other. The library counts,
 * filters, checks the config and makes the card. `draw` only draws, by hand or with another library:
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
 * `draw` runs again after each change of a filter, of the size and of the theme. `state` stays between two
 * draws, and `destroy({ state })` runs when the chart is taken away.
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
		options,
		isCustom: true
	};
	CHART_TYPES[name] = {
		...type,
		Chart: definition.Chart ?? chartClassOf({ destroy: () => {}, ...type })
	};
	return CHART_TYPES[name];
}

/**
 * Links anything outside the cards to the filters: a chart of another library, a list, a slider. The
 * listener gets the counts of one or two fields now and after each change. See `board.link`.
 */
export function linkTo(store, fields, listener, settings = {}) {
	const reader = new CustomChart({ by: [fields].flat(), hasEntered: true, ...settings, store });
	reader.setState({ views: reader.openViews() });
	const tell = () => {
		reader.setState({ data: reader.read() });
		listener(reader.context());
		reader.setState({ firstRender: false });
	};
	tell();
	const stop = store.onChange(tell);
	const { pick, filter } = reader.context();
	return {
		pick,
		filter,
		restyle: (theme) => {
			reader.setState({ theme });
			tell();
		},
		stop: () => {
			stop();
			reader.destroy();
		}
	};
}
