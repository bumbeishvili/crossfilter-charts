import assert from 'node:assert/strict';
import test from 'node:test';
import { openLink } from '../library/charts/custom.js';
import { checkConfig } from '../library/check.js';
import { addChartType, linkTo } from '../library/custom.js';
import { loadStore } from '../library/data/load.js';
import { selectionOf, valuesOf as valuesInWords } from '../library/data/selection.js';
import { loadTypes } from '../library/types.js';

const rows = [
	{ name: 'Apple', kind: 'Fruit', price: 1, color: 'red' },
	{ name: 'Pear', kind: 'Fruit', price: 2, color: 'green' },
	{ name: 'Leek', kind: 'Vegetable', price: 3, color: 'green' },
	{ name: 'Beet', kind: 'Vegetable', price: 4, color: 'red' },
	{ name: 'Milk', kind: null, price: 5, color: 'white' }
];
const fields = { name: 'text' };
const valuesOf = (items) => Object.fromEntries(items.map(({ name, value }) => [name, value]));

test('a link follows the filters of others and sets its own', async () => {
	const store = await loadStore(rows, { fields });
	const seen = [];
	const link = openLink(store, ['kind'], (now) => seen.push(now));
	const other = openLink(store, ['color'], () => {});
	assert.deepEqual(valuesOf(seen.at(-1).items), { Fruit: 2, Vegetable: 2 });
	assert.equal(seen.at(-1).items[0].share, 0.5);
	// The clean theme does not name this colour, and a chart of one's own needs it all the same.
	assert.ok(seen.at(-1).theme.land);

	link.pick(seen.at(-1).items[0]);
	assert.equal(store.passing, 2);
	// Its own filter does not change its counts, it only says which items are kept.
	assert.deepEqual(valuesOf(seen.at(-1).items), { Fruit: 2, Vegetable: 2 });
	assert.deepEqual(
		seen.at(-1).items.map(({ isOn }) => isOn),
		[true, false]
	);

	store.filter('color', { picks: [store.field('color').names.indexOf('red')] });
	assert.deepEqual(valuesOf(seen.at(-1).items), { Fruit: 1, Vegetable: 1 });
	link.pick(null);
	assert.equal(store.passing, 2);

	const count = seen.length;
	link.stop();
	other.stop();
	store.clear();
	assert.equal(seen.length, count);
	assert.equal(store.views.size, 0);
});

test('a link counts two fields, sums and colours', async () => {
	const store = await loadStore(rows, { fields });
	let now;
	const link = openLink(store, ['kind', 'color'], (next) => (now = next), { sum: 'price' });
	const cell = now.items.find(({ names }) => String(names) === 'Vegetable,red');
	assert.equal(cell.value, 4);
	link.pick(cell);
	assert.equal(store.passing, 1);
	link.pick(cell);
	assert.equal(store.passing, 5);

	openLink(store, ['kind'], (next) => (now = next), { color: 'color' });
	assert.deepEqual(
		now.items[0].parts.filter(({ value }) => value).map(({ name, value }) => [name, value]),
		[
			['red', 1],
			['green', 1]
		].sort(
			([a], [b]) => store.field('color').names.indexOf(a) - store.field('color').names.indexOf(b)
		)
	);
});

test('pairs inside a list are counted, and filter by both values', async () => {
	const baskets = [['milk', 'eggs'], ['milk', 'eggs', 'nuts'], ['milk'], ['nuts'], []];
	const store = await loadStore(baskets.map((tags, id) => ({ id, tags })));
	addChartType('pairs', {
		fields: { field: { accepts: ['list'] } },
		hasPairs: true,
		draw() {}
	});
	const { pairs } = await loadTypes(['pairs']);
	const chart = new pairs.Chart();
	chart.setState({ store, field: 'tags' });
	assert.deepEqual(
		chart.counted().map(({ name }) => name),
		['tags', 'tags']
	);

	let now;
	const link = openLink(store, ['tags', 'tags'], (next) => (now = next));
	const itemOf = (name) => now.items.find((item) => item.name === name);
	assert.deepEqual(
		['milk', 'milk + eggs', 'eggs + milk', 'nuts + milk'].map((name) => itemOf(name).value),
		[3, 2, 2, 1]
	);
	assert.equal(now.total, 7); // values in the rows, and not pairs

	link.pick(itemOf('milk + eggs'));
	assert.equal(store.passing, 2);
	assert.equal(store.describe('tags'), 'milk + eggs');
	assert.deepEqual(
		['milk', 'nuts', 'milk + eggs', 'milk + nuts'].map((name) => itemOf(name).isOn),
		[true, false, true, false]
	);
	link.pick(itemOf('milk + eggs'));
	assert.equal(store.passing, 5);

	link.pick(itemOf('milk'));
	assert.equal(store.passing, 3);
	assert.deepEqual(
		['milk', 'milk + nuts', 'eggs + nuts'].map((name) => itemOf(name).isOn),
		[true, true, false]
	);
	link.pick(null);
	assert.equal(store.passing, 5);
});

