import * as d3 from 'd3';
import { FIELD_TYPES, makeField } from './fields.js';
import { inferType } from './infer.js';
import { isPacked, unpack } from './pack.js';
import { Store } from './store.js';
import { nearest } from './nearest.js';
import { FIELD_OPTIONS } from './options.js';

const HEAD = 200; // rows whose keys are read to learn the names of the columns

/** Reads a table of text into columns, without an object for every row. */
function columnsOfText(text, separator) {
	let names = [];
	let columns = [];
	d3.dsvFormat(separator).parseRows(text, (row, i) => {
		if (i === 0) {
			names = row;
			columns = names.map(() => []);
		} else columns.map((column, place) => column.push(row[place] ?? ''));
	});
	return Object.fromEntries(names.map((name, place) => [name, columns[place]]));
}

const columnsOfRows = (rows) => {
	const names = [...new Set(rows.slice(0, HEAD).flatMap(Object.keys))];
	return Object.fromEntries(names.map((name) => [name, rows.map((row) => row[name])]));
};

/** Downloads a file and tells how much of it has arrived. */
async function download(url, onProgress) {
	const response = await fetch(url);
	if (!response.ok)
		throw new Error(`The data file ${url} did not load: ${response.status} ${response.statusText}`);
	const total = +response.headers.get('content-length');
	if (!total || !onProgress) return new Uint8Array(await response.arrayBuffer());
	const chunks = [];
	let loaded = 0;
	for await (const chunk of readAll(response.body.getReader())) {
		chunks.push(chunk);
		loaded += chunk.length;
		onProgress(Math.min(1, loaded / total));
	}
	const bytes = new Uint8Array(loaded);
	chunks.reduce((at, chunk) => (bytes.set(chunk, at), at + chunk.length), 0);
	return bytes;
}

async function* readAll(reader) {
	for (let part = await reader.read(); !part.done; part = await reader.read()) yield part.value;
}

/** What the data holds: { columns } or, from a packed file, { count, bodies, specs }. */
async function read(data, onProgress) {
	if (Array.isArray(data)) return { columns: columnsOfRows(data) };
	if (typeof data === 'object' && !(data instanceof Uint8Array || data instanceof ArrayBuffer))
		return { columns: data };
	const bytes = typeof data === 'string' ? await download(data, onProgress) : new Uint8Array(data);
	const url = typeof data === 'string' ? new URL(data, document.baseURI).href : undefined;
	if (isPacked(bytes)) return unpack(bytes, url);
	const text = new TextDecoder().decode(bytes);
	if (/^\s*[[{]/.test(text)) return read(JSON.parse(text));
	const firstLine = text.slice(0, text.indexOf('\n'));
	const separator = d3.greatest([',', '\t', ';'], (sign) => firstLine.split(sign).length);
	return { columns: columnsOfText(text, separator) };
}

/** `fields: { price: 'number' }` is short for `{ price: { type: 'number' } }`. */
const specOf = (spec) => (typeof spec === 'string' ? { type: spec } : (spec ?? {}));

function checkFields(fields, names) {
	const problems = Object.entries(fields).flatMap(([name, given]) => {
		if (given === false) return [];
		const spec = specOf(given);
		const unknown = Object.keys(spec)
			.filter((option) => !(option in FIELD_OPTIONS))
			.map(
				(option) =>
					`fields.${name} has no setting "${option}". ${nearest(option, Object.keys(FIELD_OPTIONS))}`
			);
		const sources = spec.type === 'tree' ? (spec.levels ?? []) : [spec.from ?? name];
		const typeProblem = spec.type &&
			!FIELD_TYPES.includes(spec.type) && [
				`fields.${name}.type is "${spec.type}". ${nearest(spec.type, FIELD_TYPES)}`
			];
		const levelProblem = spec.type === 'tree' &&
			!spec.levels &&
			!names.includes(name) && [
				`fields.${name} is a tree, so it needs levels: the columns from the outside in, such as ["group", "kind"].`
			];
		const columnProblems = (names.includes(name) && spec.type !== 'tree' ? [] : sources)
			.filter((source) => !names.includes(source))
			.map(
				(source) =>
					`fields.${name} needs a column "${source}", which the data does not have. ${nearest(source, names)}`
			);
		return [unknown, typeProblem, levelProblem, columnProblems].flat().filter(Boolean);
	});
	if (problems.length) throw new Error(`crossfilter-charts: ${problems.join('\n')}`);
}

/**
 * Makes a store from rows, columns, a CSV, TSV or JSON file, or a packed file. The types of the fields
 * are worked out from the data. `fields` overrides them, adds trees, or leaves a column out with false.
 */
export async function loadStore(data, { fields = {}, onProgress } = {}) {
	if (data instanceof Store) return data;
	const { columns, count, packed } = await read(data, onProgress);
	if (packed) {
		checkFields(
			fields,
			packed.map(({ name }) => name)
		);
		const made = packed
			.filter(({ name }) => fields[name] !== false)
			.map(({ name, make }) => make(specOf(fields[name])));
		return new Store({ count, fields: made });
	}
	return storeOfColumns(columns, fields);
}

export function storeOfColumns(columns, fields = {}) {
	const names = Object.keys(columns);
	if (!names.length || !columns[names[0]].length)
		throw new Error('crossfilter-charts: the data has no rows.');
	checkFields(fields, names);
	const used = new Set(Object.values(fields).flatMap((spec) => spec?.levels ?? []));
	const own = names.filter((name) => !(name in fields) && !used.has(name));
	const wanted = [...Object.keys(fields).filter((name) => fields[name] !== false), ...own];
	const columnOf = (name) => columns[name];
	const made = wanted.map((name) => {
		const spec = specOf(fields[name]);
		return makeField(
			name,
			spec.type ? spec : { ...inferType(columnOf(spec.from ?? name)), ...spec },
			columnOf
		);
	});
	return new Store({ count: columns[names[0]].length, fields: made });
}
