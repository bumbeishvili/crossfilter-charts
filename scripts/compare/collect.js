/**
 * Puts the results of run.js on the site, unchanged:
 *
 *   node scripts/compare/collect.js <folder of run.js>
 *
 * The pages go to static/comparison/, next to foods.csv. The facts about each run go to src/routes/compare/runs.json.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [folder] = process.argv.slice(2);
const ROOT = new URL('../../', import.meta.url);
const PAGES = new URL('static/comparison/', ROOT);

/** The charts on each page and the number of different kinds, without the table. Counted by hand after the runs. */
const CHARTS = {
	'default-1': { charts: 18, kinds: 3 },
	'default-2': { charts: 18, kinds: 3 },
	'default-3': { charts: 18, kinds: 3 },
	'library-1': { charts: 12, kinds: 7 },
	'library-2': { charts: 13, kinds: 6 },
	'library-3': { charts: 8, kinds: 7 }
};

mkdirSync(PAGES, { recursive: true });
const runs = JSON.parse(readFileSync(join(folder, 'results.json'), 'utf8')).map(
	({ prompt, number, home, result }) => {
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
	}
);
writeFileSync(
	new URL('src/routes/compare/runs.json', ROOT),
	`${JSON.stringify(runs, null, '\t')}\n`
);
console.log(`${runs.length} pages`);
