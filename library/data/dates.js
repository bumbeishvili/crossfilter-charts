import * as d3 from 'd3';
import { binCodes } from './bins.js';
import { arrayFor, categoryOf } from './fields.js';
import { isEmpty } from './infer.js';

/** Date fields. This file is only loaded when the data has a date. */

const MOST_DATE_BINS = 160;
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
const DATE_STEP_NAMES = ['hour', '6 hours', 'day', 'week', 'month', 'quarter', 'year'];

/** Splits dates into calendar steps, choosing a step that gives a useful number of bins. */
function dateBins(values, { step } = {}) {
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

// The first unit that a date is at the start of sets how its tick is written: 1 January as the year, noon as "12 PM".
const TICK_FORMATS = [
	[d3.utcYear, '%Y'],
	[d3.utcMonth, '%B'],
	[d3.utcSunday, '%b %d'],
	[d3.utcDay, '%a %d'],
	[d3.utcHour, '%I %p'],
	[d3.utcMinute, '%I:%M'],
	[d3.utcSecond, ':%S']
].map(([unit, format]) => [unit, d3.utcFormat(format)]);
const formatMoment = d3.utcFormat('.%L');

function tickLabel(date) {
	const [, format] = TICK_FORMATS.find(([unit]) => +unit(date) === +date) ?? [null, formatMoment];
	return format(date);
}

/** The body of a date field, from milliseconds. */
export function dateOf(values, spec = {}) {
	const { edges, format } = dateBins(values, spec);
	const size = edges.length - 1;
	return {
		values,
		codes: binCodes(values, edges),
		edges,
		size,
		isOrdered: true,
		isDate: true,
		names: edges.slice(0, -1).map((edge) => format(new Date(edge))),
		nameOfRange: (from, after) =>
			after - from === 1
				? format(new Date(edges[from]))
				: `${format(new Date(edges[from]))} – ${format(new Date(edges[after - 1]))}`,
		get: (i) => (Number.isNaN(values[i]) ? null : new Date(values[i])),
		format: d3.utcFormat('%-d %b %Y'),
		partOf: (part) => {
			if (part === 'day') return dateOf(values, { step: 'day' });
			return part in DATE_PARTS ? datePart(values, part) : undefined;
		},
		ticksOf: (count) =>
			d3
				.utcTicks(edges[0], edges.at(-1), count)
				.map((date) => ({ value: +date, label: tickLabel(date) }))
	};
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];
const HOUR = 3_600_000;

/** The fields that are derived from a date: `added.weekday` is the weekday of the field `added`. */
const DATE_PARTS = {
	hour: {
		names: d3.range(24).map((hour) => `${d3.format('02')(hour)}:00`),
		codeOf: (ms) => Math.floor(ms / HOUR) % 24
	},
	weekday: { names: WEEKDAYS, codeOf: (ms) => (Math.floor(ms / (24 * HOUR)) + 3) % 7 },
	month: { names: MONTHS, codeOf: (ms) => new Date(ms).getUTCMonth() },
	year: null // its names depend on the data
};

function datePart(values, part) {
	const [first, last] =
		part === 'year'
			? d3.extent(values, (ms) => (Number.isNaN(ms) ? undefined : new Date(ms).getUTCFullYear()))
			: [];
	const { names, codeOf } = DATE_PARTS[part] ?? {
		names: d3.range(first, last + 1).map(String),
		codeOf: (ms) => new Date(ms).getUTCFullYear() - first
	};
	const codes = arrayFor(names.length + 1, values.length);
	for (let i = 0; i < values.length; i++)
		codes[i] = Number.isNaN(values[i])
			? names.length
			: (codeOf(values[i]) + names.length) % names.length;
	return categoryOf({ codes, names, isOrdered: true });
}

const CLOCK_WITHOUT_ZONE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

/** Milliseconds. A time without a time zone is read and shown as UTC, so it appears as written. */
export function toTime(value) {
	if (isEmpty(value)) return NaN;
	if (typeof value === 'string' && CLOCK_WITHOUT_ZONE.test(value))
		return +new Date(`${value.replace(' ', 'T')}Z`);
	return +new Date(value);
}

export const dateField = (column, spec) => dateOf(Float64Array.from(column, toTime), spec);
