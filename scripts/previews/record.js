/**
 * Records the animated previews of the README, docs/previews/*.webp:
 *
 *   node scripts/previews/record.js              all scenes
 *   node scripts/previews/record.js dates map    some of them
 *
 * For people who turned animations off, it also saves a still picture of the last step, docs/previews/*-still.webp.
 * The clock of the page stands still between two pictures, so every animation is smooth however long a picture takes.
 * This needs Playwright, which is not a dependency of this project, and img2webp from https://developers.google.com/speed/webp.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as d3 from 'd3';
import { createServer } from 'vite';
import { SCENES } from './scenes.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = join(ROOT, 'docs/previews');
const WIDTH = 1000; // the board has several columns from 980 pixels
const DENSITY = 1.6;
const FRAME_MS = 1000 / 15;
// Lossy pictures would leave marks on the white areas, and they are as large.
const ENCODING = ['-near_lossless', '20', '-kmax', '1000', '-loop', '0', '-lossless'];
const MOVE_MS = 700; // the pointer moves to a chart
const DRAG_MS = 1100;
const PRESS_MS = 130;
const BETWEEN_MS = 700; // two presses of a zoom button
const READ_MS = 1500; // the result stays on the screen
const REST = [WIDTH - 60, 16]; // the place of the pointer before the first step
const START_MS = 900; // before the first step, and after the last one

/** Runs in the page: a point on a mark that a press reaches, because the middle of an arc can be outside of it. */
function pointOn({ chart, name }) {
	const card = document.querySelector(`.cfc-card[data-type="${chart}"]`);
	const mark = [...card.querySelectorAll('[role=button], button')].find((each) =>
		(each.getAttribute('aria-label') ?? each.textContent).startsWith(name)
	);
	if (!mark) throw new Error(`The ${chart} has no "${name}".`);
	const { x, y, width, height } = mark.getBoundingClientRect();
	const steps = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9];
	const spots = steps.flatMap((down) =>
		steps.map((across) => [x + width * across, y + height * down])
	);
	const spot = spots.find(([left, top]) => {
		const hit = document.elementFromPoint(left, top);
		return hit && (hit === mark || mark.contains(hit));
	});
	if (!spot) throw new Error(`"${name}" in the ${chart} is covered.`);
	return spot;
}

class Recording {
	constructor(page, session, folder) {
		Object.assign(this, { page, session, folder, frames: [], at: REST });
	}

	/** Takes pictures for some time. `onFrame` gets the share of the time that has passed. */
	async film(ms, onFrame = () => {}) {
		const count = Math.round(ms / FRAME_MS);
		for (let i = 1; i <= count; i++) {
			await onFrame(i / count);
			await this.page.clock.runFor(FRAME_MS);
			const { data } = await this.session.send('Page.captureScreenshot', { format: 'png' });
			const last = this.frames.at(-1);
			if (last?.data === data) last.ms += FRAME_MS;
			else this.frames.push({ data, ms: FRAME_MS });
		}
	}

	/** Moves the pointer in a straight line, slower at both ends. */
	move(to, ms = MOVE_MS) {
		const between = d3.interpolateArray(this.at, to);
		this.at = to;
		return this.film(ms, (share) => this.page.mouse.move(...between(d3.easeCubicInOut(share))));
	}

	cardOf(chart) {
		return this.page.locator(`.cfc-card[data-type="${chart}"]`);
	}

	/** The position of a target in a chart: the label of a mark, or shares of the width and height. */
	async placeOf(chart, target) {
		if (typeof target === 'string') return this.page.evaluate(pointOn, { chart, name: target });
		const card = this.cardOf(chart);
		if (chart === 'parallel') {
			const [axis, share] = target;
			const { x, y, height } = await card.locator('.axis-line').nth(axis).boundingBox();
			return [x, y + height * (1 - share)];
		}
		const areas = ['.cfc-brush .overlay', '.cfc-custom', '.cfc-svg'].map((part) =>
			card.locator(part)
		);
		const counts = await Promise.all(areas.map((area) => area.count()));
		const { x, y, width, height } = await areas[counts.findIndex(Boolean)].first().boundingBox();
		return [x + width * target[0], y + height * target[1]];
	}

