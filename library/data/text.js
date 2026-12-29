import * as d3 from 'd3';

const SEPARATORS = [',', '\t', ';'];

/**
 * Parses CSV or TSV into columns, without creating an object for every row. The separator is the one that
 * splits the first line into the most parts.
 */
export function columnsOfText(text) {
	const firstLine = text.slice(0, text.indexOf('\n'));
	const separator = d3.greatest(SEPARATORS, (sign) => firstLine.split(sign).length);
	let names = [];
	let columns = [];
	d3.dsvFormat(separator).parseRows(text, (row, i) => {
		if (i === 0) {
			names = row;
			columns = names.map(() => []);
		} else columns.map((column, place) => column.push(row[place] ?? ''));
	});
	return Object.fromEntries(names.map((name, place) => [name, columns[place]]));
}
