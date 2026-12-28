import * as d3 from 'd3';
import { MISSING } from './fields.js';
import { nearest } from './nearest.js';

/**
 * Converts filters between values and codes. Filters are written as:
 *   numbers and dates   [from, to], with null for an open end. The range is rounded to the bins.
 *   others              a value or a list of values. In a tree: "Drinks" or "Drinks › Juice".
 *   lists               also { all: [value, …] }, for rows that have all of the values.
 */
export function selectionOf(field, value) {
	if (value === null || value === undefined) return null;
	if (field.edges && Array.isArray(value) && value.length === 2) {
		const { edges, size, isDate, isUnit } = field;
		const asNumber = (side) => (isDate ? +new Date(side) : +side);
		const [from, to] = value;
		const first = from === null ? 0 : closest(edges, asNumber(from));
		const last = to === null ? size : closest(edges, asNumber(to) + (isUnit ? 1 : 0));
		const start = Math.min(first, size - 1);
		return { range: [start, Math.max(start + 1, Math.min(size, last))] };
	}
	if (value.all) return allOf(field, value.all);
	const values = Array.isArray(value) ? value : [value];
	return { picks: values.map((one) => codeOf(field, one)) };
}

const MOST_NEEDED = 31; // the store uses one bit for each value

function allOf(field, values) {
	const picks = [...new Set(values.map((one) => codeOf(field, one)))];
	if (!field.offsets)
		throw new Error(
			`crossfilter-charts: "${field.name}" has one value per row. Only list fields can be filtered with { all: […] }.`
		);
	if (picks.length > MOST_NEEDED)
		throw new Error(`crossfilter-charts: { all: […] } accepts up to ${MOST_NEEDED} values.`);
	return { picks, hasAll: true };
}

const closest = (edges, value) => d3.minIndex(edges, (edge) => Math.abs(edge - value));

function codeOf(field, value) {
	if (value === null || value === MISSING) return field.nodes ? null : field.size;
	const names = field.nodes ? field.nodes.map(({ id }) => id) : field.names;
	const code = names.findIndex(
		(name) => name === String(value) || name.toLowerCase() === String(value).toLowerCase()
	);
	if (code < 0)
		throw new Error(
			`crossfilter-charts: "${field.name}" has no value "${value}". ${nearest(value, names)}`
		);
	return field.nodes ? names[code] : code;
}

/** Converts a selection back to plain values that can be saved. */
export function valuesOf(field, selection) {
	if (!selection) return null;
	if (selection.picks) {
		const values = selection.picks.map((pick) =>
			field.nodes ? pick : (field.names[pick] ?? null)
		);
		return selection.hasAll ? { all: values } : values;
	}
	const [from, after] = selection.range;
	if (!field.edges) return field.names.slice(from, after);
	const { edges, size, isDate, isUnit } = field;
	const write = (value) => (isDate ? new Date(value).toISOString() : value);
	return [
		from === 0 ? null : write(edges[from]),
		after === size ? null : write(edges[after] - (isUnit ? 1 : 0))
	];
}
