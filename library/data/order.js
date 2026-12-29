const PREFIX = 4; // letters

/**
 * Sorts row numbers by unsigned 32-bit keys, with a radix sort in four passes. It takes milliseconds for a
 * million rows.
 */
function radixSort(keys) {
	const count = keys.length;
	let rows = new Uint32Array(count);
	for (let i = 0; i < count; i++) rows[i] = i;
	let spare = new Uint32Array(count);
	for (let shift = 0; shift < 32; shift += 8) {
		const starts = new Uint32Array(257);
		for (let i = 0; i < count; i++) starts[((keys[i] >>> shift) & 255) + 1]++;
		for (let i = 0; i < 256; i++) starts[i + 1] += starts[i];
		for (let i = 0; i < count; i++) spare[starts[(keys[rows[i]] >>> shift) & 255]++] = rows[i];
		[rows, spare] = [spare, rows];
	}
	return rows;
}

/** Converts numbers to keys with the same order. Missing values get the largest key, so that they come last. */
function keysOfNumbers(values) {
	const floats = Float32Array.from(values);
	const bits = new Uint32Array(floats.buffer);
	for (let i = 0; i < bits.length; i++)
		bits[i] = Number.isNaN(floats[i])
			? 0xffffffff
			: bits[i] >>> 31
				? ~bits[i]
				: bits[i] | 0x80000000;
	return bits;
}

/** Sorts rows that have the same key but different values. Almost all of them are already in order. */
function settle(rows, values) {
	for (let place = 1; place < rows.length; place++) {
		const row = rows[place];
		let to = place;
		for (; to > 0 && values[rows[to - 1]] > values[row]; to--) rows[to] = rows[to - 1];
		rows[to] = row;
	}
	return rows;
}

/** Sorts text by its first letters. Rows with the same first letters are then sorted by the whole text. */
function sortTexts(count, get) {
	const lower = Array.from({ length: count }, (_, i) => get(i)?.trim().toLowerCase() || null);
	const keys = new Uint32Array(count);
	for (let i = 0; i < count; i++) {
		let key = lower[i] === null ? 0xffffffff : 0;
		for (let letter = 0; letter < PREFIX && lower[i] !== null; letter++)
			key = (key << 8) | Math.min(254, lower[i].charCodeAt(letter) || 0);
		keys[i] = key >>> 0;
	}
	const rows = radixSort(keys);
	for (let from = 0; from < count;) {
		let to = from + 1;
		while (to < count && keys[rows[to]] === keys[rows[from]]) to++;
		if (to - from > 1 && lower[rows[from]] !== null)
			rows.set(
				Array.from(rows.subarray(from, to)).sort((a, b) =>
					lower[a] < lower[b] ? -1 : lower[a] > lower[b] ? 1 : a - b
				),
				from
			);
		from = to;
	}
	return rows;
}

/** All row numbers sorted by a field, smallest first and missing values last. */
export function orderBy(field, count) {
	if (field.values) return settle(radixSort(keysOfNumbers(field.values)), field.values);
	if (field.type === 'text') return sortTexts(count, field.get);
	const byName = field.isOrdered
		? field.names.map((_, code) => code)
		: [...field.names.keys()].sort((a, b) => field.names[a].localeCompare(field.names[b]));
	const rank = new Uint32Array(field.size + 1).fill(0xffffffff);
	byName.map((code, place) => (rank[code] = place));
	const { codes, offsets } = field;
	const keys = new Uint32Array(count);
	for (let i = 0; i < count; i++) keys[i] = rank[codes[offsets ? offsets[i] : i]];
	return radixSort(keys);
}
