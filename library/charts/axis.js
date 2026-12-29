import * as d3 from 'd3';
import { placeAmongBins } from '../data/fields.js';

const DATE_LABEL_WIDTH = 64;
const NUMBER_LABEL_WIDTH = 52;
const GAP = 8; // between two labels
const LEVELS = 3; // number of horizontal grid lines
const BEYOND = 12; // pixels that a grid line moves past the edge when it enters or leaves
export const LABEL_SIZE = 11.5;

/**
 * The ticks of an axis along the bins of a field: [{ id, at, label }], where `at` counts bins from the
 * start. `length` is the available space in pixels, which sets the number of ticks. If a bin is one whole
 * number, its tick is centered, unless `isExact` asks for the exact position of the number.
 */
export function ticksOf(field, length, { isExact = false } = {}) {
	const { edges, size, names } = field;
	const place = (value) => placeAmongBins(field, value);
	if (field.isDate) {
		const count = Math.max(2, Math.floor(length / DATE_LABEL_WIDTH));
		return field.ticksOf(count).map(({ value, label }) => ({ id: value, at: place(value), label }));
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

/** Labels the last bin with a plus, as in "22+", if it also contains the values beyond the end of the axis. */
export function withOpenEnd(ticks, { isOpen, size, names }, positionOf, widthOf, length) {
	if (!isOpen) return ticks;
	const end = { id: 'end', at: size - 0.5, label: names.at(-1) };
	const width = widthOf(end.label);
	const start = Math.min(positionOf(end) - width / 2, length - width) - GAP;
	return [...ticks.filter((d) => positionOf(d) + widthOf(d.label) / 2 < start), end];
}

/** The round values between two values that get a horizontal grid line. */
export const levelsOf = (low, high) =>
	d3.ticks(low, high, LEVELS).filter((level) => level > 0 && Number.isFinite(level));

/** The label of a grid line: a short number of rows, or a formatted sum or average. */
export function levelLabel(chart, level) {
	const { sum, average } = chart.getState();
	if (sum || average) return chart.formatValue(level);
	return d3.format(level >= 1000 ? '~s' : '~r')(level);
}

/** Sets the left margin of a chart to the width of the labels. */
export function makeRoomForLevels(chart, levels, label) {
	const labelWidth = d3.max(levels, (level) => chart.widthOf(label(level), LABEL_SIZE)) ?? -8;
	// Keep the space for the labels when they get shorter. Otherwise every filter would move the marks.
	const { isInstant, marginLeft } = chart.getState();
	const needed = Math.ceil(labelWidth + 8);
	chart.setState({ marginLeft: isInstant ? needed : Math.max(needed, marginLeft) });
}

/** Draws the grid lines. `across` is the scale of the chart, and `lastAcross` the one before this change. */
export function drawLevels(chart, levels, label) {
	const { chart: plot, across, lastAcross = across, chartWidth, chartHeight } = chart.getState();
	const placeOn = (scale) => (d) => {
		const y = Math.max(-BEYOND, Math.min(chartHeight + BEYOND, scale(d.level)));
		return `translate(0,${y})`;
	};
	// Every line keeps its value and moves with the scale, including lines that enter or leave.
	const groups = chart.marks(
		plot._add('g.level-layer'),
		'g.level',
		levels.map((level) => ({ id: level, level })),
		{ leaveTo: (gone) => chart.animate(gone).attr('transform', placeOn(across)) }
	);
	groups
		.filter(function () {
			return !this.hasAttribute('transform');
		})
		.attr('transform', placeOn(lastAcross));
	chart.animate(groups).attr('transform', placeOn(across));
	groups
		._add('line.level-line', (d) => [d])
		.attr('x2', chartWidth)
		.attr('stroke', 'var(--cfc-line)');
	groups
		._add('text.level-label', (d) => [d])
		.attr('x', -8)
		.attr('dy', '0.34em')
		.attr('text-anchor', 'end')
		.attr('font-size', LABEL_SIZE)
		.attr('fill', 'var(--cfc-muted)')
		.text((d) => label(d.level));
}
