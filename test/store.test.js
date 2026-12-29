import assert from 'node:assert/strict';
import { test } from 'node:test';
import crossfilter from 'crossfilter2';
import * as d3 from 'd3';
import { factOf } from '../library/board/facts.js';
import { loadStore, storeOfColumns } from '../library/data/load.js';
import { packStore, unpack } from '../library/data/pack.js';
import { Store } from '../library/data/store.js';

const COUNT = 5000;
const random = d3.randomLcg(0.42);
const pickOne = (values) => values[Math.floor(random() * values.length)];
const orNothing = (share, value) => (random() < share ? null : value);

const rows = d3.range(COUNT).map((i) => ({
	id: i,
	grade: orNothing(0.1, pickOne(['a', 'b', 'c', 'd'])),
	price: orNothing(0.05, Math.round(d3.randomLogNormal.source(random)(3, 1)() * 100) / 100),
	rating: orNothing(0.05, Math.floor(random() * 6)),
	added: new Date(
		Date.UTC(2020, 0, 1) +
			Math.floor(random() * 1400) * 86_400_000 +
			3_600_000 * Math.floor(random() * 24)
	),
	tags: d3
		.range(Math.floor(random() * 4))
		.map(() => pickOne(['new', 'sale', 'local', 'organic', 'vegan'])),
	group: pickOne(['food', 'drink']),
	kind: orNothing(0.1, pickOne(['hot', 'cold', 'dry'])),
	title: `${pickOne(['Red', 'red', 'Blue', 'Ärger', 'green'])} ${pickOne(['apple', 'tea', 'soup'])} ${i % 700}`
}));
const columns = Object.fromEntries(
	Object.keys(rows[0]).map((name) => [name, rows.map((row) => row[name])])
);
const newStore = () =>
	storeOfColumns(columns, {
		grade: { type: 'category', order: ['a', 'b', 'c', 'd'] },
		tags: 'list',
		tree: { type: 'tree', levels: ['group', 'kind'] },
		title: 'text'
	});

/** The rows that pass a selection, calculated from the rows. */
const keeps = (store, name, selection) => {
	const field = store.field(name);
	return (i) => {
		const codes = field.offsets
			? Array.from(field.codes.subarray(field.offsets[i], field.offsets[i + 1]))
			: [field.codes[i]];
		if (selection.range)
			return codes.some((code) => code >= selection.range[0] && code < selection.range[1]);
		if (field.nodes)
			return selection.picks.some((id) =>
				id === null
					? field.get(i) === null
					: field.get(i) === id || field.get(i)?.startsWith(`${id} › `)
			);
		if (selection.hasAll) return selection.picks.every((pick) => codes.includes(pick));
		return codes.some((code) => selection.picks.includes(code));
	};
};

/** The counts of a view, calculated row by row. */
function countSlowly(store, filters, names, split, sum) {
	const [first, second] = names.map((name) => store.field(name));
	const splitField = split && store.field(split);
	const across = second ? second.size + 1 : 1;
	const parts = splitField ? splitField.size + 1 : 1;
	const counts = new Int32Array((first ? first.size + 1 : 1) * across * parts);
	const sums = new Float64Array(counts.length);
	const others = Object.entries(filters)
		.filter(([name, selection]) => selection && !names.includes(name))
		.map(([name, selection]) => keeps(store, name, selection));
	const codesOf = (field, i) =>
		!field
			? [0]
			: field.offsets
				? Array.from(field.codes.subarray(field.offsets[i], field.offsets[i + 1]))
				: [field.codes[i]];
	d3.range(store.count)
		.filter((i) => others.every((passes) => passes(i)))
		.map((i) =>
			d3.cross(codesOf(first, i), codesOf(second, i)).map(([a, b]) => {
				const cell = (a * across + b) * parts + (splitField ? splitField.codes[i] : 0);
				counts[cell]++;
				if (sum && !Number.isNaN(store.field(sum).values[i]))
					sums[cell] += store.field(sum).values[i];
			})
		);
	return { counts, sums };
}

