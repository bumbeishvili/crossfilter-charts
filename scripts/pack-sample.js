/**
 * Creates the sample that the front page shows until all foods have loaded, static/data/foods-sample*.cfc:
 *
 *   node scripts/pack-sample.js
 *
 * Run it after pack-foods.js. The sample has the same bins and the same order of values as all foods, so the charts keep
 * their axes and colors when the other foods arrive.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as d3 from 'd3';
import { packStore, unpack } from '../library/data/pack.js';

const COUNT = 20_000;
const LATER = ['name', 'code'];
const FOLDER = new URL('../static/data/', import.meta.url);

const open = async (file) => {
	const { count, packed } = await unpack(new Uint8Array(readFileSync(new URL(file, FOLDER))));
	return {
		count,
		fields: packed.filter(({ name }) => !LATER.includes(name) || file !== 'foods.cfc')
	};
};

/** Every nth row, and the first and last date, so that the time axis has the same ends. */
function chooseRows(count, dates) {
	const step = count / COUNT;
	const even = d3.range(COUNT).map((i) => Math.floor(i * step));
	return d3.sort(new Set([...even, d3.minIndex(dates), d3.maxIndex(dates)]));
}

/** Leaves out the values that no row of the sample has. The others stay in the same order. */
function withoutUnused(codes, names) {
	const used = d3.sort(new Set(codes)).filter((code) => code < names.length);
	const newCodeOf = new Map(used.map((code, i) => [code, i]));
	return {
		codes: codes.map((code) => newCodeOf.get(code) ?? used.length),
		names: used.map((code) => names[code]),
		size: used.length
	};
}

const SAMPLE_OF = {
	number: (field, rows) => ({
		values: Float64Array.from(rows, (row) => field.values[row]),
		spec: { ...field.spec, bins: Array.from(field.edges) }
	}),
	date: (field, rows) => ({ values: Float64Array.from(rows, (row) => field.values[row]) }),
	text: (field, rows) => ({ get: (i) => field.get(rows[i]) }),
	tree: (field, rows) => ({ codes: rows.map((row) => field.codes[row]) }),
	category: (field, rows) =>
		withoutUnused(
			rows.map((row) => field.codes[row]),
			field.names
		),
	list: ({ codes, offsets, names }, rows) => {
		const lists = rows.map((row) => Array.from(codes.subarray(offsets[row], offsets[row + 1])));
		return {
			...withoutUnused(lists.flat(), names),
			offsets: [0, ...d3.cumsum(lists, ({ length }) => length)]
		};
	}
};

const { count, fields } = await open('foods.cfc');
const later = await Promise.all(LATER.map((name) => open(`foods-${name}.cfc`)));
const all = [...fields, ...later.flatMap((file) => file.fields)].map(({ make }) => make({}));
const rows = chooseRows(count, all.find(({ type }) => type === 'date').values);
const sampled = new Map(
	all.map((field) => [field.name, { ...field, ...SAMPLE_OF[field.type](field, rows) }])
);
const store = { count: rows.length, fields: sampled, field: (name) => sampled.get(name) };
const files = await packStore(store, { name: 'foods-sample', later: LATER });
files.map(({ name, bytes }) => {
	writeFileSync(new URL(name, FOLDER), bytes);
	console.log(name, `${(bytes.length / 1000).toFixed(0)} KB`);
});
console.log(`${rows.length} rows`);