test('a list can be filtered by all of some values, in words that can be saved', async () => {
	const store = await loadStore([
		{ tags: ['a', 'b'], size: 'S' },
		{ tags: ['b'], size: 'M' }
	]);
	const tags = store.field('tags');
	store.filter('tags', selectionOf(tags, { all: ['a', 'b'] }));
	assert.equal(store.passing, 1);
	assert.deepEqual(valuesInWords(tags, store.selection('tags')), { all: ['a', 'b'] });
	store.filter('tags', selectionOf(tags, ['a', 'b']));
	assert.equal(store.passing, 2);
	assert.throws(() => selectionOf(store.field('size'), { all: ['S'] }), /one value per row/);
});

test('rows can be filtered by a test of one’s own', async () => {
	const store = await loadStore(rows, { fields });
	await store.filterRows('Has an e', (get) => get('name').includes('e'));
	assert.equal(store.passing, 4);
	store.filter('kind', { picks: [store.field('kind').names.indexOf('Fruit')] });
	assert.equal(store.passing, 2);
	await store.filterRows('Has an e', (get) => get('name').includes('ee'));
	assert.equal(store.passing, 0);
	store.clear(['kind']);
	assert.equal(store.passing, 2);
	assert.deepEqual(store.filtered(), ['Has an e']);
	await store.filterRows('Has an e', null);
	assert.equal(store.passing, 5);
	await assert.rejects(
		store.filterRows('price', () => true),
		/"price" is already the name of a field/
	);
	await assert.rejects(
		store.filterRows('x', (get) => get('prize')),
		/no field "prize"/
	);
});

test('a type of one’s own is checked like the others', async () => {
	const store = await loadStore(rows, { fields });
	addChartType('waffle', { fields: { field: { accepts: ['category'] } }, draw() {} });
	assert.deepEqual(await checkConfig({ charts: [{ type: 'waffle', field: 'kind' }] }, store), []);
	assert.match(
		(await checkConfig({ charts: [{ type: 'waffle', field: 'price' }] }, store))[0],
		/needs a category/
	);
	assert.match((await checkConfig({ charts: [{ type: 'wafle' }] }, store))[0], /waffle/);
	assert.throws(() => addChartType('donut', { draw() {} }), /already/);
	assert.throws(() => addChartType('list', {}), /needs a "draw" function/);
	assert.throws(
		() => addChartType('list', { draw() {}, fields: { field: { accepts: ['categories'] } } }),
		/category/
	);
	assert.throws(() => addChartType('list', { draw() {}, options: { store: {} } }), /"store"/);
});

test('a link can be used and stopped before its code is loaded', async () => {
	const store = await loadStore(rows, { fields });
	const seen = [];
	const link = linkTo(store, 'kind', (now) => seen.push(now));
	assert.equal(seen.length, 0);
	await link.pick({ id: store.field('kind').names.indexOf('Fruit') });
	assert.deepEqual(valuesOf(seen[0].items), { Fruit: 2, Vegetable: 2 });
	assert.equal(store.passing, 2);
	assert.equal(store.views.size, 1);

	const early = linkTo(store, 'color', () => seen.push('early'));
	await early.stop();
	assert.ok(!seen.includes('early'));
	await link.stop();
	assert.equal(store.views.size, 0);
	assert.throws(() => linkTo(store, 'colour', () => {}), /no field "colour"/);
});
