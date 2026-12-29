import { MISSING } from '../data/fields.js';
import { formatCount } from './chart.js';

/** For charts that draw single rows instead of counts. */

/** Returns a function that gives the color of a row. */
export function rowColors(chart) {
	const field = chart.colorField();
	const colors = field && chart.colorsOf(field);
	return (row) => (field ? colors[field.codes[row]] : chart.getState().theme.accent);
}

/** The tooltip of a row: its name, its values in some fields, and its color. */
export function rowTip(chart, row, fields) {
	const { name, store } = chart.getState();
	const titleName = name ?? [...store.fields.values()].find(({ type }) => type === 'text')?.name;
	const titleField = titleName && chart.fieldOf(titleName);
	const colorField = chart.colorField();
	const valueOf = (field) => {
		const value = field.get(row);
		return value === null ? MISSING : field.format(value);
	};
	return {
		loading: titleField?.isLoaded === false ? titleField.load() : null,
		title: titleField?.get(row) ?? `Row ${formatCount(row + 1)}`,
		value: '',
		rows: [
			...fields.map((field) => ({ name: field.label, value: valueOf(field) })),
			...(colorField
				? [
						{
							name: colorField.label,
							color: rowColors(chart)(row),
							value: colorField.names[colorField.codes[row]] ?? MISSING
						}
					]
				: [])
		]
	};
}
