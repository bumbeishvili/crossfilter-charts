import * as d3 from 'd3';
import { binCodes, dateBins, finer, numberBins } from './bins.js';
import { isEmpty } from './infer.js';

/**
 * A field holds one column of the data in numbers, which is what makes a million rows fast.
 *
 *   name, label, type
 *   codes     which bin or value each row has; `size` stands for "missing"
 *   offsets   only in lists: the codes of row i are codes[offsets[i]] to codes[offsets[i + 1]]
 *   size      how many bins or values there are
 *   names     the name of each of them
 *   isOrdered neighbours belong together, so that a range can be picked
 *   get(i)    the value of row i, as it was in the data
 *   format    writes a value
 */

export const MISSING = 'No value';
export const OTHER = 'Other';
const PATH = '\u0001';

const arrayFor = (size, length) =>
	size < 256
		? new Uint8Array(length)
		: size < 65_536
			? new Uint16Array(length)
			: new Uint32Array(length);

/** Gives each different value a number: in the wanted order, else the most common first. */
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
	// A row without any item gets the code for "missing", so that it can be counted and picked too.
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

/** A tree knows its leaves by number, and has a list of all its nodes, the outer ones first. */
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
	return {
		values,
		codes: binCodes(values, edges),
		edges,
		isLog,
		size,
		isOrdered: true,
		isUnit, // each bin is one whole number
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

export function dateOf(values, spec = {}) {
	const { edges, format } = dateBins(values, spec);
	const size = edges.length - 1;
	return {
		values,
		codes: binCodes(values, edges),
		edges,
		size,
		isOrdered: true,
		isDate: true,
		names: edges.slice(0, -1).map((edge) => format(new Date(edge))),
		nameOfRange: (from, after) =>
			after - from === 1
				? format(new Date(edges[from]))
				: `${format(new Date(edges[from]))} – ${format(new Date(edges[after - 1]))}`,
		get: (i) => (Number.isNaN(values[i]) ? null : new Date(values[i])),
		format: d3.utcFormat('%-d %b %Y')
	};
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];
const HOUR = 3_600_000;

/** What can be taken from a date: `added.weekday` is the weekday of the field `added`. */
export const DATE_PARTS = {
	hour: {
		names: d3.range(24).map((hour) => `${d3.format('02')(hour)}:00`),
		codeOf: (ms) => Math.floor(ms / HOUR) % 24
	},
	weekday: { names: WEEKDAYS, codeOf: (ms) => (Math.floor(ms / (24 * HOUR)) + 3) % 7 },
	month: { names: MONTHS, codeOf: (ms) => new Date(ms).getUTCMonth() },
	year: null // its names depend on the data
};

export function datePart({ values }, part) {
	const [first, last] =
		part === 'year'
			? d3.extent(values, (ms) => (Number.isNaN(ms) ? undefined : new Date(ms).getUTCFullYear()))
			: [];
	const { names, codeOf } = DATE_PARTS[part] ?? {
		names: d3.range(first, last + 1).map(String),
		codeOf: (ms) => new Date(ms).getUTCFullYear() - first
	};
	const codes = arrayFor(names.length + 1, values.length);
	for (let i = 0; i < values.length; i++)
		codes[i] = Number.isNaN(values[i])
			? names.length
			: (codeOf(values[i]) + names.length) % names.length;
	return categoryOf({ codes, names, isOrdered: true });
}

const toNumber = (value) => (isEmpty(value) ? NaN : +value);
const CLOCK_WITHOUT_ZONE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

/** Milliseconds. A time without a zone is taken as UTC, which is also how it is shown, so it stays as written. */
function toTime(value) {
	if (isEmpty(value)) return NaN;
	if (typeof value === 'string' && CLOCK_WITHOUT_ZONE.test(value))
		return +new Date(`${value.replace(' ', 'T')}Z`);
	return +new Date(value);
}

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

const ENCODERS = {
	number: (column, spec) => numberOf(Float64Array.from(column, toNumber), spec),
	date: (column, spec) => dateOf(Float64Array.from(column, toTime), spec),
	category: categoryField,
	list: listField,
	text: (column) => ({ get: (i) => (isEmpty(column[i]) ? null : String(column[i])) })
};
export const FIELD_TYPES = [...Object.keys(ENCODERS), 'tree'];

export const titleOf = (name) => {
	const words = name
		.replace(/([a-z\d])([A-Z])/g, '$1 $2')
		.replace(/[_.-]+/g, ' ')
		.trim()
		.toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Turns a column into a field. `spec` has the type and, if wanted, a label, colours, a format and so on. */
export function makeField(name, spec, columnOf) {
	const body =
		spec.type === 'tree'
			? treeField(spec.levels.map(columnOf))
			: ENCODERS[spec.type](columnOf(spec.from ?? name), spec);
	return finishField(name, spec, body);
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

/** A tree's level as a category of its own: `kind.1` holds the outermost values of `kind`. */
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

/** A category with only its first values, and the others together as "Other". Charts take their colours from it. */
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

/** A number field with each bin cut in parts, for charts that need more than its bins tell. */
export const inParts = (field, parts) => {
	const edges = finer(field.edges, parts);
	return { ...field, edges, codes: binCodes(field.values, edges), size: edges.length - 1 };
};

/** Where a value lies among the bins: 2.5 is the middle of the third bin. */
export function placeAmongBins({ edges, size }, value) {
	const bin = Math.min(size - 1, Math.max(0, d3.bisectRight(edges, value) - 1));
	const part = (value - edges[bin]) / (edges[bin + 1] - edges[bin]);
	return bin + Math.min(1, Math.max(0, part));
}
