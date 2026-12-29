import * as d3 from 'd3';
import { categoryOf, finishField, listOf, numberOf, treeOf } from './fields.js';

/**
 * A packed file stores the fields of a store as binary numbers, which are smaller than JSON and don't need
 * parsing. It is gzipped, and starts with the length of a JSON header that describes the arrays.
 */

const MARK = 'CFC1';
const ARRAYS = { u8: Uint8Array, u16: Uint16Array, u32: Uint32Array };
const PRECISIONS = [1, 10, 100, 1000];
const SECOND = 1000;

const smallestFor = (largest) => (largest < 0xff ? 'u8' : largest < 0xffff ? 'u16' : 'u32');

/** Groups the first bytes of all numbers, then the second bytes, and so on, because gzip compresses that better. */
function toPlanes(array) {
	const size = array.BYTES_PER_ELEMENT;
	const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
	const planes = new Uint8Array(bytes.length);
	for (let i = 0; i < array.length; i++)
		for (let plane = 0; plane < size; plane++)
			planes[plane * array.length + i] = bytes[i * size + plane];
	return planes;
}

function fromPlanes(planes, type, length) {
	const array = new ARRAYS[type](length);
	const bytes = new Uint8Array(array.buffer);
	const size = array.BYTES_PER_ELEMENT;
	for (let i = 0; i < length; i++)
		for (let plane = 0; plane < size; plane++) bytes[i * size + plane] = planes[plane * length + i];
	return array;
}

/** Stores numbers as integers: (value - low) * precision, with the largest number of the type for "missing". */
function packNumbers(values, precisions) {
	const [low = 0, high = 0] = d3.extent(values);
	const isExact = (precision) => {
		for (let i = 0; i < values.length; i++)
			if (
				!Number.isNaN(values[i]) &&
				Math.abs(Math.round(values[i] * precision) - values[i] * precision) > 1e-6
			)
				return false;
		return true;
	};
	const precision = precisions.find(isExact) ?? precisions.at(-1);
	const type = smallestFor(Math.ceil((high - low) * precision));
	const array = new ARRAYS[type](values.length);
	const missing = 2 ** (array.BYTES_PER_ELEMENT * 8) - 1;
	for (let i = 0; i < values.length; i++)
		array[i] = Number.isNaN(values[i]) ? missing : Math.round((values[i] - low) * precision);
	return { array, type, low, precision };
}

function unpackNumbers(array, { low, precision }) {
	const values = new Float64Array(array.length);
	const missing = 2 ** (array.BYTES_PER_ELEMENT * 8) - 1;
	const start = Math.round(low * precision);
	for (let i = 0; i < array.length; i++)
		values[i] = array[i] === missing ? NaN : (array[i] + start) / precision;
	return values;
}

const asType = (type, values) => ({ type, array: ARRAYS[type].from(values) });
const pickCodes = (codes, size) => asType(smallestFor(size + 1), codes);

function packTexts(get, count) {
	const encoder = new TextEncoder();
	const texts = d3.range(count).map((i) => encoder.encode(get(i) ?? ''));
	const letters = new Uint8Array(d3.sum(texts, ({ length }) => length));
	texts.reduce((at, text) => (letters.set(text, at), at + text.length), 0);
	const lengths = asType(
		smallestFor(d3.max(texts, ({ length }) => length)),
		texts.map(({ length }) => length)
	);
	return { letters: { type: 'u8', array: letters }, lengths };
}

/** The arrays and names that a field stores in the file. */
function partsOf(field, count) {
	const { type } = field;
	if (type === 'number' || type === 'date') {
		const {
			array,
			type: arrayType,
			low,
			precision
		} = packNumbers(
			field.values,
			type === 'date' ? [1 / SECOND / 3600, 1 / SECOND / 60, 1 / SECOND, 1] : PRECISIONS
		);
		return { arrays: { values: { type: arrayType, array } }, low, precision };
	}
	if (type === 'text') return { arrays: packTexts(field.get, count) };
	const arrays = { codes: pickCodes(field.codes, field.size) };
	if (type === 'list')
		arrays.lengths = asType(
			smallestFor(d3.max(d3.pairs(field.offsets, (a, b) => b - a))),
			d3.pairs(field.offsets, (a, b) => b - a)
		);
	return {
		arrays,
		names: type === 'tree' ? undefined : field.names,
		paths: field.paths,
		isOrdered: field.isOrdered
	};
}

const bytesOf = async (stream) => new Uint8Array(await new Response(stream).arrayBuffer());
const streamOf = (bytes) => new Blob([bytes]).stream();

async function writeFile(fields, count) {
	const blocks = [];
	let start = 0;
	const described = fields.map((field) => {
		const { arrays, ...facts } = partsOf(field, count);
		const places = Object.entries(arrays).map(([name, { type, array }]) => {
			blocks.push(toPlanes(array));
			const place = { type, length: array.length, start };
			start += array.byteLength;
			return [name, place];
		});
		return { name: field.name, spec: field.spec, ...facts, arrays: Object.fromEntries(places) };
	});
	return { described, blocks };
}