test('field types are detected from the data', async () => {
	const store = await storeOfColumns(columns);
	const types = Object.fromEntries([...store.fields].map(([name, { type }]) => [name, type]));
	assert.deepEqual(types, {
		id: 'number',
		grade: 'category',
		price: 'number',
		rating: 'number',
		added: 'date',
		tags: 'list',
		group: 'category',
		kind: 'category',
		title: 'text'
	});
});

test('counts are correct after each of 300 random filter changes', async () => {
	const store = await newStore();
	const shapes = [
		{ fields: ['grade'] },
		{ fields: ['price'], split: 'grade' },
		{ fields: ['tags'], split: 'grade' },
		{ fields: ['tree'], sum: 'price' },
		{ fields: ['added.weekday', 'added.hour'] },
		{ fields: ['tags', 'grade'], sum: 'rating' },
		{ fields: ['tags', 'tags'] },
		{ fields: [], split: 'grade' },
		{ fields: ['tree.1'] }
	];
	const views = shapes.map((shape) => ({ shape, view: store.view(shape) }));
	const filters = {};
	const names = ['grade', 'price', 'tags', 'tree', 'added.weekday', 'added', 'rating', 'tree.1'];
	const randomSelection = (name) => {
		const field = store.field(name);
		if (random() < 0.25) return null;
		if (field.nodes) return { picks: [pickOne([...field.nodes.map(({ id }) => id), null])] };
		if (field.isOrdered && random() < 0.7) {
			const from = Math.floor(random() * field.size);
			return { range: [from, from + 1 + Math.floor(random() * (field.size - from))] };
		}
		const picks = d3
			.range(1 + Math.floor(random() * 2))
			.map(() => Math.floor(random() * (field.size + 1)));
		return field.offsets && random() < 0.5
			? { picks: [...new Set(picks)], hasAll: true }
			: { picks };
	};
	d3.range(300).map((round) => {
		const name = pickOne(names);
		filters[name] = randomSelection(name);
		const paused = views[round % views.length].view;
		if (round % 3 === 0) paused.pause();
		store.filter(name, filters[name]);
		if (round % 3 === 0) paused.resume();
		if (round % 10) return;
		const active = Object.entries(filters)
			.filter(([, selection]) => selection)
			.map(([field, selection]) => keeps(store, field, selection));
		const passing = d3.range(COUNT).filter((i) => active.every((passes) => passes(i)));
		assert.equal(store.passing, passing.length);
		assert.deepEqual(Array.from(store.rows()), passing);
		assert.deepEqual(store.sample(COUNT, []).sort(d3.ascending), passing);
		views.map(({ shape, view }) => {
			const slow = countSlowly(store, filters, shape.fields, shape.split, shape.sum);
			assert.deepEqual(view.counts, slow.counts);
			if (shape.sum)
				slow.sums.map((sum, cell) => assert.ok(Math.abs(sum - view.sums[cell]) < 1e-6));
		});
	});
	store.clear();
	assert.equal(store.passing, COUNT);
	assert.deepEqual(store.filtered(), []);
});

test('the counts are the same as in Crossfilter', async () => {
	const store = await newStore();
	const grade = store.view({ fields: ['grade'] });
	const price = store.view({ fields: ['price'] });
	const facts = crossfilter(d3.range(COUNT));
	const byGrade = facts.dimension((i) => store.field('grade').codes[i]);
	const byPrice = facts.dimension((i) => store.field('price').codes[i]);
	const byTag = facts.dimension(
		(i) =>
			Array.from(
				store
					.field('tags')
					.codes.subarray(store.field('tags').offsets[i], store.field('tags').offsets[i + 1])
			),
		true
	);
	const groups = [
		[byGrade.group(), grade],
		[byPrice.group(), price]
	];
	const compare = () =>
		groups.map(([group, view]) =>
			group.all().map(({ key, value }) => assert.equal(view.counts[key], value))
		);
	compare();
	store.filter('price', { range: [2, 9] });
	byPrice.filterRange([2, 9]);
	compare();
	store.filter('tags', { picks: [1, 3] });
	byTag.filterFunction((code) => code === 1 || code === 3);
	compare();
	store.filter('grade', { picks: [0] });
	byGrade.filterExact(0);
	compare();
	assert.equal(store.passing, facts.groupAll().value());
});