	async middleOf(chart, selector) {
		const { x, y, width, height } = await this.cardOf(chart).locator(selector).boundingBox();
		return [x + width / 2, y + height / 2];
	}

	async press() {
		await this.page.mouse.down();
		await this.film(PRESS_MS);
		await this.page.mouse.up();
	}

	async take({ chart, drag, click, press, times = 1, type }) {
		if (drag) {
			const [from, to] = [await this.placeOf(chart, drag[0]), await this.placeOf(chart, drag[1])];
			await this.move(from);
			await this.page.mouse.down();
			await this.film(PRESS_MS);
			await this.move(to, DRAG_MS);
			await this.page.mouse.up();
			return;
		}
		const selector = type ? '.cfc-search' : press;
		await this.move(await (click ? this.placeOf(chart, click) : this.middleOf(chart, selector)));
		for (let i = 0; i < times; i++) {
			await this.press();
			if (i < times - 1) await this.film(BETWEEN_MS);
		}
		for (const letter of type ?? '') {
			await this.page.keyboard.type(letter);
			await this.film(PRESS_MS);
		}
	}

	save(path, frames = this.frames) {
		const pictures = frames.flatMap(({ data, ms }, i) => {
			const file = join(this.folder, `${String(i).padStart(4, '0')}.png`);
			writeFileSync(file, data, 'base64');
			return ['-d', String(Math.round(ms)), file];
		});
		execFileSync('img2webp', [...ENCODING, ...pictures, ...['-o', path]]);
	}
}

async function record(browser, address, name) {
	const { steps } = SCENES[name];
	const page = await browser.newPage({
		viewport: { width: WIDTH, height: 700 },
		deviceScaleFactor: DENSITY
	});
	const errors = [];
	page.on('pageerror', ({ message }) => errors.push(message));
	await page.clock.install();
	await page.goto(`${address}/scripts/previews/page.html?scene=${name}`);
	await page.waitForFunction(() => window.board, null, { timeout: 30_000 });
	const height = await page.evaluate(() =>
		Math.ceil(document.querySelector('.cfc-grid').getBoundingClientRect().bottom)
	);
	await page.setViewportSize({ width: WIDTH, height });
	await page.waitForTimeout(3500); // until all charts have appeared
	await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));

	const folder = mkdtempSync(join(tmpdir(), `preview-${name}-`));
	const session = await page.context().newCDPSession(page);
	const recording = new Recording(page, session, folder);
	await page.mouse.move(...recording.at);
	await recording.film(START_MS);
	for (const [i, step] of steps.entries()) {
		await page.evaluate((index) => window.say(index), i);
		await recording.take(step);
		await recording.film(READ_MS);
	}
	const still = recording.frames.at(-1); // all steps are done, and nothing moves
	// The end looks like the start, because the animation repeats.
	await page.evaluate(() => window.startOver());
	await recording.move(REST);
	await recording.film(START_MS);

	const path = join(OUT, `${name}.webp`);
	recording.save(path);
	recording.save(join(OUT, `${name}-still.webp`), [still]);
	rmSync(folder, { recursive: true });
	await page.close();
	if (errors.length) throw new Error(`${name}: ${errors.join('\n')}`);
	const seconds = d3.sum(recording.frames, ({ ms }) => ms) / 1000;
	console.log(
		`${name.padEnd(12)} ${WIDTH} × ${height}, ${seconds.toFixed(0)} s, ${recording.frames.length} pictures, ${(statSync(path).size / 1e6).toFixed(2)} MB`
	);
}

const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SCENES);
mkdirSync(OUT, { recursive: true });
const server = await createServer({
	root: ROOT,
	configFile: false,
	publicDir: 'static',
	cacheDir: 'node_modules/.vite-previews',
	// Without this, Vite finds the packages of the custom charts during a recording, and reloads the page.
	optimizeDeps: { entries: ['scripts/previews/page.html', 'src/lib/own/*.js'] },
	logLevel: 'error'
});
await server.listen(0);
const browser = await chromium.launch();
for (const name of names)
	await record(browser, server.resolvedUrls.local[0].replace(/\/$/, ''), name);
await browser.close();
await server.close();
