import assert from 'node:assert/strict';
import test from 'node:test';
import { sizes } from '../scripts/size.js';

// In bytes, compressed with gzip. If a change needs more, first check that a page doesn't load code that it
// doesn't use.
const MOST = 63_500;
const MOST_OF = { map: 77_000, dotmap: 85_000, all: 157_000 };

test('a page downloads the code of the chart types that it shows, within the size limits', async () => {
	const tooLarge = Object.entries(await sizes()).filter(
		([type, bytes]) => bytes > (MOST_OF[type] ?? MOST)
	);
	assert.deepEqual(tooLarge, []);
});
