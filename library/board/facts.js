import * as d3 from 'd3';
import { formatCount, formatShare } from '../charts/chart.js';

/** The most common value among the filtered rows: "Most common: Beverages (24%)". */
function mostCommon(store, field, rowsName) {
	const view = store.view({ fields: [field], names: [] });
	view.release();
	const code = d3.maxIndex(view.counts.subarray(0, field.size));
	const count = view.counts[code];
	if (!count) return null;
	const share = count / store.passing;
	const amount = share >= 0.01 ? formatShare(share) : `${formatCount(count)} ${rowsName}`;
	return { before: 'Most common:', value: field.names[code], after: `(${amount})` };
}

/**
 * The line under a card title that summarizes a field, for the rows that pass every filter:
 * { before, value, after }, where `value` is shown in bold.
 */
export function factOf(store, field, rowsName) {
	if (!field || !store.passing) return null;
	if (field.type === 'number') {
		const middle = store.measure(field.name, 'median');
		return middle === null ? null : { before: 'Median:', value: field.format(middle) };
	}
	if (field.isDate) {
		const [first, last] = [store.measure(field.name, 'min'), store.measure(field.name, 'max')];
		return first === null
			? null
			: { value: `${field.format(new Date(first))} to ${field.format(new Date(last))}` };
	}
	if (!field.size || field.nodes) return null;
	return mostCommon(store, field, rowsName);
}
