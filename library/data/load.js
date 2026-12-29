import { FIELD_TYPES, makeField, sourceOf } from './fields.js';
import { loadIcons } from '../icons.js';
import { inferType } from './infer.js';
import { Store } from './store.js';
import { nearest } from './nearest.js';

const HEAD = 200; // the number of rows to check for column names
const GZIP = [0x1f, 0x8b]; // the first bytes of a packed file

/** The settings that `fields` accepts. `docs/texts.js` explains them. */
export const FIELD_OPTIONS = [
	'type',
	'label',
	'from',
	'order',
	'labels',
	'colors',
	'icons',
	'separator',
	'levels',
	'bins',
	'scale',
	'domain',
	'prefix',
	'suffix',
	'format',
	'step',
	'link'
];

/** The code for each kind of file. A page only loads the one that its data needs. */
const readerOfText = () => import('./text.js');
const readerOfPacked = () => import('./pack.js');

const isPackedFile = (url) => /\.cfc\b/.test(url);

/** Starts to load the code for a file while the file itself is on its way, if the address shows its kind. */
function prepareFor(url) {
	if (/\.[ct]sv\b/.test(url)) readerOfText();
	if (isPackedFile(url)) readerOfPacked();
}

const columnsOfRows = (rows) => {
	const names = [...new Set(rows.slice(0, HEAD).flatMap(Object.keys))];
	return Object.fromEntries(names.map((name) => [name, rows.map((row) => row[name])]));
};

/** Downloads a file as a stream and reports the progress. */
async function download(url, onProgress) {
	const response = await fetch(url);
	if (!response.ok)
		throw new Error(
			`crossfilter-charts: could not load ${url} (${response.status} ${response.statusText}).`
		);
	const total = +response.headers.get('content-length');
	if (!total || !onProgress) return response.body;
	let loaded = 0;
	const counter = new TransformStream({
		transform(part, stream) {
			loaded += part.length;
			onProgress(Math.min(1, loaded / total));
			stream.enqueue(part);
		}
	});
	return response.body.pipeThrough(counter);
}

/** Reads the data: { columns } or, from a packed file, { count, bodies, specs }. */
async function read(data, onProgress) {
	if (Array.isArray(data)) return { columns: columnsOfRows(data) };
	if (typeof data === 'object' && !(data instanceof Uint8Array || data instanceof ArrayBuffer))
		return { columns: data };
	const url = typeof data === 'string' ? new URL(data, document.baseURI).href : undefined;
	if (url) prepareFor(url);
	const source = url ? await download(url, onProgress) : data;
	if (url && isPackedFile(url)) return (await readerOfPacked()).unpack(source, url);
	const bytes = new Uint8Array(await new Response(source).arrayBuffer());
	if (GZIP.every((byte, i) => bytes[i] === byte))
		return (await readerOfPacked()).unpack(bytes, url);
	const text = new TextDecoder().decode(bytes);
	if (/^\s*[[{]/.test(text)) return read(JSON.parse(text));
	return { columns: (await readerOfText()).columnsOfText(text) };
}

/** `fields: { price: 'number' }` is short for `{ price: { type: 'number' } }`. */
const specOf = (spec) => (typeof spec === 'string' ? { type: spec } : (spec ?? {}));

/** Whether a field is calculated by a function. */
const isCalculated = (spec) => typeof spec?.from === 'function';

/** The columns of the calculated fields. `data` has the columns of a file, or the fields of a packed one. */
const calculatedIn = async (fields, data) =>
	Object.values(fields).some(isCalculated)
		? (await import('./calculated.js')).calculatedColumns(fields, data)
		: {};

function checkFields(fields, columnNames) {
	const names = [
		...columnNames,
		...Object.keys(fields).filter((name) => isCalculated(fields[name]))
	];
	const problems = Object.entries(fields).flatMap(([name, given]) => {
		if (given === false) return [];
		const spec = specOf(given);
		const unknown = Object.keys(spec)
			.filter((option) => !FIELD_OPTIONS.includes(option))
			.map(
				(option) => `fields.${name} has no setting "${option}". ${nearest(option, FIELD_OPTIONS)}`
			);
		const sources = spec.type === 'tree' ? (spec.levels ?? []) : [sourceOf(name, spec)];
		const typeProblem = spec.type &&
			!FIELD_TYPES.includes(spec.type) && [
				`fields.${name}.type is "${spec.type}". ${nearest(spec.type, FIELD_TYPES)}`
			];
		const levelProblem = spec.type === 'tree' &&
			!spec.levels &&
			!names.includes(name) && [
				`fields.${name} is a tree and needs "levels", the columns that form the hierarchy, such as ["group", "kind"].`
			];
		const columnProblems = (names.includes(name) && spec.type !== 'tree' ? [] : sources)
			.filter((source) => !names.includes(source))
			.map(
				(source) =>
					`fields.${name} needs the column "${source}", which is not in the data. ${nearest(source, names)}`
			);
		return [unknown, typeProblem, levelProblem, columnProblems].flat().filter(Boolean);
	});
	if (problems.length) throw new Error(`crossfilter-charts: ${problems.join('\n')}`);
}

/**
 * Creates a store from rows, columns, a CSV, TSV or JSON file, or a packed file. Field types are
 * detected from the data. `fields` overrides them, adds trees, or leaves a column out with false.
 * `pause` is an async function that runs after each field of a packed file, so that a page can react meanwhile.
 */
export async function loadStore(data, { fields = {}, onProgress, pause = () => {} } = {}) {
	if (data instanceof Store) return data;
	const { columns, count, packed } = await read(data, onProgress);
	return packed ? storeOfPacked(packed, count, fields, pause) : storeOfColumns(columns, fields);
}

async function storeOfPacked(packed, count, fields, pause) {
	checkFields(
		fields,
		packed.map(({ name }) => name)
	);
	const columns = await calculatedIn(fields, { packed, count });
	const wanted = packed.filter(({ name }) => fields[name] !== false && !(name in columns));
	const made = [];
	for (const { name, make } of wanted) {
		made.push(make(specOf(fields[name])));
		await pause();
	}
	const own = Object.keys(columns).map((name) => fieldOf(name, fields, columns));
	return storeOf(count, [...(await Promise.all(own)), ...made]);
}

/** Creates the store. The icons of its values are loaded first, so that charts can draw them right away. */
async function storeOf(count, fields) {
	await loadIcons(fields.flatMap(({ icons }) => Object.values(icons ?? {})));
	return new Store({ count, fields });
}

/** Makes a field from columns. Its type is detected if the config doesn't have it. */
function fieldOf(name, fields, columns) {
	const spec = specOf(fields[name]);
	return makeField(
		name,
		spec.type ? spec : { ...inferType(columns[sourceOf(name, spec)]), ...spec },
		(source) => columns[source]
	);
}

export async function storeOfColumns(columns, fields = {}) {
	const names = Object.keys(columns);
	const count = columns[names[0]]?.length;
	if (!count) throw new Error('crossfilter-charts: the data has no rows.');
	checkFields(fields, names);
	const used = new Set(Object.values(fields).flatMap((spec) => spec?.levels ?? []));
	const own = names.filter((name) => !(name in fields) && !used.has(name));
	const wanted = [...Object.keys(fields).filter((name) => fields[name] !== false), ...own];
	const all = { ...columns, ...(await calculatedIn(fields, { columns, count })) };
	return storeOf(count, await Promise.all(wanted.map((name) => fieldOf(name, fields, all))));
}