async function join(head, blocks) {
	const text = new TextEncoder().encode(MARK + JSON.stringify(head));
	const file = new Uint8Array(4 + text.length + d3.sum(blocks, ({ length }) => length));
	new DataView(file.buffer).setUint32(0, text.length);
	[text, ...blocks].reduce((at, block) => (file.set(block, at), at + block.length), 4);
	return bytesOf(streamOf(file).pipeThrough(new CompressionStream('gzip')));
}

/**
 * Packs a store into files. The fields named in `later` go into files of their own, which load when a
 * chart first shows them. Returns [{ name, bytes }], the main file first.
 */
export async function packStore(store, { name = 'data', later = [] } = {}) {
	const fields = [...store.fields.values()].filter((field) => field.spec);
	const { described, blocks } = await writeFile(
		fields.filter((field) => !later.includes(field.name)),
		store.count
	);
	const apart = later.map((fieldName) => ({
		field: store.field(fieldName),
		file: `${name}-${fieldName}.cfc`
	}));
	const files = await Promise.all(
		apart.map(async ({ field, file }) => {
			const own = await writeFile([field], store.count);
			return {
				name: file,
				bytes: await join({ count: store.count, fields: own.described }, own.blocks)
			};
		})
	);
	const head = {
		count: store.count,
		fields: [
			...described,
			...apart.map(({ field, file }) => ({ name: field.name, spec: field.spec, file }))
		]
	};
	return [{ name: `${name}.cfc`, bytes: await join(head, blocks) }, ...files];
}

function textBody({ letters, lengths }) {
	const decoder = new TextDecoder();
	const offsets = new Uint32Array(lengths.length + 1);
	for (let i = 0; i < lengths.length; i++) offsets[i + 1] = offsets[i] + lengths[i];
	return {
		get: (i) => (lengths[i] ? decoder.decode(letters.subarray(offsets[i], offsets[i + 1])) : null)
	};
}

/** A text field in a separate file. It has no values until `load` has finished. */
function laterText({ name, file, spec }, url, own) {
	const field = finishField(name, { ...spec, ...own }, { get: () => null, isLoaded: false });
	field.load = () =>
		(field.loading ??= fetch(new URL(file, url)).then(async (response) => {
			if (!response.ok)
				throw new Error(`crossfilter-charts: could not load ${file} (${response.status}).`);
			const { packed } = await unpack(response.body);
			field.get = packed[0].make({}).get;
			field.isLoaded = true;
		}));
	return field;
}

const BODIES = {
	number: ({ arrays, facts, spec }) => numberOf(unpackNumbers(arrays.values, facts), spec),
	text: ({ arrays }) => textBody(arrays),
	tree: ({ arrays, facts }) => treeOf({ codes: arrays.codes, paths: facts.paths }),
	category: ({ arrays, facts }) =>
		categoryOf({ codes: arrays.codes, names: facts.names, isOrdered: facts.isOrdered }),
	list: ({ arrays, facts }) => {
		const offsets = new Uint32Array(arrays.lengths.length + 1);
		for (let i = 0; i < arrays.lengths.length; i++) offsets[i + 1] = offsets[i] + arrays.lengths[i];
		return listOf({ codes: arrays.codes, offsets, names: facts.names });
	}
};

/**
 * Opens a packed file, from its bytes or from a download: { count, packed: [{ name, make }] }. `make` accepts the
 * field settings from the config. A download is unzipped part by part as it arrives, because unzipping a large file
 * at once would block the page.
 */
export async function unpack(source, url) {
	const stream = source instanceof ReadableStream ? source : streamOf(source);
	const file = await bytesOf(stream.pipeThrough(new DecompressionStream('gzip')));
	const length = new DataView(file.buffer).getUint32(0);
	const text = new TextDecoder().decode(file.subarray(4, 4 + length));
	if (!text.startsWith(MARK))
		throw new Error('crossfilter-charts: this gzip file was not created by packStore.');
	const head = JSON.parse(text.slice(MARK.length));
	const blocks = file.subarray(4 + length);
	const arrayAt = ({ type, start, length: size }) =>
		fromPlanes(blocks.subarray(start, start + size * ARRAYS[type].BYTES_PER_ELEMENT), type, size);
	const bodies = { ...BODIES };
	if (head.fields.some(({ spec }) => spec.type === 'date')) {
		const { dateOf } = await import('./dates.js');
		bodies.date = ({ arrays, facts, spec }) => dateOf(unpackNumbers(arrays.values, facts), spec);
	}
	const packed = head.fields.map((facts) => ({
		name: facts.name,
		make: (own) => {
			if (facts.file) return laterText(facts, url, own);
			const spec = { ...facts.spec, ...own, type: facts.spec.type };
			const arrays = Object.fromEntries(
				Object.entries(facts.arrays).map(([name, place]) => [name, arrayAt(place)])
			);
			return finishField(facts.name, spec, bodies[spec.type]({ arrays, facts, spec }));
		}
	}));
	return { count: head.count, packed };
}
