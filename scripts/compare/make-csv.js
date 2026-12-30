/**
 * Creates the data of the comparison on /compare, foods.csv:
 *
 *   node scripts/compare/make-csv.js 50000 static/comparison/foods.csv
 *
 * It takes every nth food of the demo data. A cell with several values has | between them.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as d3 from 'd3';
import { unpack } from '../../library/data/pack.js';

const [count, path] = [Number(process.argv[2]), process.argv[3]];
const FOLDER = new URL('../../static/data/', import.meta.url);
const COLUMNS = [
	'code',
	'name',
	'brand',
	'group',
	'subgroup',
	'category',
	'grade',
	'processing',
	'kcal',
	'fat',
	'saturated',
	'sugar',
	'protein',
	'salt',
	'additives',
	'countries',
	'labels',
	'allergens',
	'added'
];

const open = (file) => unpack(new Uint8Array(readFileSync(new URL(file, FOLDER))));
const [foods, ...later] = await Promise.all(
	['foods.cfc', 'foods-name.cfc', 'foods-code.cfc'].map(open)
);
const packed = [
	...foods.packed.filter(({ name }) => !['name', 'code'].includes(name)),
	...later.flatMap((file) => file.packed)
];
const fields = new Map(packed.map(({ name, make }) => [name, make({})]));

const READ = {
	number: ({ values }, row) => (Number.isNaN(values[row]) ? '' : values[row]),
	date: ({ values }, row) =>
		Number.isNaN(values[row]) ? '' : new Date(values[row]).toISOString().slice(0, 16),
	text: (field, row) => field.get(row) ?? '',
	category: ({ codes, names, spec }, row) => spec?.labels?.[names[codes[row]]] ?? names[codes[row]],
	list: ({ codes, offsets, names }, row) =>
		Array.from(codes.subarray(offsets[row], offsets[row + 1]), (code) => names[code]).join('|')
};
const kind = fields.get('kind');
const cellOf = (name, row) => {
	const level = kind.spec.levels.indexOf(name);
	if (level !== -1) return kind.paths[kind.codes[row]]?.[level] ?? '';
	const field = fields.get(name);
	return READ[field.type](field, row) ?? '';
};

const step = foods.count / count;
const lines = d3.range(count).map((i) => {
	const row = Math.floor(i * step);
	return COLUMNS.map((name) => cellOf(name, row));
});
writeFileSync(path, d3.csvFormatRows([COLUMNS, ...lines]));
console.log(`${lines.length} foods, ${(readFileSync(path).length / 1e6).toFixed(1)} MB`);
