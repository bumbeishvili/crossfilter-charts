import * as d3 from 'd3';
import { binCodes, finer, numberBins } from './bins.js';
import { isEmpty } from './infer.js';

/**
 * A field stores one column as numbers in typed arrays, which are fast to count.
 *
 *   name, label, type
 *   codes     the bin or value of each row, where `size` means "missing"
 *   offsets   only in lists: the codes of row i are codes[offsets[i]] to codes[offsets[i + 1]]
 *   size      how many bins or values there are
 *   names     the name of each of them
 *   isOrdered the values have an order, so that a range can be selected
 *   get(i)    the value of row i, as it was in the data
 *   format    formats a value
 *   partOf    only in dates: returns the hour, weekday, month or year as a category
 *   ticksOf   only in dates: returns the dates to write on an axis
 */

export const MISSING = 'No value';
export const OTHER = 'Other';
const PATH = '\u0001';

/** The smallest array that can store the codes from 0 to `size`. */
export const arrayFor = (size, length) =>
	size < 256
		? new Uint8Array(length)
		: size < 65_536
			? new Uint16Array(length)
			: new Uint32Array(length);

/** Numbers the distinct values, in the configured order or with the most common first. */
function numberValues(values, order = []) {
	const counts = new Map();
	for (const value of values) if (!isEmpty(value)) counts.set(value, (counts.get(value) ?? 0) + 1);
	const rest = [...counts.keys()]
		.filter((name) => !order.includes(name))
		.sort((a, b) => counts.get(b) - counts.get(a));
	const names = [...order, ...rest];
	return { names, codeOf: new Map(names.map((name, code) => [name, code])) };
}

const text = (value) =>
	value === true ? 'Yes' : value === false ? 'No' : isEmpty(value) ? null : String(value);

function categoryField(column, { order, labels = {} }) {
	const values = Array.from(column, text);
	const { names, codeOf } = numberValues(values, order?.map(text));
	const codes = arrayFor(names.length + 1, values.length);
	values.map((value, i) => (codes[i] = codeOf.get(value) ?? names.length));
	return categoryOf({
		codes,
		names: names.map((name) => labels[name] ?? name),
		isOrdered: Boolean(order)
	});
}

export const categoryOf = ({ codes, names, isOrdered }) => ({
	codes,
	names,
	size: names.length,
	isOrdered,
	get: (i) => names[codes[i]] ?? null
});

function listField(column, { separator = ',', labels = {} }) {
	const lists = Array.from(column, (value) =>
		(Array.isArray(value) ? value : isEmpty(value) ? [] : String(value).split(separator))
			.map((item) => String(item).trim())
			.filter(Boolean)
	);
	const { names, codeOf } = numberValues(lists.flat());
	const offsets = new Uint32Array(lists.length + 1);
	// A row with an empty list gets the code for "missing", so that it can be counted and filtered.
	const codesOf = lists.map((list) =>
		[...new Set(list)].map((item) => codeOf.get(item)).filter((code) => code !== undefined)
	);
	codesOf.map((list, i) => (offsets[i + 1] = offsets[i] + Math.max(1, list.length)));
	const codes = arrayFor(names.length + 1, offsets.at(-1));
	codesOf.map((list, i) => codes.set(list.length ? list : [names.length], offsets[i]));
	return listOf({ codes, offsets, names: names.map((name) => labels[name] ?? name) });
}

export const listOf = ({ codes, offsets, names }) => ({
	codes,
	offsets,
	names,
	size: names.length,
	isOrdered: false,
	get: (i) =>
		Array.from(codes.subarray(offsets[i], offsets[i + 1]), (code) => names[code]).filter(
			(name) => name !== undefined
		)
});

function treeField(columns) {
	const count = columns[0].length;
	const paths = d3.range(count).map((i) => {
		const path = columns.map((column) => text(column[i]));
		const end = path.indexOf(null);
		return (end < 0 ? path : path.slice(0, end)).join(PATH) || null;
	});
	const { names, codeOf } = numberValues(paths);
	const codes = arrayFor(names.length + 1, count);
	paths.map((path, i) => (codes[i] = codeOf.get(path) ?? names.length));
	return treeOf({ codes, paths: names.map((path) => path.split(PATH)) });
}

/** A tree stores the number of each row's leaf, and a list of all nodes, outer nodes first. */
export function treeOf({ codes, paths }) {
	const nodes = new Map();
	paths.map((path, leaf) =>
		path.map((name, depth) => {
			const id = path.slice(0, depth + 1).join(' › ');
			if (!nodes.has(id))
				nodes.set(id, {
					id,
					name,
					level: depth + 1,
					parent: path.slice(0, depth).join(' › ') || null,
					leaves: []
				});
			nodes.get(id).leaves.push(leaf);
		})
	);
	return {
		codes,
		paths,
		nodes: d3.sort(nodes.values(), (node) => node.level),
		names: paths.map((path) => path.at(-1)),
		size: paths.length,
		isOrdered: false,
		get: (i) => paths[codes[i]]?.join(' › ') ?? null
	};
}

