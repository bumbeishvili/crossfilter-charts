/**
 * Creates the demo data, static/data/foods*.cfc, from the Open Food Facts export.
 *
 *   curl -o food.tsv.gz https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz
 *   gunzip -c food.tsv.gz | cut -f1,4,11,19,32,42,47,54,59,60,61,62,82,90,93,94,131,151,155 \
 *     | awk -F '\t' '$9 ~ /^[a-e]$/' > graded.tsv
 *   node scripts/pack-foods.js graded.tsv
 *
 * If you filter the lines with another tool, compare the number of lines. One version of grep lost a third of them.
 *
 * The data is under the Open Database License: see static/data/LICENSE.md.
 */
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import * as d3 from 'd3';
import { storeOfColumns } from '../library/data/load.js';
import { packStore } from '../library/data/pack.js';

const COLUMNS = [
	'code',
	'created',
	'name',
	'brands',
	'labels',
	'countries',
	'allergens',
	'additives',
	'grade',
	'nova',
	'group',
	'subgroup',
	'category',
	'kcal',
	'fat',
	'saturated',
	'sugar',
	'protein',
	'salt'
];
const MOST_KCAL = 950; // pure fat has 900 in 100 g
const MOST_GRAMS = 100;
const FEWEST_FOR_KIND = 300; // a category with fewer foods is merged into its parent
const FEWEST_FOR_TAG = 50; // labels and allergens with fewer foods are left out
const UNTRANSLATED = /^[a-z]{2}:/; // the source adds a language code to names without a translation
const GROUP_NAMES = {
	'Fish Meat Eggs': 'Fish, meat, eggs',
	'Fat and sauces': 'Fats and sauces',
	'Milk and dairy products': 'Milk and dairy',
	'Teas and herbal teas and coffees': 'Teas and coffees',
	'Pizza pies and quiches': 'Pizzas, pies, quiches'
};
const PROCESSING = {
	1: 'Unprocessed',
	2: 'Kitchen ingredient',
	3: 'Processed',
	4: 'Ultra-processed'
};

const groupOf = (name) => (name === '' || name === 'unknown' ? null : (GROUP_NAMES[name] ?? name));
const listOf = (text) =>
	[...new Set(text.split(',').map((item) => item.trim()))].filter(
		(item) => item && !UNTRANSLATED.test(item)
	);
const countAll = (values) =>
	d3.rollup(
		values,
		(group) => group.length,
		(value) => value
	);

async function readRows(path) {
	const rows = [];
	for await (const line of createInterface({ input: createReadStream(path) })) {
		const cells = line.split('\t');
		rows.push(Object.fromEntries(COLUMNS.map((name, i) => [name, cells[i]])));
	}
	return rows;
}

const impossible = {};
/** Reads a number from the source. Returns null if it is missing or impossible. */
function amountOf(row, name, most, digits) {
	if (row[name] === '') return null;
	const value = +row[name];
	if (value >= 0 && value <= most) return +value.toFixed(digits);
	impossible[name] = (impossible[name] ?? 0) + 1;
	return null;
}

/** Merges brands that differ only in capital letters. The most common spelling stays. */
function brandSpellings(brands) {
	const counts = countAll(brands.filter(Boolean));
	const spellings = d3.group(counts.keys(), (brand) => brand.toLowerCase());
	return new Map(
		[...spellings].map(([key, names]) => [key, d3.greatest(names, (name) => counts.get(name))])
	);
}

const rows = await readRows(process.argv[2]);
const brands = rows.map(({ brands }) => brands.split(',')[0].trim());
const spellings = brandSpellings(brands);
const lists = Object.fromEntries(
	['labels', 'countries', 'allergens'].map((name) => [name, rows.map((row) => listOf(row[name]))])
);
const common = Object.fromEntries(
	['labels', 'allergens'].map((name) => [name, countAll(lists[name].flat())])
);
const keepCommon = (name, i) =>
	lists[name][i].filter((item) => common[name].get(item) >= FEWEST_FOR_TAG);
