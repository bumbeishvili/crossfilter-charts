import { toTime } from './dates.js';
import { inferType, isEmpty } from './infer.js';
import { nearest } from './nearest.js';

/** Calculated fields, whose `from` is a function of a row. This file is only loaded when a config has one. */

const READERS = { number: Number, date: (value) => new Date(toTime(value)) };

/**
 * Functions that read a cell of each column by its row number. Numbers and dates are converted, because a CSV file
 * has them as text. Empty cells are undefined, so that a calculation with one gives NaN and not a wrong number.
 */
const cellsOfColumns = (columns, fields) =>
	Object.fromEntries(
		Object.entries(columns).map(([name, column]) => {
			// A field with `from` describes another column than the one with its name.
			const { type, from } = fields[name] ?? {};
			const given = typeof fields[name] === 'string' ? fields[name] : from ? undefined : type;
			const read = READERS[given ?? inferType(column).type] ?? ((value) => value);
			return [name, (i) => (isEmpty(column[i]) ? undefined : read(column[i]))];
		})
	);

/** The same for a packed file. A field is only unpacked when a function reads it. */
const cellsOfPacked = (packed) =>
	Object.fromEntries(
		packed.map(({ name, make }) => {
			let field;
			return [
				name,
				(i) => {
					field ??= make({});
					if (field.load)
						throw new Error(
							`crossfilter-charts: a calculated field can't read "${name}", because its text is in a separate file. Remove it from "later" in packStore.`
						);
					return field.get(i) ?? undefined;
				}
			];
		})
	);

/** The prototype of a row, which is only asked for names that the row doesn't have. */
const strangerTo = (field, names) =>
	new Proxy(Object.prototype, {
		get: (target, name) => {
			if (typeof name === 'symbol' || name in target) return target[name];
			throw new Error(
				`crossfilter-charts: fields.${field}.from reads "${name}", which is not in the data. ${nearest(name, names)}`
			);
		}
	});

function calculate(field, write, count, cells) {
	const names = Object.keys(cells);
	let i = 0;
	const row = Object.create(
		strangerTo(field, names),
		Object.fromEntries(names.map((name) => [name, { enumerable: true, get: () => cells[name](i) }]))
	);
	const column = new Array(count);
	for (; i < count; i++) {
		const value = write(row);
		// Dividing by zero gives Infinity, which has no place on an axis.
		column[i] = typeof value === 'number' && !Number.isFinite(value) ? null : value;
	}
	if (column.every(isEmpty))
		throw new Error(
			`crossfilter-charts: fields.${field}.from returns no value for any row. Check that the function has a "return".`
		);
	return column;
}

/** The columns of the calculated fields. A function can also read the calculated fields before its own. */
export function calculatedColumns(fields, { columns, packed, count }) {
	const cells = packed ? cellsOfPacked(packed) : cellsOfColumns(columns, fields);
	return Object.fromEntries(
		Object.entries(fields)
			.filter(([, spec]) => typeof spec?.from === 'function')
			.map(([field, { from }]) => {
				const column = calculate(field, from, count, cells);
				cells[field] ??= (i) => column[i] ?? undefined;
				return [field, column];
			})
	);
}
