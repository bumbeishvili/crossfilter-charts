import * as d3 from 'd3';

const DOTS = '…';
let pen;
const widths = new Map();

/** How wide a text is on the screen, in pixels. */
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

/** Forgets the widths, which change when a web font arrives. */
export const forgetWidths = () => widths.clear();

/** The text, cut short with dots if it is too wide. Gives an empty text when not even two letters fit. */
export function fitText(text, width, style) {
	if (textWidth(text, style) <= width) return text;
	const length =
		d3
			.bisector((count) => textWidth(text.slice(0, count) + DOTS, style))
			.right(d3.range(text.length), width) - 1;
	return length < 2 ? '' : text.slice(0, length).trimEnd() + DOTS;
}

/** The text in as many lines as it needs, if they fit a room of this height, else one line that is cut short. */
export function linesFor(text, width, height, lineHeight, style) {
	const lines = wrapText(text, width, style);
	return lines.length && lines.length * lineHeight <= height
		? lines
		: [fitText(text, width, style)];
}

/** Splits a text into lines that fit the width, or gives none when a word is too long. */
export function wrapText(text, width, style) {
	const fits = (line) => textWidth(line, style) <= width;
	const lines = text.split(' ').reduce((all, word) => {
		const longer = `${all.at(-1) ?? ''} ${word}`.trim();
		return all.length && fits(longer) ? [...all.slice(0, -1), longer] : [...all, word];
	}, []);
	return lines.every(fits) ? lines : [];
}
