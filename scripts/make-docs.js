/**
 * Generates the docs from the lists of charts, settings and themes in the library, so that they are
 * always up to date:
 *
 *   static/llms.txt                     the guide, also shown on /docs
 *   skills/crossfilter-charts/SKILL.md  the guide as a skill for Claude Code and others
 *   static/schema.json                  the JSON schema of a config
 *   library/*.d.ts                      the TypeScript types
 *
 *   npm run docs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { ICONS } from '../library/icon-names.js';
import { KINDS, KIND_WORDS, wordsFor } from '../library/types.js';
import {
	BOARD_OPTIONS,
	CARD_OPTIONS,
	CHART_TYPES,
	FIELD_OPTIONS,
	LOOKS,
	SHARED_OPTIONS,
	THEME_OPTIONS
} from './docs/described.js';
import { chartClassesOf, mapOf, typesOf } from './docs/types.js';
import { schemaOf } from './docs/schema.js';

const root = new URL('../', import.meta.url);
const { homepage: site, license } = JSON.parse(readFileSync(new URL('package.json', root)));

const cell = (text) => String(text).replaceAll('|', '\\|').replaceAll('\n', ' ');
const tableOf = (head, rows) =>
	[head, head.map(() => '---'), ...rows]
		.map((row) => `| ${row.map(cell).join(' | ')} |`)
		.join('\n');
const code = (text) => `\`${text}\``;

/** Formats a config as JavaScript. */
function asCode(value) {
	if (Array.isArray(value)) return `[${value.map(asCode).join(', ')}]`;
	if (value && typeof value === 'object')
		return `{ ${Object.entries(value)
			.map(([name, own]) => `${name}: ${asCode(own)}`)
			.join(', ')} }`;
	return typeof value === 'string' ? `'${value}'` : String(value);
}

const valuesIn = ({ values }) => (values ? ` One of ${values.map(code).join(', ')}.` : '');
const defaultIn = (option) =>
	option.default === undefined || option.default === null
		? ''
		: ` Default: ${code(asCode(option.default))}.`;
const OPTION_HEAD = ['Setting', 'Type', 'Description'];
const optionRows = (options) =>
	Object.entries(options).map(([name, option]) => [
		code(name),
		option.type,
		option.about + valuesIn(option) + defaultIn(option)
	]);

function chartText([type, { title, use, fields, options, shared, needsColor, example }]) {
	const own = [
		...Object.entries(fields).map(
			([name, { accepts, isOptional, about }]) =>
				`- ${code(name)} (${wordsFor(accepts)}${isOptional ? ', optional' : ''}): ${about}`
		),
		...Object.entries(options).map(
			([name, option]) => `- ${code(name)}: ${option.about}${valuesIn(option)}${defaultIn(option)}`
		),
		...(shared.length
			? [
					`- Shared settings: ${shared.map(code).join(', ')}.${needsColor ? ' `color` is required, either on the chart or on the board.' : ''}`
				]
			: [])
	];
	return [
		`### ${title}: ${code(type)}`,
		use,
		['```js', asCode(example), '```'].join('\n'),
		own.join('\n')
	].join('\n\n');
}

const parts = {
	site,
	board: tableOf(OPTION_HEAD, optionRows(BOARD_OPTIONS)),
	fields: tableOf(
		['Setting', 'Field types', 'Description'],
		Object.entries(FIELD_OPTIONS).map(([name, option]) => [
			code(name),
			option.for?.join(', ') ?? 'all',
			option.about + valuesIn(option)
		])
	),
	charts: Object.entries(CHART_TYPES).map(chartText).join('\n\n'),
	shared: tableOf(OPTION_HEAD, optionRows(SHARED_OPTIONS)),
	card: tableOf(OPTION_HEAD, optionRows(CARD_OPTIONS)),
	icons: Object.keys(ICONS).map(code).join(', '),
	looks: tableOf(
		['Theme', 'Look'],
		Object.entries(LOOKS).map(([name, about]) => [code(name), about])
	),
	theme: tableOf(
		['Key', 'Description'],
		Object.entries(THEME_OPTIONS).map(([name, about]) => [code(name), about])
	),
	kinds: KINDS.map((kind) => `${code(kind)} (${KIND_WORDS[kind]})`).join(', ')
};

/** All generated files, by path. */
export function makeDocs() {
	const template = readFileSync(new URL('docs/guide.md', root), 'utf8');
	const guide = template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
		if (!(name in parts))
			throw new Error(`docs/guide.md asks for {{${name}}}, which nobody makes.`);
		return parts[name];
	});
	const skill = `---
name: crossfilter-charts
description: Build a dashboard, data explorer or interactive report in JavaScript where the charts filter each other (cross-filtering, linked charts, brushing), from a CSV, JSON or row data, with up to millions of rows and no backend. Use it when the user wants several charts of the same data on one page, asks to click or drag on a chart to filter the rest, or wants to replace dc.js, Crossfilter or a Tableau-style page. It has ${Object.keys(CHART_TYPES).length} chart types, among them maps, treemap, sankey, scatter, heatmap and table, and it can connect custom charts or charts from another library to the same filters.
license: ${license}
---
`;
	return {
		'static/llms.txt': `# crossfilter-charts\n\n${guide}`,
		'skills/crossfilter-charts/SKILL.md': `${skill}\n# crossfilter-charts\n\n${guide}`,
		'static/schema.json': `${JSON.stringify(schemaOf(site), null, '\t')}\n`,
		'library/index.d.ts': typesOf(),
		'library/charts.d.ts': chartClassesOf(),
		'library/map.d.ts': mapOf()
	};
}

if (process.argv[1] === new URL(import.meta.url).pathname)
	Object.entries(makeDocs()).map(([path, text]) => writeFileSync(new URL(path, root), text));
