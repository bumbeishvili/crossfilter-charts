/**
 * Writes everything that describes the library from its own lists of charts, settings and themes, so that
 * the docs cannot fall behind:
 *
 *   static/llms.txt                     the guide, also shown on /docs
 *   skills/crossfilter-charts/SKILL.md  the guide as a skill for Claude Code and others
 *   static/schema.json                  the JSON schema of a config
 *   library/index.d.ts                  the TypeScript types
 *
 *   npm run docs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { BOARD_OPTIONS } from '../library/check.js';
import { FIELD_OPTIONS } from '../library/data/options.js';
import { ICONS } from '../library/icons.js';
import { THEME_NAMES, THEME_OPTIONS } from '../library/themes.js';
import {
	CARD_OPTIONS,
	CHART_TYPES,
	KINDS,
	KIND_WORDS,
	SHARED_OPTIONS,
	wordsFor
} from '../library/types.js';
import { typesOf } from './docs/types.js';
import { schemaOf } from './docs/schema.js';

const root = new URL('../', import.meta.url);
const site = JSON.parse(readFileSync(new URL('package.json', root))).homepage;

const cell = (text) => String(text).replaceAll('|', '\\|').replaceAll('\n', ' ');
const tableOf = (head, rows) =>
	[head, head.map(() => '---'), ...rows]
		.map((row) => `| ${row.map(cell).join(' | ')} |`)
		.join('\n');
const code = (text) => `\`${text}\``;

/** A config as it is written in JavaScript. */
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
		: ` By default ${code(asCode(option.default))}.`;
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
				`- ${code(name)}: ${wordsFor(accepts)}${isOptional ? ', optional' : ''}. ${about}`
		),
		...Object.entries(options).map(
			([name, option]) => `- ${code(name)}: ${option.about}${valuesIn(option)}${defaultIn(option)}`
		),
		...(shared.length
			? [
					`- Shared: ${shared.map(code).join(', ')}.${needsColor ? ' It needs a `color`, here or on the board.' : ''}`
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
	board: tableOf(['Setting', 'Type', 'What it does'], optionRows(BOARD_OPTIONS)),
	fields: tableOf(
		['Setting', 'For', 'What it does'],
		Object.entries(FIELD_OPTIONS).map(([name, option]) => [
			code(name),
			option.for?.join(', ') ?? 'all',
			option.about + valuesIn(option)
		])
	),
	charts: Object.entries(CHART_TYPES).map(chartText).join('\n\n'),
	shared: tableOf(['Setting', 'Type', 'What it does'], optionRows(SHARED_OPTIONS)),
	card: tableOf(['Setting', 'Type', 'What it does'], optionRows(CARD_OPTIONS)),
	icons: Object.keys(ICONS).map(code).join(', '),
	themes: THEME_NAMES.map(code).join(', '),
	theme: tableOf(
		['Key', 'What it is'],
		Object.entries(THEME_OPTIONS).map(([name, about]) => [code(name), about])
	),
	kinds: KINDS.map((kind) => `${code(kind)} (${KIND_WORDS[kind]})`).join(', ')
};

/** All files, by their path in the repository. */
export function makeDocs() {
	const template = readFileSync(new URL('docs/guide.md', root), 'utf8');
	const guide = template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
		if (!(name in parts))
			throw new Error(`docs/guide.md asks for {{${name}}}, which nobody makes.`);
		return parts[name];
	});
	const skill = `---
name: crossfilter-charts
description: Build a page of charts that filter each other from a CSV, JSON or rows, for up to millions of rows, with one plain config. Use for dashboards, data exploration and any set of linked charts, and to add an own chart or one of another library to the same filtering.
---
`;
	return {
		'static/llms.txt': `# crossfilter-charts\n\n${guide}`,
		'skills/crossfilter-charts/SKILL.md': `${skill}\n# crossfilter-charts\n\n${guide}`,
		'static/schema.json': `${JSON.stringify(schemaOf(site), null, '\t')}\n`,
		'library/index.d.ts': typesOf()
	};
}

if (process.argv[1] === new URL(import.meta.url).pathname)
	Object.entries(makeDocs()).map(([path, text]) => writeFileSync(new URL(path, root), text));
