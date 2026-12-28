import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as prettier from 'prettier';
import { BOARD_OPTIONS, checkConfig } from '../library/check.js';
import { storeOfColumns } from '../library/data/load.js';
import * as library from '../library/index.js';
import { THEMES, THEME_OPTIONS } from '../library/themes.js';
import { CHART_TYPES } from '../library/types.js';
import { makeDocs } from '../scripts/make-docs.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

/** A few foods with all the fields that the examples use. */
const foods = storeOfColumns(
	{
		added: ['2024-01-01T10:00', '2024-02-01T11:00', '2024-03-01T12:00'],
		grade: ['A', 'B', 'A'],
		processing: ['Processed', 'Unprocessed', 'Processed'],
		brand: ['Lidl', 'Aldi', 'Lidl'],
		name: ['Milk', 'Leek', 'Bread'],
		group: ['Dairy', 'Vegetables', 'Cereals'],
		subgroup: ['Milk', 'Leeks', 'Bread'],
		labels: ['Vegan|Organic', 'Organic', 'Vegan'],
		countries: ['France', 'Spain', 'France'],
		kcal: [100, 200, 300],
		sugar: [1, 2, 3],
		fat: [4, 5, 6],
		protein: [7, 8, 9]
	},
	{
		name: 'text',
		grade: { order: ['A', 'B'] },
		kind: { type: 'tree', levels: ['group', 'subgroup'] }
	}
);

test('the docs, the schema and the types are current: run "npm run docs"', async () => {
	const options = await prettier.resolveConfig(new URL('library/index.d.ts', root));
	const files = Object.entries(makeDocs());
	assert.equal(files.length, 4);
	for (const [path, text] of files) {
		const expected = path.endsWith('.d.ts')
			? await prettier.format(text, { ...options, parser: 'typescript' })
			: text;
		assert.equal(read(path), expected, path);
	}
});

test('the example of every chart type is right', () => {
	const charts = Object.values(CHART_TYPES).map(({ example }) => example);
	assert.equal(charts.length, 19);
	assert.deepEqual(checkConfig({ charts }, foods), []);
});

test('every type draws all of its settings from the chart', () => {
	Object.entries(CHART_TYPES).map(([type, { Chart, fields, options, shared }]) => {
		const chart = new Chart();
		[...Object.keys(fields), ...Object.keys(options), ...shared, 'height'].map((name) =>
			assert.equal(typeof chart[name], 'function', `${type}.${name}`)
		);
	});
});

test('every theme has only known keys', () => {
	Object.entries(THEMES).map(([name, theme]) =>
		Object.keys(theme).map((key) => assert.ok(key in THEME_OPTIONS, `${name}.${key}`))
	);
});

test('the types name everything that the library exports', () => {
	const types = read('library/index.d.ts');
	Object.keys(library)
		.filter((name) => name !== 'default')
		.map((name) =>
			assert.match(types, new RegExp(`export (class|function|const) ${name}\\b`), name)
		);
});

test('mistakes in a config are named with what was probably meant', () => {
	const problemsOf = (config) => checkConfig(config, foods).join('\n');
	const expected = [
		[{ chart: [] }, /no setting "chart".*"charts"/],
		[{ theme: 'papier' }, /theme is "papier".*"paper"/],
		[{ theme: { acent: '#000' } }, /theme has no setting "acent".*"accent"/],
		[{ color: 'kcal' }, /color is "kcal", a number/],
		[{ charts: [{ type: 'donuts' }] }, /charts\[0\]\.type.*"donut"/],
		[{ charts: [{ type: 'donut' }] }, /a donut needs "field": a category/],
		[{ charts: [{ type: 'donut', field: 'grad' }] }, /not a field.*"grade"/],
		[{ charts: [{ type: 'histogram', field: 'brand' }] }, /a category without an order/],
		[
			{ charts: [{ type: 'bars', field: 'brand', colour: 'grade' }] },
			/no setting "colour".*"color"/
		],
		[{ charts: [{ type: 'number', show: 'median' }] }, /needs "field"/],
		[{ charts: [{ type: 'stream', field: 'added' }] }, /needs "color"/],
		[{ charts: [{ type: 'map', field: 'brand' }] }, /countries/],
		[{ charts: [{ type: 'bars', field: 'brand', sum: 'kcal', average: 'fat' }] }, /Choose one/],
		[{ charts: [{ type: 'table', sort: '-prise' }] }, /sort/],
		[{ filters: { grad: ['A'] } }, /filters\.grad.*"grade"/]
	];
	expected.map(([config, pattern]) => assert.match(problemsOf(config), pattern));
	assert.ok(Object.keys(BOARD_OPTIONS).includes('data'));
});
