import * as d3 from 'd3';

const DOTS = '…';
let pen;
const widths = new Map();

/** The width of a text in pixels. */
export function textWidth(text, { size = 12, weight = 400, font = 'sans-serif' } = {}) {
	const key = `${weight} ${size}px ${font}|${text}`;
	if (widths.size > 20_000) widths.clear();
	if (!widths.has(key)) {
		pen ??= document.createElement('canvas').getContext('2d');
		pen.font = `${weight} ${size}px ${font}`;
		widths.set(key, pen.measureText(text).width);
	}
	return widths.get(key);
}

/** Clears the cached widths, which change when a web font loads. */
export const forgetWidths = () => widths.clear();

/** Shortens a text that is too wide, with "…" at the end. Returns an empty string if fewer than two letters fit. */
export function fitText(text, width, style) {
	if (textWidth(text, style) <= width) return text;
	const length =
		d3
			.bisector((count) => textWidth(text.slice(0, count) + DOTS, style))
			.right(d3.range(text.length), width) - 1;
	return length < 2 ? '' : text.slice(0, length).trimEnd() + DOTS;
}

/** Splits a text into lines if they fit the height. Otherwise it returns one shortened line. */
export function linesFor(text, width, height, lineHeight, style) {
	const lines = wrapText(text, width, style);
	return lines.length && lines.length * lineHeight <= height
		? lines
		: [fitText(text, width, style)];
}

/** Splits a text into lines that fit the width. Returns no lines if a word is too long. */
export function wrapText(text, width, style) {
	const fits = (line) => textWidth(line, style) <= width;
	const lines = text.split(' ').reduce((all, word) => {
		const longer = `${all.at(-1) ?? ''} ${word}`.trim();
		return all.length && fits(longer) ? [...all.slice(0, -1), longer] : [...all, word];
	}, []);
	return lines.every(fits) ? lines : [];
}

const decimalsOf = (text) => /\.(\d+)/.exec(text)?.[1].length ?? 0;

/** Writes a number that counts up or down to `end`. It has as many decimals as `end`, or fewer. */
export function writeOnTheWay(value, end, format) {
	const most = decimalsOf(format(end));
	const isShort = (text) => decimalsOf(text) <= most;
	const text = format(value);
	if (isShort(text)) return text;
	// 23.4% is the number 0.234, so a percentage needs two more decimals than its text has.
	const rounded = [most + 2, most].map((digits) => format(+value.toFixed(digits)));
	return rounded.find(isShort) ?? text;
}
