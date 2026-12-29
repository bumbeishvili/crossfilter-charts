import * as d3 from 'd3';

const TARGET_BINS = 36;
const TAIL = 0.995; // values above this quantile go into the last, open bin
const SKEWED = 40; // use a log scale if the maximum is this many times larger than the median
const LOG_STEPS = [1, 2, 5];

/** A sorted, evenly spaced sample of the numbers. */
function sampleOf(values, size = 20_000) {
	const step = Math.max(1, Math.floor(values.length / size));
	const sample = [];
	for (let i = 0; i < values.length; i += step)
		if (!Number.isNaN(values[i])) sample.push(values[i]);
	return Float64Array.from(sample).sort();
}

function logEdges(low, high) {
	const powers = d3.range(Math.floor(Math.log10(low)), Math.ceil(Math.log10(high)) + 1);
	const steps = powers.flatMap((power) =>
		LOG_STEPS.map((step) => +(step * 10 ** power).toPrecision(1))
	);
	return [0, ...steps.filter((edge) => edge >= low && edge <= high)];
}

/** Splits numbers into bins: [edge, edge, …]. The first and last bin also contain the values outside the edges. */
export function numberBins(values, { bins, scale, domain } = {}) {
	const sample = sampleOf(values);
	const isInteger = sample.every(Number.isInteger);
	if (Array.isArray(bins)) return { edges: bins, isLog: false, isInteger };
	if (!sample.length) return { edges: [0, 1], isLog: false, isInteger };
	const [low, high] = domain ?? [sample[0], d3.quantileSorted(sample, TAIL)];
	const middle = d3.quantileSorted(sample, 0.5);
	const isLog = scale === 'log' || (!scale && low >= 0 && middle > 0 && high / middle > SKEWED);
	if (isLog) {
		const smallest = Math.max(
			d3.quantileSorted(sample, 0.05) || middle / 100,
			isInteger ? 1 : 1e-6
		);
		return { edges: logEdges(smallest, Math.max(high, smallest * 10)), isLog: true, isInteger };
	}
	const step = Math.max(d3.tickStep(low, high, bins ?? TARGET_BINS) || 1, isInteger ? 1 : 0);
	const start = Math.floor(low / step + 1e-9);
	const count = Math.max(
		1,
		Math.ceil(high / step - 1e-9) - start + (isInteger && step === 1 ? 1 : 0)
	);
	return {
		edges: d3.range(count + 1).map((i) => +((start + i) * step).toPrecision(12)),
		isLog: false,
		isInteger
	};
}

/** The bin of each value. Missing values get the number after the last bin. */
export function binCodes(values, edges) {
	const count = edges.length - 1;
	const codes = new Uint16Array(values.length);
	const inner = edges.slice(1, -1);
	const width = edges[1] - edges[0];
	const isEven = edges.every(
		(edge, i) => !i || Math.abs(edge - edges[i - 1] - width) < width * 1e-6
	);
	for (let i = 0; i < values.length; i++) {
		const value = values[i];
		if (Number.isNaN(value)) codes[i] = count;
		else if (isEven)
			codes[i] = Math.min(count - 1, Math.max(0, Math.floor((value - edges[0]) / width + 1e-9)));
		else codes[i] = d3.bisectRight(inner, value);
	}
	return codes;
}

/** The same bins, each split into `parts` equal bins. */
export const finer = (edges, parts) => [
	...d3
		.pairs(edges)
		.flatMap(([from, to]) => d3.range(parts).map((i) => from + ((to - from) * i) / parts)),
	edges.at(-1)
];
