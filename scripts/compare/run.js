/**
 * Gives both prompts of the comparison to Claude Code, several times each, all at the same time:
 *
 *   node scripts/compare/run.js <empty folder> <foods.csv> 3
 *   node scripts/compare/run.js <empty folder> <foods.csv> 3 library    one of the prompts
 *
 * Each run is a new Claude in a folder of its own, with only foods.csv in it. `--safe-mode` starts it without the
 * notes, skills and settings of this computer. The folder gets the whole transcript, in log.jsonl.
 */
import { spawn } from 'node:child_process';
import { copyFileSync, createWriteStream, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { randomUUID } from 'node:crypto';
import * as d3 from 'd3';
import { PROMPTS } from './prompts.js';

const [folder, data, runs, only] = process.argv.slice(2);
const MODEL = 'claude-opus-5-6';
const { HOME, PATH, USER, TMPDIR, CLAUDE_CONFIG_DIR } = process.env;
const ENVIRONMENT = { HOME, PATH, USER, TMPDIR, CLAUDE_CONFIG_DIR, LANG: 'en_US.UTF-8' };
const OPTIONS = [
	...['--safe-mode', '--permission-mode', 'auto', '--model', MODEL, '--no-session-persistence'],
	...['--disallowedTools', 'Bash(sudo:*)', 'Bash(rm -rf:*)'],
	...['--output-format', 'stream-json', '--verbose']
];

function run([prompt, number]) {
	const home = resolve(folder, randomUUID()); // the name says nothing about the test
	const project = join(home, 'foods');
	mkdirSync(project, { recursive: true });
	copyFileSync(data, join(project, 'foods.csv'));
	const log = createWriteStream(join(home, 'log.jsonl'));
	const claude = spawn('claude', ['-p', PROMPTS[prompt], ...OPTIONS], {
		cwd: project,
		env: ENVIRONMENT,
		stdio: ['ignore', 'pipe', 'inherit']
	});
	let result;
	createInterface({ input: claude.stdout }).on('line', (line) => {
		log.write(`${line}\n`);
		if (line.includes('"type":"result"')) result = JSON.parse(line);
	});
	return new Promise((done) =>
		claude.on('close', () => {
			console.log(
				prompt,
				number,
				home,
				result?.subtype,
				`${Math.round(result?.duration_ms / 1000)} s`
			);
			done({ prompt, number, home, result });
		})
	);
}

const jobs = d3.cross(only ? [only] : Object.keys(PROMPTS), d3.range(1, Number(runs) + 1));
const results = await Promise.all(jobs.map(run));
writeFileSync(join(folder, 'results.json'), JSON.stringify(results, null, '\t'));