test('rows can be sorted by every kind of field, with missing values last', async () => {
	const store = await newStore();
	const plain = (value) =>
		value === null || value.length === 0
			? null
			: value instanceof Date
				? +value
				: typeof value === 'string'
					? value.trim().toLowerCase()
					: value;
	['price', 'added', 'rating', 'title'].map((name) =>
		[false, true].map((descending) => {
			const values = Array.from(store.rows({ sort: name, descending }), (i) =>
				plain(store.field(name).get(i))
			);
			const known = values.filter((value) => value !== null);
			assert.ok(values.slice(known.length).every((value) => value === null));
			const sorted = known.toSorted((a, b) => (a < b ? -1 : a > b ? 1 : 0));
			assert.deepEqual(known, descending ? sorted.toReversed() : sorted, `${name} ${descending}`);
		})
	);
	const grades = Array.from(store.rows({ sort: 'grade' }), (i) => store.field('grade').get(i));
	assert.equal(grades[0], 'a');
	assert.equal(grades.at(-1), null);
});

test('the median, minimum, maximum, average and sum are the same as in D3', async () => {
	const store = await newStore();
	store.filter('grade', { picks: [0, 1] });
	const prices = Array.from(store.rows(), (i) => store.field('price').get(i)).filter(
		(price) => price !== null
	);
	assert.equal(store.measure('price', 'median'), d3.median(prices));
	assert.equal(store.measure('price', 'min'), d3.min(prices));
	assert.equal(store.measure('price', 'max'), d3.max(prices));
	assert.ok(Math.abs(store.measure('price', 'average') - d3.mean(prices)) < 1e-9);
	assert.ok(Math.abs(store.measure('price', 'sum') - d3.sum(prices)) < 1e-6);
	store.filter('grade', { picks: [0] }).filter('price', { picks: [store.field('price').size] });
	assert.equal(store.measure('price', 'median'), null);
	assert.equal(store.measure('price', 'average'), null);
});

test('a packed store has the same data after it is opened', async () => {
	const store = await newStore();
	const [main, titles] = await packStore(store, { name: 'x', later: ['title'] });
	assert.equal(titles.name, 'x-title.cfc');
	const { count, packed } = await unpack(main.bytes, 'http://localhost/x.cfc');
	const again = new Store({ count, fields: packed.map(({ make }) => make({})) });
	['id', 'grade', 'price', 'rating', 'added', 'tags', 'tree'].map((name) => {
		assert.equal(again.field(name).label, store.field(name).label);
		assert.deepEqual(
			d3.range(COUNT).map((i) => again.field(name).get(i)),
			d3.range(COUNT).map((i) => store.field(name).get(i)),
			name
		);
	});
	assert.equal(again.field('title').isLoaded, false);
	const { packed: later } = await unpack(titles.bytes);
	assert.equal(later[0].make({}).get(17), rows[17].title);
});

test('an unknown field gives an error that suggests the closest name', async () => {
	await assert.rejects(
		storeOfColumns(columns, { prise: 'number' }),
		/needs the column "prise".*Did you mean "price"/s
	);
	await assert.rejects(storeOfColumns(columns, { price: 'nummer' }), /Did you mean "number"/);
	await assert.rejects(storeOfColumns({}), /no rows/);
});

test('the name of a bin is its number if it is one whole number, or else its range', async () => {
	const count = 40;
	const store = await storeOfColumns({
		pieces: Array.from({ length: count }, (_, i) => i % 5),
		weight: Array.from({ length: count }, (_, i) => (i % 5) + 0.5)
	});
	const nameOf = (name, range) => store.filter(name, { range }).describe(name);
	assert.equal(nameOf('pieces', [1, 2]), '1');
	assert.equal(nameOf('pieces', [1, 3]), '1–2');
	assert.match(nameOf('weight', [1, 2]), /–/);
	assert.ok(store.field('weight').names.every((name) => !/^(.+)–\1$/.test(name)));
});

