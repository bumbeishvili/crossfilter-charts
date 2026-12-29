import * as d3 from 'd3';

/** Selecting a range of bins, for every chart with a brush. A range is [first bin, bin after the last]. */

/** The selected range of a field, or null. Separate picks count as the range from the first to the last. */
export function pickedRangeOf(store, { name, size }) {
	const selection = store.selection(name);
	if (!selection || selection.range) return selection?.range ?? null;
	const picks = selection.picks.filter((code) => code < size);
	return picks.length ? [d3.min(picks), d3.max(picks) + 1] : null;
}

/** The whole bins that are closest to two positions. The range has at least one bin. */
export function wholeBins(edges, size) {
	const [from, to] = d3.sort(edges.map((edge) => Math.max(0, Math.min(size, Math.round(edge)))));
	const first = Math.min(from, size - 1);
	return [first, Math.max(to, first + 1)];
}

/**
 * The range after a click on a bin: that bin, or null if the bin was selected already. A finger can't drag,
 * because that scrolls the page, so a second tap extends the range.
 */
export function rangeAfterClick(range, bin, isTouch) {
	if (range && bin >= range[0] && bin < range[1]) return null;
	return range && isTouch ? [Math.min(range[0], bin), Math.max(range[1], bin + 1)] : [bin, bin + 1];
}

const STEPS = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

/**
 * The range after a key: an arrow moves it, Shift and an arrow extend it, and Escape clears it, which is null.
 * Undefined means that the key does nothing. `isDown` is for bins that go from top to bottom.
 */
export function rangeAfterKey(event, range, size, { isDown = false } = {}) {
	if (event.key === 'Escape') return null;
	const isVertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
	const step = STEPS[event.key] * (isDown && isVertical ? -1 : 1);
	if (!step) return undefined;
	event.preventDefault();
	if (range && event.shiftKey)
		return [range[0], Math.min(size, Math.max(range[0] + 1, range[1] + step))];
	const bin = Math.min(size - 1, Math.max(0, range ? range[0] + step : 0));
	return [bin, bin + 1];
}
