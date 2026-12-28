import * as d3 from 'd3';

const MOST_LISTED = 40;

/** How many letters have to change to turn one word into the other. */
function distance(a, b) {
	const first = d3.range(b.length + 1);
	return [...a].reduce(
		(above, letter, i) =>
			[...b].reduce(
				(row, other, j) => [
					...row,
					Math.min(row[j] + 1, above[j + 1] + 1, above[j] + (letter !== other))
				],
				[i + 1]
			),
		first
	)[b.length];
}

/** Help for a name that does not exist: the one that was probably meant, and all there are. */
export function nearest(name, names) {
	const word = String(name).toLowerCase();
	const best = d3.least(names, (other) => distance(word, other.toLowerCase()));
	const isClose =
		best &&
		(distance(word, best.toLowerCase()) <= Math.max(2, word.length / 3) ||
			best.toLowerCase().includes(word));
	const listed = names.length > MOST_LISTED ? [...names.slice(0, MOST_LISTED), '…'] : names;
	return `${isClose ? `Did you mean "${best}"? ` : ''}Choose one of: ${listed.join(', ')}.`;
}
