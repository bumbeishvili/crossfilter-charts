import * as d3 from 'd3';
import { formatCount, formatShare } from '../charts/chart.js';

/**
 * The largest value among the filtered rows, by the measure of the chart: "Most common: Beverages (24%)" or
 * "Highest sum of Revenue: Office (77%)".
 */
function largest(store, field, rowsName, { sum, average }) {
	const measured = store.field(sum ?? average);
	const view = store.view({ fields: [field], sum: measured, names: [] });
	view.release();
	const { counts, sums = counts, known } = view;
	const amounts = (average ? sums.map((total, i) => total / known[i]) : sums).subarray(
		0,
		field.size
	);
	const code = d3.maxIndex(amounts);
	const amount = amounts[code];
	if (!amount) return null;
	const all = sum ? store.measure(sum, 'sum') : store.passing;
	// A share needs a total. Averages have none, and sums with negative numbers have none.
	const share = average || d3.min(amounts) < 0 ? 0 : amount / all;
	const text = measured ? measured.format(amount) : `${formatCount(amount)} ${rowsName}`;
	return {
		before: measured ? `Highest ${sum ? 'sum of' : 'average'} ${measured.label}:` : 'Most common:',
		value: field.names[code],
		after: `(${share >= 0.01 ? formatShare(share) : text})`
	};
}

/**
 * The summary line of a field, for the rows that pass every filter. Returns { before, value, after }, and the
 * page shows `value` in bold. `measure` has the `sum` or `average` of the chart.
 */
export function factOf(store, field, rowsName, measure = {}) {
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
	return largest(store, field, rowsName, measure);
}
