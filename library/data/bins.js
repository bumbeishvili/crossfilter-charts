import * as d3 from 'd3';

const TARGET_BINS = 36;
const MOST_DATE_BINS = 160;
const TAIL = 0.995; // values above this quantile go into the last, open bin
const SKEWED = 40; // a top this many times larger than the middle asks for a log scale
const LOG_STEPS = [1, 2, 5];
const DAY = 86_400_000;

const DATE_STEPS = [
	{ interval: d3.utcHour, ms: DAY / 24, format: '%-d %b, %H:%M' },
	{ interval: d3.utcHour.every(6), ms: DAY / 4, format: '%-d %b, %H:%M' },
	{ interval: d3.utcDay, ms: DAY, format: '%-d %b %Y' },
	{ interval: d3.utcMonday, ms: 7 * DAY, format: '%-d %b %Y' },
	{ interval: d3.utcMonth, ms: 30.4 * DAY, format: '%b %Y' },
	{ interval: d3.utcMonth.every(3), ms: 91.3 * DAY, format: '%b %Y' },
	{ interval: d3.utcYear, ms: 365.25 * DAY, format: '%Y' }
];
export const DATE_STEP_NAMES = ['hour', '6 hours', 'day', 'week', 'month', 'quarter', 'year'];

/** An even sample of the values that are numbers, sorted. */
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

/** Splits numbers into bins: [edge, edge, …]. The first bin also takes what is below, the last what is above. */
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

/** Splits dates into calendar steps, short enough to show a shape and few enough to draw. */
export function dateBins(values, { step } = {}) {
	const [first, last] = d3.extent(values);
	if (first === undefined) return { edges: [0, DAY], format: d3.utcFormat('%Y') };
	const chosen = step
		? DATE_STEPS[DATE_STEP_NAMES.indexOf(step)]
		: (DATE_STEPS.find(({ ms }) => (last - first) / ms <= MOST_DATE_BINS) ?? DATE_STEPS.at(-1));
	const start = chosen.interval.floor(new Date(first));
	const starts = [start, ...chosen.interval.range(new Date(+start + 1), new Date(last + 1))];
	const end = chosen.interval.ceil(new Date(+starts.at(-1) + 1));
	return { edges: [...starts, end].map(Number), format: d3.utcFormat(chosen.format) };
}

/** Which bin each value is in. What is missing gets the number after the last bin. */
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

/** The same bins, each cut into `parts` even ones. */
export const finer = (edges, parts) => [
	...d3
		.pairs(edges)
		.flatMap(([from, to]) => d3.range(parts).map((i) => from + ((to - from) * i) / parts)),
	edges.at(-1)
];
