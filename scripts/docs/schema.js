import { ICONS } from '../../library/icon-names.js';
import { THEME_NAMES } from '../../library/themes.js';
import { wordsFor } from '../../library/types.js';
import {
	BOARD_OPTIONS,
	CARD_OPTIONS,
	CHART_TYPES,
	FIELD_OPTIONS,
	SHARED_OPTIONS,
	THEME_OPTIONS
} from './described.js';

const FIELD = { type: 'string' };
/** The JSON schema of each type that an option can have. */
const SHAPES = {
	string: { type: 'string' },
	number: { type: 'number' },
	boolean: { type: 'boolean' },
	object: { type: 'object' },
	array: { type: 'array' },
	'number or array': { type: ['number', 'array'] },
	'string or function': { type: 'string' }, // JSON has no functions
	field: FIELD,
	fields: { type: 'array', items: FIELD },
	icon: { enum: Object.keys(ICONS) },
	data: { type: ['string', 'array', 'object'] },
	theme: {
		anyOf: [
			{ enum: THEME_NAMES },
			{
				type: 'object',
				properties: Object.fromEntries(
					Object.entries(THEME_OPTIONS).map(([name, description]) => [name, { description }])
				),
				additionalProperties: false
			}
		]
	}
};

const propertyOf = (option) => ({
	...SHAPES[option.type],
	...(option.values ? { enum: option.values } : {}),
	description: option.about
});
const propertiesOf = (options) =>
	Object.fromEntries(Object.entries(options).map(([name, option]) => [name, propertyOf(option)]));

function chartSchema([type, { title, use, fields, options, shared }]) {
	const taken = Object.fromEntries(shared.map((name) => [name, SHARED_OPTIONS[name]]));
	const roles = Object.entries(fields).map(([name, { accepts, about }]) => [
		name,
		{ ...FIELD, description: `The name of ${wordsFor(accepts)} field. ${about}` }
	]);
	const { color, ...others } = propertiesOf(taken);
	return {
		title,
		description: use,
		type: 'object',
		properties: {
			type: { const: type },
			...Object.fromEntries(roles),
			...propertiesOf(options),
			...others,
			...(color ? { color: { ...color, type: ['string', 'null'] } } : {}),
			...propertiesOf(CARD_OPTIONS)
		},
		required: [
			'type',
			...Object.entries(fields)
				.filter(([, { isOptional }]) => !isOptional)
				.map(([name]) => name)
		],
		additionalProperties: false
	};
}

/** The JSON schema of a config. Types added with `addChartType` are allowed. */
export function schemaOf(site) {
	const properties = propertiesOf(BOARD_OPTIONS);
	return {
		$schema: 'https://json-schema.org/draft/2020-12/schema',
		$id: `${site}/schema.json`,
		title: 'The config of crossfilterCharts',
		type: 'object',
		properties: {
			...properties,
			color: { ...properties.color, type: ['string', 'null'] },
			fields: {
				...properties.fields,
				additionalProperties: {
					anyOf: [
						{ const: false },
						{ enum: FIELD_OPTIONS.type.values },
						{
							type: 'object',
							properties: propertiesOf(FIELD_OPTIONS),
							additionalProperties: false
						}
					]
				}
			},
			charts: {
				...properties.charts,
				items: {
					oneOf: [
						...Object.entries(CHART_TYPES).map(chartSchema),
						{
							title: 'A custom chart type',
							type: 'object',
							properties: { type: { type: 'string', not: { enum: Object.keys(CHART_TYPES) } } },
							required: ['type']
						}
					]
				}
			}
		},
		required: ['data'],
		additionalProperties: false
	};
}
