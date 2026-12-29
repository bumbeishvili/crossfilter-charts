import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as d3 from 'd3';
import { writeOnTheWay } from '../library/charts/text.js';
import { formatNumber } from '../library/data/fields.js';

const plain = d3.format(',');

test('a number that counts up has no more decimals than the number at the end', () => {
	assert.equal(writeOnTheWay(832_258.45701, 956_129, plain), '832,258');
	assert.equal(writeOnTheWay(1832.4567, 2773.5, plain), '1,832.5');
	assert.equal(writeOnTheWay(23.71, 45, formatNumber), '24');
	assert.equal(writeOnTheWay(0.4321, 19.7, formatNumber), '0.4');
	assert.equal(writeOnTheWay(0.2345, 0.5, d3.format('.1~%')), '23%');
	const price = (value) => `$${plain(value)} per month`;
	assert.equal(writeOnTheWay(12.345, 40, price), '$12 per month');
});

test('the number at the end keeps all of its decimals', () => {
	assert.equal(writeOnTheWay(2773.5, 2773.5, plain), '2,773.5');
	assert.equal(writeOnTheWay(1_283_451, 1_283_451, formatNumber), '1.28M');
});
