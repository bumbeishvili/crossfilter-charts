import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as prettier from 'prettier';
import { BOARD_OPTIONS, checkConfig } from '../library/check.js';
import { storeOfColumns } from '../library/data/load.js';
import * as charts from '../library/charts.js';
import * as library from '../library/index.js';
import * as map from '../library/map.js';
import { THEMES, THEME_KEYS } from '../library/themes.js';
import { TYPES } from '../docs/texts.js';
import { CHART_TYPES } from '../scripts/docs/described.js';
import { makeDocs } from '../scripts/make-docs.js';
import { SCENES } from '../scripts/previews/scenes.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

/** A few foods with all the fields that the examples use. */
const foods = await storeOfColumns(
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
		allergens: ['Milk', 'Celery', 'Gluten|Milk'],
		kcal: [100, 200, 300],
		sugar: [1, 2, 3],
		fat: [4, 5, 6],
		protein: [7, 8, 9],
		latitude: [48.9, 40.4, 45.8],
		longitude: [2.4, -3.7, 4.8]
	},
	{
		name: 'text',
		grade: { order: ['A', 'B'] },
		kind: { type: 'tree', levels: ['group', 'subgroup'] }
	}
);

test('the docs, the schema and the types are up to date. If not, run "npm run docs"', async () => {
	const options = await prettier.resolveConfig(new URL('library/index.d.ts', root));
	const files = Object.entries(makeDocs());
	assert.equal(files.length, 6);
	for (const [path, text] of files) {
		const expected = path.endsWith('.d.ts')
			? await prettier.format(text, { ...options, parser: 'typescript' })
			: text;
		assert.equal(read(path), expected, path);
	}
});

test('the example of every chart type has no mistakes', async () => {
	const examples = Object.values(CHART_TYPES).map(({ example }) => example);
	assert.equal(examples.length, 25);
	assert.deepEqual(await checkConfig({ charts: examples }, foods), []);
});

test('the README and package.json have the right number of chart types', () => {
	const count = `${Object.keys(CHART_TYPES).length} `;
	assert.ok(JSON.parse(read('package.json')).description.includes(`${count}linked chart types`));
	assert.ok(read('README.md').includes(`${count}chart types`));
});

test('every chart class has all settings of its type', () => {
	Object.entries(CHART_TYPES).map(([type, { Chart, fields, options, shared }]) => {
		const chart = new Chart();
		[...Object.keys(fields), ...Object.keys(options), ...shared, 'height'].map((name) =>
			assert.equal(typeof chart[name], 'function', `${type}.${name}`)
		);
	});
});

test('every theme has only known keys', () => {
	Object.entries(THEMES).map(([name, theme]) =>
		Object.keys(theme).map((key) => assert.ok(THEME_KEYS.includes(key), `${name}.${key}`))
	);
});

test('the types include everything that the library exports', () => {
	const files = { index: library, charts, map };
	Object.entries(files).map(([file, exported]) => {
		const types = read(`library/${file}.d.ts`);
		Object.keys(exported)
			.filter((name) => name !== 'default')
			.map((name) =>
				assert.match(
					types,
					new RegExp(`export (class|function|const) ${name}\\b|export \\{ ${name} \\}`)
				)
			);
	});
});

test('an error in a config names the mistake and suggests a fix', async () => {
	const problemsOf = async (config) => (await checkConfig(config, foods)).join('\n');
	const expected = [
		[{ chart: [] }, /no setting "chart".*"charts"/],
		[{ theme: 'papier' }, /theme is "papier".*"paper"/],
		[{ theme: { acent: '#000' } }, /theme has no setting "acent".*"accent"/],
		[{ color: 'kcal' }, /color is "kcal", a number/],
		[{ charts: [{ type: 'donuts' }] }, /charts\[0\]\.type.*"donut"/],
		[{ charts: [{ type: 'donut' }] }, /a donut needs "field": a category/],
		[{ charts: [{ type: 'donut', field: 'grad' }] }, /not a field.*"grade"/],
		[{ charts: [{ type: 'histogram', field: 'brand' }] }, /a category with no order/],
		[
			{ charts: [{ type: 'bars', field: 'brand', colour: 'grade' }] },
			/no setting "colour".*"color"/
		],
		[{ charts: [{ type: 'number', show: 'median' }] }, /needs "field"/],
		[{ charts: [{ type: 'stream', field: 'added' }] }, /needs "color"/],
		[{ charts: [{ type: 'map', field: 'brand' }] }, /countries/],
		[{ charts: [{ type: 'bars', field: 'brand', sum: 'kcal', average: 'fat' }] }, /Use only one/],
		[{ charts: [{ type: 'table', sort: '-prise' }] }, /sort/],
		[{ charts: [{ type: 'parallel', fields: ['kcal'] }] }, /at least two/],
		[{ charts: [{ type: 'parallel', fields: ['kcal', 'brand'] }] }, /fields\[1\].*no order/],
		[{ charts: [{ type: 'dotmap', latitude: 'kcal', longitude: 'fat' }] }, /between -90 and 90/],
		[{ filters: { grad: ['A'] } }, /filters\.grad.*"grade"/]
	];
	for (const [config, pattern] of expected) assert.match(await problemsOf(config), pattern);
	assert.ok(BOARD_OPTIONS.includes('data'));
});

test('the README shows every chart type in an animated preview', () => {
	const readme = read('README.md');
	const shown = new Set(
		Object.values(SCENES).flatMap(({ charts }) => charts.map(({ type }) => type))
	);
	const headings = readme
		.match(/^### .+/gm)
		.join('\n')
		.toLowerCase();
	const missing = Object.entries(TYPES).filter(
		([type, { title }]) => !shown.has(type) || !headings.includes(title.toLowerCase())
	);
	assert.deepEqual(missing, []);
	const files = Object.keys(SCENES).flatMap((name) => [`${name}.webp`, `${name}-still.webp`]);
	assert.deepEqual(
		files.filter((file) => !readme.includes(`docs/previews/${file}`)),
		[]
	);
});
