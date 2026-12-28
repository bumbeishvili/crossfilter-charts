import * as d3 from 'd3';
import { formatCount, formatShare } from '../charts/chart.js';

/** The most common of the values that the filters keep, with its share: "Beverages, 24%". */
function mostCommon(store, field, rowsName) {
	const view = store.view({ fields: [field], names: [] });
	view.release();
	const code = d3.maxIndex(view.counts.subarray(0, field.size));
	const count = view.counts[code];
	if (!count) return null;
	const share = count / store.passing;
	const isLarge = share >= 0.01;
	return {
		value: field.names[code],
		text: isLarge
			? `in ${formatShare(share)} of ${rowsName}`
			: `has the most, ${formatCount(count)}`
	};
}

/** One line under a heading that sums a field up, for the rows that pass every filter. */
export function factOf(store, field, rowsName) {
	if (!field || !store.passing) return null;
	if (field.type === 'number') {
		const middle = store.measure(field.name, 'median');
		return middle === null ? null : { value: field.format(middle), text: 'is the median' };
	}
	if (field.isDate) {
		const [first, last] = [store.measure(field.name, 'min'), store.measure(field.name, 'max')];
		return first === null
			? null
			: { value: `${field.format(new Date(first))} to ${field.format(new Date(last))}`, text: '' };
	}
	if (!field.size || field.nodes) return null;
	return mostCommon(store, field, rowsName);
}
