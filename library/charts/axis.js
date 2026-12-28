import * as d3 from 'd3';
import { placeAmongBins } from '../data/fields.js';

const DATE_LABEL_WIDTH = 64;
const NUMBER_LABEL_WIDTH = 52;
const GAP = 8; // between two labels

/**
 * The ticks of an axis along the bins of a field: [{ id, at, label }], where `at` counts bins from the
 * start. `length` is the available space in pixels, which sets the number of ticks. If a bin is one whole
 * number, its tick is centered, unless `isExact` asks for the exact position of the number.
 */
export function ticksOf(field, length, { isExact = false } = {}) {
	const { edges, size, names } = field;
	const place = (value) => placeAmongBins(field, value);
	if (field.isDate) {
		const scale = d3.scaleUtc().domain([edges[0], edges.at(-1)]);
		const count = Math.max(2, Math.floor(length / DATE_LABEL_WIDTH));
		const format = scale.tickFormat(count);
		return scale.ticks(count).map((date) => ({ id: +date, at: place(+date), label: format(date) }));
	}
	if (!edges) return names.map((name, code) => ({ id: code, at: code + 0.5, label: name }));
	if (field.isLog)
		return edges.slice(0, -1).map((edge, i) => ({ id: i, at: i, label: field.format(edge) }));
	const count = Math.max(2, Math.floor(length / NUMBER_LABEL_WIDTH));
	const write = (value) => field.format(value);
	if (field.isUnit && !isExact)
		return d3
			.ticks(edges[0], edges[size - 1], count)
			.filter(Number.isInteger)
			.map((value) => ({ id: value, at: value - edges[0] + 0.5, label: write(value) }));
	return d3
		.ticks(edges[0], edges[size], count)
		.map((value) => ({ id: value, at: place(value), label: write(value) }));
}

/**
 * Removes labels that would overlap the previous one. `widthOf` measures a label, `positionOf` places it.
 * A label at the end is moved inwards to stay inside `length`.
 */
export function withRoom(ticks, positionOf, widthOf, length = Infinity) {
	return ticks.reduce((kept, tick) => {
		const last = kept.at(-1);
		const start = (d) => Math.min(positionOf(d) - widthOf(d.label) / 2, length - widthOf(d.label));
		return last && start(tick) < start(last) + widthOf(last.label) + GAP ? kept : [...kept, tick];
	}, []);
}
