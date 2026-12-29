import { BOARD, CARD, FIELDS, LOOKS, SHARED, THEME, TYPES } from '../../docs/texts.js';
import * as check from '../../library/check.js';
import * as load from '../../library/data/load.js';
import { THEME_KEYS, THEME_NAMES } from '../../library/themes.js';
import * as library from '../../library/types.js';

/** The chart types and settings of the library together with their texts from `docs/texts.js`. */

/** Throws an error unless both lists have the same names. */
function compare(what, names, texts) {
	const without = names.filter((name) => !(name in texts));
	const unknown = Object.keys(texts).filter((name) => !names.includes(name));
	if (without.length) throw new Error(`docs/texts.js has no text for ${what} ${without}.`);
	if (unknown.length)
		throw new Error(`docs/texts.js explains ${what} ${unknown}, which don't exist.`);
}

function withTexts(what, options, texts) {
	compare(what, Object.keys(options), texts);
	return Object.fromEntries(
		Object.entries(options).map(([name, option]) => [name, { ...option, about: texts[name] }])
	);
}

const loaded = await library.loadTypes(Object.keys(TYPES));
compare('the chart types', library.typeNames(), TYPES);
compare('the board settings', check.BOARD_OPTIONS, BOARD);
compare('the field settings', load.FIELD_OPTIONS, FIELDS);
compare('the theme keys', THEME_KEYS, THEME);
compare('the themes', THEME_NAMES, LOOKS);

export const CHART_TYPES = Object.fromEntries(
	Object.entries(TYPES).map(([name, { fields, options, ...texts }]) => [
		name,
		{
			...loaded[name],
			...texts,
			fields: withTexts(`the fields of ${name}`, loaded[name].fields, fields),
			options: withTexts(`the options of ${name}`, loaded[name].options, options)
		}
	])
);
export const SHARED_OPTIONS = withTexts('the shared settings', library.SHARED_OPTIONS, SHARED);
export const CARD_OPTIONS = withTexts('the card settings', library.CARD_OPTIONS, CARD);
export { FIELDS as FIELD_OPTIONS, LOOKS, THEME as THEME_OPTIONS };
const board = {
	...BOARD,
	theme: { ...BOARD.theme, about: BOARD.theme.about.replace('{themes}', THEME_NAMES.join(', ')) }
};
export { board as BOARD_OPTIONS };
