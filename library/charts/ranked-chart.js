import * as d3 from 'd3';
import { Chart } from './chart.js';

/** The values of a category or list, largest first. Selected values are always shown. */
export class RankedChart extends Chart {
	openViews() {
		return [this.openView([this.getState().field])];
	}

	/** One item for each shown value: the selected ones, and the largest of the ones that are `wanted`. */
	ranked(room, isWanted = () => true) {
		const { views, field: name } = this.getState();
		const [view] = views;
		const field = this.fieldOf(name);
		const picks = this.picksOf(name).filter((code) => code < field.size);
		const found = d3
			.range(field.size)
			.filter((code) => !picks.includes(code) && isWanted(field.names[code]));
		const amounts = this.amountsOf(view);
		const best = field.isOrdered ? found : largest(found, amounts, room);
		const shown = [...picks, ...best].slice(0, Math.max(room, picks.length && 1));
		const sorted = field.isOrdered ? d3.sort(shown) : d3.sort(shown, (code) => -amounts(code));
		return sorted.map((code) => ({
			id: code,
			name: field.names[code],
			...this.amountOf(view, code)
		}));
	}

	/** The value of each code without the color split, for finding the largest ones quickly. */
	amountsOf({ counts, sums, known, parts }) {
		const { sum, average } = this.getState();
		if (average) return (code) => (known[code] ? sums[code] / known[code] : -Infinity);
		const amounts = sum ? sums : counts;
		return (code) => {
			let total = 0;
			for (let part = 0; part < parts; part++) total += amounts[code * parts + part];
			return total;
		};
	}
}

/** Finds the codes with the largest values without sorting all of them. */
function largest(codes, amounts, count) {
	const best = [];
	codes.map((code) => {
		const amount = amounts(code);
		if (best.length === count && amount <= best.at(-1).amount) return;
		const place = d3.bisector((d) => -d.amount).right(best, -amount);
		best.splice(place, 0, { code, amount });
		if (best.length > count) best.pop();
	});
	return best.map(({ code }) => code);
}
