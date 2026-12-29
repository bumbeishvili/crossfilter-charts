import assert from 'node:assert/strict';
import test from 'node:test';
import { sizes } from '../scripts/size.js';

// In bytes, compressed with gzip. If a change needs more, first check that a page doesn't load code it never uses.
const MOST = 61_000;
const MOST_OF = { map: 77_000, dotmap: 84_000, all: 155_000 };

test('a page only downloads the code of the chart types that it shows', async () => {
	const tooLarge = Object.entries(await sizes()).filter(
		([type, bytes]) => bytes > (MOST_OF[type] ?? MOST)
	);
	assert.deepEqual(tooLarge, []);
});