const categoryCounts = countAll(rows.map(({ category }) => category));
const kindOf = ({ group, subgroup, category }) => {
	const [outer, inner] = [groupOf(group), groupOf(subgroup)];
	const isClear =
		category && !UNTRANSLATED.test(category) && categoryCounts.get(category) >= FEWEST_FOR_KIND;
	const isNew = ![outer, inner].some((name) => name?.toLowerCase() === category.toLowerCase());
	return [outer, inner, outer && isClear && isNew ? category : null];
};

const foods = rows.map((row, i) => ({
	name: row.name.trim() || null,
	brand: spellings.get(brands[i].toLowerCase()) ?? null,
	grade: row.grade,
	processing: row.nova || null,
	kinds: kindOf(row),
	kcal: amountOf(row, 'kcal', MOST_KCAL, 0),
	sugar: amountOf(row, 'sugar', MOST_GRAMS, 1),
	fat: amountOf(row, 'fat', MOST_GRAMS, 1),
	saturated: amountOf(row, 'saturated', MOST_GRAMS, 1),
	protein: amountOf(row, 'protein', MOST_GRAMS, 1),
	salt: amountOf(row, 'salt', MOST_GRAMS, 2),
	additives: row.additives === '' ? null : +row.additives,
	countries: lists.countries[i],
	labels: keepCommon('labels', i),
	allergens: keepCommon('allergens', i),
	added: new Date(Math.floor(row.created / 3600) * 3_600_000),
	code: row.code
}));
// Put similar foods next to each other. This makes the file smaller.
const sorted = d3.sort(
	foods,
	({ kinds }) => kinds.join(),
	({ brand }) => brand ?? '',
	({ code }) => code
);

const per100 = { type: 'number', suffix: ' g' };
const fields = {
	name: { type: 'text', label: 'Food', link: 'https://world.openfoodfacts.org/product/{code}' },
	brand: { type: 'category', label: 'Brand' },
	grade: {
		type: 'category',
		label: 'Nutri-Score',
		order: ['a', 'b', 'c', 'd', 'e'],
		labels: { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E' }
	},
	processing: {
		type: 'category',
		label: 'Processing',
		order: ['1', '2', '3', '4'],
		labels: PROCESSING
	},
	kind: { type: 'tree', label: 'Kind of food', levels: ['group', 'subgroup', 'category'] },
	kcal: { type: 'number', label: 'Energy', suffix: ' kcal' },
	sugar: { ...per100, label: 'Sugar' },
	fat: { ...per100, label: 'Fat' },
	saturated: { ...per100, label: 'Saturated fat' },
	protein: { ...per100, label: 'Protein' },
	salt: { ...per100, label: 'Salt' },
	additives: { type: 'number', label: 'Additives' },
	countries: { type: 'list', label: 'Country' },
	labels: { type: 'list', label: 'Label' },
	allergens: { type: 'list', label: 'Allergen' },
	added: { type: 'date', label: 'Added' },
	code: { type: 'text', label: 'Barcode' }
};
const columnOf = (name) => sorted.map((food) => food[name]);
const columns = {
	...Object.fromEntries(
		Object.keys(fields)
			.filter((name) => name !== 'kind')
			.map((name) => [name, columnOf(name)])
	),
	...Object.fromEntries(
		['group', 'subgroup', 'category'].map((name, level) => [
			name,
			sorted.map(({ kinds }) => kinds[level])
		])
	)
};
const store = await storeOfColumns(columns, fields);
const files = await packStore(store, { name: 'foods', later: ['name', 'code'] });
files.map(({ name, bytes }) => writeFileSync(`static/data/${name}`, bytes));

console.log(store.count, 'foods');
console.log('left out as impossible:', impossible);
console.log(
	files.map(({ name, bytes }) => `${name} ${(bytes.length / 1e6).toFixed(1)} MB`).join('\n')
);
[...store.fields.values()].map(({ name, size }) => console.log(name, size));