export function numberOf(values, spec = {}) {
	const { edges, isLog, isInteger } = numberBins(values, spec);
	const format = spec.format ? d3.format(spec.format) : formatNumber;
	const { prefix = '', suffix = '' } = spec;
	const write = (value) => `${prefix}${format(value)}${suffix}`;
	const writeRange = (from, to) => `${prefix}${format(from)}–${format(to)}${suffix}`;
	const size = edges.length - 1;
	const isUnit =
		isInteger &&
		edges.every((edge, i) => Number.isInteger(edge) && (!i || edge - edges[i - 1] === 1));
	const largest = d3.max(values);
	return {
		values,
		codes: binCodes(values, edges),
		edges,
		isLog,
		size,
		isOrdered: true,
		isUnit, // each bin is one whole number
		isOpen: isUnit ? largest >= edges[size] : largest > edges[size], // the last bin has values beyond its end
		names: d3
			.range(size)
			.map((i) =>
				i === size - 1
					? `${write(edges[i])}+`
					: isUnit
						? write(edges[i])
						: writeRange(edges[i], edges[i + 1])
			),
		nameOfRange: (from, after) =>
			after >= size
				? `${write(edges[from])}+`
				: isUnit
					? after - from === 1
						? write(edges[from])
						: writeRange(edges[from], edges[after] - 1)
					: writeRange(edges[from], edges[after]),
		get: (i) => (Number.isNaN(values[i]) ? null : values[i]),
		format: write
	};
}

const toNumber = (value) => (isEmpty(value) ? NaN : +value);
export function formatNumber(value) {
	const size = Math.abs(value);
	if (size >= 1e6) return `${d3.format('.3~s')(value).replace('G', 'B')}`;
	return d3.format(
		size >= 1000
			? ',.0f'
			: size >= 100 || Number.isInteger(value)
				? ',.0f'
				: size >= 1
					? '.1~f'
					: '.2~f'
	)(value);
}

/** Turns a column into the body of a field. `dates.js` has the one for dates. */
const ENCODERS = {
	number: (column, spec) => numberOf(Float64Array.from(column, toNumber), spec),
	category: categoryField,
	list: listField,
	text: (column) => ({ get: (i) => (isEmpty(column[i]) ? null : String(column[i])) })
};
export const FIELD_TYPES = [...Object.keys(ENCODERS), 'date', 'tree'];

/** The column that a field is made from. A calculated field, whose `from` is a function, has a column of its own. */
export const sourceOf = (name, { from }) => (typeof from === 'string' ? from : name);

export const titleOf = (name) => {
	const words = name
		.replace(/([a-z\d])([A-Z])/g, '$1 $2')
		.replace(/[_.-]+/g, ' ')
		.trim()
		.toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * Turns a column into a field. `spec` contains the type and optional settings such as a label, colors or a
 * format. The code for dates is large, so it is only loaded when the data has a date.
 */
export async function makeField(name, spec, columnOf) {
	if (spec.type === 'tree') return finishField(name, spec, treeField(spec.levels.map(columnOf)));
	const encode =
		spec.type === 'date' ? (await import('./dates.js')).dateField : ENCODERS[spec.type];
	return finishField(name, spec, encode(columnOf(sourceOf(name, spec)), spec));
}

export const finishField = (name, spec, body) => ({
	name,
	spec, // what the field was made from
	type: spec.type,
	label: spec.label ?? titleOf(name),
	colors: spec.colors,
	icons: spec.icons,
	link: spec.link,
	format: (value) => (Array.isArray(value) ? value.join(', ') : String(value)),
	nameOfRange: (from, after) =>
		after - from === 1 ? body.names[from] : `${body.names[from]} – ${body.names[after - 1]}`,
	...body
});

/** One level of a tree as a category. `kind.1` contains the top-level values of `kind`. */
export function treeLevel({ codes, paths, icons, colors, label }, name, level) {
	const names = [...new Set(paths.map((path) => path[level - 1]).filter(Boolean))];
	const codeOf = new Map(names.map((value, code) => [value, code]));
	const codeOfLeaf = [
		...paths.map((path) => codeOf.get(path[level - 1]) ?? names.length),
		names.length
	];
	const own = arrayFor(names.length + 1, codes.length);
	for (let i = 0; i < codes.length; i++) own[i] = codeOfLeaf[codes[i]];
	return finishField(
		name,
		{ type: 'category', label, icons, colors },
		categoryOf({ codes: own, names, isOrdered: false })
	);
}

/** A category with only its first values, and the rest grouped into "Other". Charts use it for their colors. */
export function firstValues(field, limit) {
	if (field.size <= limit) return field;
	const codes = new Uint8Array(field.codes.length);
	const missing = limit + 1;
	for (let i = 0; i < codes.length; i++)
		codes[i] = field.codes[i] === field.size ? missing : Math.min(limit, field.codes[i]);
	return {
		...field,
		codes,
		names: [...field.names.slice(0, limit), OTHER],
		size: limit + 1,
		hasOther: true
	};
}

/** A number field with each bin split into parts, for charts that need more precision. */
export const inParts = (field, parts) => {
	const edges = finer(field.edges, parts);
	return { ...field, edges, codes: binCodes(field.values, edges), size: edges.length - 1 };
};

const FINE_STEPS = 10_000;

/** A number field with many equal bins from its smallest to its largest value, for selecting an area on a map. */
export function inFineSteps({ name, label, values }) {
	const [low = 0, high = low] = d3.extent(values);
	const top = high > low ? high : low + 1;
	const digits = Math.max(0, 3 - Math.floor(Math.log10(top - low)));
	const edges = d3.range(FINE_STEPS).map((i) => low + (i * (top - low)) / FINE_STEPS);
	return finishField(
		name,
		{ type: 'number', label },
		numberOf(values, { bins: [...edges, top], format: `,.${digits}~f` })
	);
}

/** The position of a value among the bins: 2.5 is the middle of the third bin. */
export function placeAmongBins({ edges, size }, value) {
	const bin = Math.min(size - 1, Math.max(0, d3.bisectRight(edges, value) - 1));
	const part = (value - edges[bin]) / (edges[bin + 1] - edges[bin]);
	return bin + Math.min(1, Math.max(0, part));
}
