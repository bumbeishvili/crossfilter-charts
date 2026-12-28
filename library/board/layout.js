import * as d3 from 'd3';

const COLUMNS = 12;
const HALF = 6;

/** Puts cards into rows of 12 columns, in their order. */
const rowsOf = (cards, widthOf) =>
	cards.reduce((rows, card) => {
		const row = rows.at(-1);
		const isFull = !row || d3.sum(row, widthOf) + widthOf(card) > COLUMNS;
		return isFull ? [...rows, [card]] : [...rows.slice(0, -1), [...row, card]];
	}, []);

/**
 * How many columns each card takes: { wide, medium }. Cards without a width of their own grow, so that no
 * row has a hole at its end. `medium` is for tablets, where a row holds one card or two.
 */
export function layOut(cards) {
	const wide = rowsOf(cards, ({ width }) => width).flatMap((row) => {
		const left = COLUMNS - d3.sum(row, ({ width }) => width);
		const flexible = row.filter(({ isFixed }) => !isFixed);
		if (!flexible.length || !left) return row.map(({ width }) => width);
		return row.map((card) => {
			const place = flexible.indexOf(card);
			if (place < 0) return card.width;
			return (
				card.width + Math.floor(left / flexible.length) + (place < left % flexible.length ? 1 : 0)
			);
		});
	});
	const medium = rowsOf(cards, ({ width }) => (width > HALF ? COLUMNS : HALF)).flatMap((row) =>
		row.map(() => (row.length > 1 ? HALF : COLUMNS))
	);
	return cards.map((card, i) => ({ wide: wide[i], medium: medium[i] }));
}
