import * as d3 from 'd3';

const SAMPLE = 2000;
const DATE = /^\d{4}-\d{2}(-\d{2}([T ]\d{2}:\d{2}.*)?)?$/;
const SEPARATORS = ['|', ';'];
const MOSTLY = 0.2; // a column is a list if more than this share of its texts contains a separator
const TEXT_KINDS = 60; // a column with more distinct values than this, most of them used once, is text

export const isEmpty = (value) =>
	value === null || value === undefined || value === '' || Number.isNaN(value);

/** Up to SAMPLE non-empty values, spread evenly over the column. */
export function sampleValues(column) {
	const step = Math.max(1, Math.floor(column.length / SAMPLE));
	return d3
		.range(0, column.length, step)
		.map((i) => column[i])
		.filter((value) => !isEmpty(value));
}

/** Detects the type of a column from a sample: { type, separator? }. */
export function inferType(column) {
	const values = sampleValues(column);
	if (!values.length) return { type: 'category' };
	if (values.every(Array.isArray)) return { type: 'list' };
	if (
		values.every(
			(value) => value instanceof Date || (typeof value === 'string' && DATE.test(value))
		)
	)
		return { type: 'date' };
	if (
		values.every(
			(value) =>
				typeof value !== 'boolean' && String(value).trim() !== '' && Number.isFinite(+value)
		)
	)
		return { type: 'number' };
	const texts = values.map(String);
	const separator = SEPARATORS.find(
		(sign) => texts.filter((text) => text.includes(sign)).length > texts.length * MOSTLY
	);
	if (separator) return { type: 'list', separator };
	const kinds = new Set(texts).size;
	return { type: kinds > TEXT_KINDS && kinds > texts.length / 2 ? 'text' : 'category' };
}