test('a time without a time zone is shown as written', async () => {
	const store = await storeOfColumns({
		at: ['2024-05-31T18:20', '2024-05-31 07:00', '2024-06-01T00:30Z']
	});
	assert.deepEqual(
		[0, 1, 2].map((row) => store.field('at').get(row).toISOString().slice(0, 16)),
		['2024-05-31T18:20', '2024-05-31T07:00', '2024-06-01T00:30']
	);
});

const day = (i) => new Date(Date.UTC(2024, 0, 1 + i));
const orders = {
	price: ['2.5', '4', '', '10'], // a CSV file has text in every cell
	quantity: ['2', '3', '5', '0'],
	ordered: ['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04'],
	delivered: ['2024-01-03', '2024-01-02', '', '2024-01-09'],
	status: ['kept', 'returned', 'kept', '']
};
const calculated = {
	revenue: { from: (row) => row.price * row.quantity },
	days: { from: (row) => (row.delivered - row.ordered) / 86_400_000 },
	unit: { from: ({ revenue, quantity }) => revenue / quantity },
	inverse: { from: (row) => 1 / row.quantity },
	isKept: { from: (row) => row.status === 'kept' },
	due: { from: (row) => new Date(+row.ordered + 86_400_000) }
};
const valuesOf = (store, name) => d3.range(store.count).map((i) => store.field(name).get(i));

test('calculated fields read numbers and dates, and have no value if a cell is empty', async () => {
	const plain = await storeOfColumns(orders, calculated);
	const [file] = await packStore(await storeOfColumns(orders));
	const packed = await loadStore(file.bytes, { fields: calculated });
	for (const store of [plain, packed]) {
		assert.deepEqual(valuesOf(store, 'revenue'), [5, 12, null, 0]);
		assert.deepEqual(valuesOf(store, 'days'), [2, 0, null, 5]);
		assert.deepEqual(valuesOf(store, 'unit'), [2.5, 4, null, null]);
		assert.deepEqual(valuesOf(store, 'inverse'), [1 / 2, 1 / 3, 1 / 5, null]);
		assert.deepEqual(valuesOf(store, 'isKept'), ['Yes', 'No', 'Yes', 'No']);
		assert.deepEqual(
			valuesOf(store, 'due'),
			d3.range(4).map((i) => day(i + 1))
		);
		assert.equal(store.field('revenue').type, 'number');
		assert.equal(store.measure('revenue', 'sum'), 17);
	}
});

test('a calculated field can replace a column, or be a level of a tree', async () => {
	const store = await storeOfColumns(orders, {
		price: { from: (row) => row.price * 100 },
		size: { from: (row) => (row.quantity > 2 ? 'large' : 'small') },
		kind: { type: 'tree', levels: ['size', 'status'] }
	});
	assert.deepEqual(valuesOf(store, 'price'), [250, 400, null, 1000]);
	assert.deepEqual(valuesOf(store, 'kind'), [
		'small › kept',
		'large › returned',
		'large › kept',
		'small'
	]);
});

test('an error explains a mistake in a calculated field', async () => {
	await assert.rejects(
		storeOfColumns(orders, { revenue: { from: (row) => row.prise * row.quantity } }),
		/fields\.revenue\.from reads "prise", which is not in the data\. Did you mean "price"\?/
	);
	await assert.rejects(
		storeOfColumns(orders, { revenue: { from: () => undefined } }),
		/fields\.revenue\.from returns no value for any row/
	);
});

test('the line under a title uses the sum or average of the chart', async () => {
	const store = await storeOfColumns(
		{ kind: ['a', 'a', 'a', 'b', 'b', 'c'], price: [1, 1, 1, 10, 20, 17] },
		{ price: { prefix: '$' } }
	);
	const lineOf = (measure) => {
		const { before, value, after } = factOf(store, store.field('kind'), 'orders', measure);
		return `${before} ${value} ${after}`;
	};
	assert.equal(lineOf({}), 'Most common: a (50%)');
	assert.equal(lineOf({ sum: 'price' }), 'Highest sum of Price: b (60%)');
	assert.equal(lineOf({ average: 'price' }), 'Highest average Price: c ($17)');
	store.filter('kind', { picks: [0] });
	assert.equal(lineOf({ sum: 'price' }), 'Highest sum of Price: a (100%)');
});
