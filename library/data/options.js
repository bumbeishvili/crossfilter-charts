import { DATE_STEP_NAMES } from './bins.js';

/** What `fields` can say about a column. `for` names the types that an option is for; without it, all. */
export const FIELD_OPTIONS = {
	type: {
		type: 'string',
		values: ['number', 'date', 'category', 'list', 'text', 'tree'],
		about: 'The type, if the one worked out from the data is wrong.'
	},
	label: { type: 'string', about: 'The name that readers see.' },
	from: { type: 'string', about: 'The column to read, if the field has another name.' },
	order: {
		for: ['category'],
		type: 'array',
		about:
			'The values in their order: `["low", "mid", "high"]`. Charts then keep it, and colours follow it.'
	},
	labels: {
		for: ['category', 'list'],
		type: 'object',
		about: 'Other names for values: `{ de: "Germany" }`.'
	},
	colors: {
		for: ['category', 'tree'],
		type: 'object',
		about: 'Fixed colours by value, or a list in the order of the values.'
	},
	icons: {
		for: ['tree', 'category'],
		type: 'object',
		about: 'Icons by value, for the headings of a treemap.'
	},
	separator: {
		for: ['list'],
		type: 'string',
		about: 'What stands between the items of a text. By default it is found, or a comma.'
	},
	levels: {
		for: ['tree'],
		type: 'array',
		about: 'The columns from the outside in: `["continent", "country", "city"]`.'
	},
	bins: {
		for: ['number'],
		type: 'number or array',
		about: 'About how many steps, or the edges of the steps themselves.'
	},
	scale: {
		for: ['number'],
		type: 'string',
		values: ['linear', 'log'],
		about: 'By default log for numbers that spread over many sizes.'
	},
	domain: {
		for: ['number'],
		type: 'array',
		about: 'The lowest and the highest value of the axis. Values outside go to its ends.'
	},
	prefix: { for: ['number'], type: 'string', about: 'Stands before the number: `"$"`.' },
	suffix: { for: ['number'], type: 'string', about: 'Stands after the number: `" kg"`.' },
	format: { for: ['number'], type: 'string', about: 'A d3-format: `",.2f"`.' },
	step: {
		for: ['date'],
		type: 'string',
		values: DATE_STEP_NAMES,
		about: 'The length of a step. By default it fits the time that the data covers.'
	},
	link: {
		for: ['text'],
		type: 'string',
		about:
			'Makes the text a link in the table: `"https://example.com/{id}"` takes the field `id` of the row, `"{value}"` the text itself.'
	}
};
