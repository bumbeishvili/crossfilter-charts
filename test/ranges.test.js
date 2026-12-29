import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rangeAfterClick, rangeAfterKey, wholeBins } from '../library/charts/ranges.js';
import { storeOfColumns } from '../library/data/load.js';

const press = (key, shiftKey = false) => ({ key, shiftKey, preventDefault: () => {} });

test('a dragged range has one or more whole bins of the field', () => {
	assert.deepEqual(wholeBins([2.4, 5.6], 10), [2, 6]);
	assert.deepEqual(wholeBins([5.6, 2.4], 10), [2, 6]);
	assert.deepEqual(wholeBins([3.1, 3.2], 10), [3, 4]);
	assert.deepEqual(wholeBins([-4, 20], 10), [0, 10]);
	assert.deepEqual(wholeBins([10, 10], 10), [9, 10]);
});

test('a click selects a bin or clears the range, and a second tap extends it', () => {
	assert.deepEqual(rangeAfterClick(null, 3, false), [3, 4]);
	assert.equal(rangeAfterClick([2, 5], 3, false), null);
	assert.deepEqual(rangeAfterClick([2, 5], 7, false), [7, 8]);
	assert.deepEqual(rangeAfterClick([2, 5], 7, true), [2, 8]);
});

test('the arrow keys move and extend a range, and Escape clears it', () => {
	assert.deepEqual(rangeAfterKey(press('ArrowRight'), [2, 3], 10), [3, 4]);
	assert.deepEqual(rangeAfterKey(press('ArrowUp'), [9, 10], 10), [9, 10]);
	assert.deepEqual(rangeAfterKey(press('ArrowUp'), [2, 3], 10, { isDown: true }), [1, 2]);
	assert.deepEqual(rangeAfterKey(press('ArrowRight', true), [2, 3], 10), [2, 4]);
	assert.equal(rangeAfterKey(press('Escape'), [2, 3], 10), null);
	assert.equal(rangeAfterKey(press('a'), [2, 3], 10), undefined);
});

test('a number in fine steps can select a small area', async () => {
	const latitude = [41.7151, 41.7152, 41.7251, -36.8, 64.1, null];
	const store = await storeOfColumns({ latitude }, { latitude: 'number' });
	const { edges, size } = store.field('latitude.fine');
	assert.equal(size, 10_000);
	assert.equal(edges[0], -36.8);
	assert.equal(edges.at(-1), 64.1);
	const binOf = (value) => Math.floor(((value - edges[0]) / (edges.at(-1) - edges[0])) * size);
	store.filter('latitude.fine', { range: [binOf(41.7151), binOf(41.7152) + 1] });
	assert.deepEqual([...store.rows()], [0, 1]);
	store.filter('latitude.fine', { range: [size - 1, size] });
	assert.deepEqual([...store.rows()], [4]);
});
