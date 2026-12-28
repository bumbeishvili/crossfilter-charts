import { DATE_STEP_NAMES } from './bins.js';

/**
 * The settings that `fields` accepts. `for` lists the field types that a setting applies to. Without it,
 * the setting applies to all.
 */
export const FIELD_OPTIONS = {
	type: {
		type: 'string',
		values: ['number', 'date', 'category', 'list', 'text', 'tree'],
		about: 'The field type. Set it when the detected type is wrong.'
	},
	label: { type: 'string', about: 'The name shown to readers.' },
	from: { type: 'string', about: 'The source column, if it has a different name than the field.' },
	order: {
		for: ['category'],
		type: 'array',
		about:
			'The values in order: `["low", "mid", "high"]`. Charts sort and color the values in this order.'
	},
	labels: {
		for: ['category', 'list'],
		type: 'object',
		about: 'Display names for values: `{ de: "Germany" }`.'
	},
	colors: {
		for: ['category', 'tree'],
		type: 'object',
		about: 'The color of each value, as an object or as a list in value order.'
	},
	icons: {
		for: ['tree', 'category'],
		type: 'object',
		about: 'The icon of each value, used in treemap titles.'
	},
	separator: {
		for: ['list'],
		type: 'string',
		about: 'The character between items. By default it is detected, with a comma as the fallback.'
	},
	levels: {
		for: ['tree'],
		type: 'array',
		about:
			'The columns that form the hierarchy, from the top level down: `["continent", "country", "city"]`.'
	},
	bins: {
		for: ['number'],
		type: 'number or array',
		about: 'The approximate number of bins, or a list of bin edges.'
	},
	scale: {
		for: ['number'],
		type: 'string',
		values: ['linear', 'log'],
		about: 'The scale of the bins. By default, very skewed numbers use a log scale.'
	},
	domain: {
		for: ['number'],
		type: 'array',
		about:
			'The minimum and maximum of the axis. Values outside this range are counted in the first or last bin.'
	},
	prefix: { for: ['number'], type: 'string', about: 'Text before the number, such as `"$"`.' },
	suffix: { for: ['number'], type: 'string', about: 'Text after the number, such as `" kg"`.' },
	format: { for: ['number'], type: 'string', about: 'A d3-format specifier, such as `",.2f"`.' },
	step: {
		for: ['date'],
		type: 'string',
		values: DATE_STEP_NAMES,
		about: 'The length of each time step. By default it depends on the date range.'
	},
	link: {
		for: ['text'],
		type: 'string',
		about:
			'Links the text in the table to a URL. `"https://example.com/{id}"` inserts the `id` field of the row, and `"{value}"` inserts the text itself.'
	}
};
