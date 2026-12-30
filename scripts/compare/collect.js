/**
 * Puts the results of run.js on the site, unchanged:
 *
 *   node scripts/compare/collect.js <folder of run.js> <another folder>
 *
 * If two folders have the same run, it takes the one from the last folder. The pages go to static/comparison/, next
 * to foods.csv. The facts about each run go to src/routes/compare/runs.json.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as d3 from 'd3';

const folders = process.argv.slice(2);
const ROOT = new URL('../../', import.meta.url);
const PAGES = new URL('static/comparison/', ROOT);

/**
 * The charts on each page and the number of different kinds, counted by hand after the runs. Tables and single numbers
 * don't count. A table with columns of bars has one chart for each of these columns.
 */
const CHARTS = {
	'default-1': { charts: 12, kinds: 3 },
	'default-2': { charts: 11, kinds: 4 },
	'default-3': { charts: 10, kinds: 3 },
	'library-1': { charts: 26, kinds: 12 },
	'library-2': { charts: 23, kinds: 12 },
	'library-3': { charts: 24, kinds: 10 }
};

mkdirSync(PAGES, { recursive: true });
const results = folders.flatMap((folder) =>
	JSON.parse(readFileSync(join(folder, 'results.json'), 'utf8'))
);
const latest = d3.rollup(
	results,
	(same) => same.at(-1),
	({ prompt, number }) => `${prompt}-${number}`
);
const runs = [...latest.values()].map(({ prompt, number, home, result }) => {
	const name = `${prompt}-${number}`;
	const page = join(home, 'foods', 'index.html');
	copyFileSync(page, new URL(`${name}.html`, PAGES));
	return {
		prompt,
		number,
		seconds: Math.round(result.duration_ms / 1000),
		dollars: Number(result.total_cost_usd.toFixed(2)),
		lines: readFileSync(page, 'utf8').trimEnd().split('\n').length,
		...CHARTS[name]
	};
});
writeFileSync(
	new URL('src/routes/compare/runs.json', ROOT),
	`${JSON.stringify(runs, null, '\t')}\n`
);
console.log(`${runs.length} pages`);
