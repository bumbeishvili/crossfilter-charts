import { X } from 'lucide';
import { checkConfig, typesIn } from '../check.js';
import { formatCount, formatShare } from '../charts/chart.js';
import { linkTo } from '../custom.js';
import { loadStore } from '../data/load.js';
import { selectionOf, valuesOf } from '../data/selection.js';
import { injectStyle } from '../style.js';
import { THEMES, applyTheme, colorsOf, themeOf } from '../themes.js';
import { CHART_TYPES, loadTypes } from '../types.js';
import { Card } from './card.js';
import { icon, make } from './elements.js';
import { layOut } from './layout.js';
import { legendOf } from './legend.js';
import { csvOf, rowsOf } from './rows.js';

/** A page of linked charts, created from one config object. See `crossfilterCharts`. */
export class Board {
	constructor(container, config) {
		const box = typeof container === 'string' ? document.querySelector(container) : container;
		if (!box) throw new Error(`crossfilter-charts: no element matches "${container}".`);
		Object.assign(this, { box, config, cards: [], links: new Set(), listeners: new Set() });
	}

	async start() {
		const { box, config } = this;
		injectStyle();
		const isKnownTheme = typeof config.theme !== 'string' || THEMES[config.theme];
		this.look = themeOf(isKnownTheme ? config.theme : 'clean');
		this.element = make('div.cfc-board');
		applyTheme(this.element, this.look);
		box.replaceChildren(this.element);
		try {
			const progress = make('i', { style: 'width: 0' });
			this.element.append(
				make(
					'div.cfc-state',
					{ role: 'status' },
					`Loading the ${config.rows ?? 'data'}…`,
					make('div.cfc-progress', {}, progress)
				)
			);
			// The code of the charts loads while the data is on its way.
			[this.store] = await Promise.all([
				loadStore(config.data, {
					fields: config.fields,
					onProgress: (share) => (progress.style.width = `${share * 100}%`)
				}),
				loadTypes(typesIn(config))
			]);
			const problems = await checkConfig(config, this.store);
			if (problems.length) throw new Error(`crossfilter-charts: ${problems.join('\n')}`);
			this.choice = { charts: config.charts, color: config.color ?? null };
			if (!config.charts) {
				const { choose } = await import('./choose.js');
				this.choice = choose(config, this.store);
				await loadTypes(typesIn(this.choice));
			}
		} catch (error) {
			this.showError(error);
			throw error;
		}
		this.build();
		return this;
	}

	/** Shows the error on the page as well, so that nobody has to open the console to see it. */
	showError({ message }) {
		const lines = message.replace('crossfilter-charts: ', '').split('\n');
		this.element.replaceChildren(
			make(
				'div.cfc-errors',
				{ role: 'alert' },
				make('b', {}, 'The charts could not be created.'),
				make('ul', {}, ...lines.map((line) => make('li', {}, line)))
			)
		);
	}

	build() {
		const { store, config } = this;
		const { title, subtitle, themes, filters = {}, rows = 'rows', hasBar = true } = config;
		const { charts, color } = this.choice;
		this.color = color;
		const started = Object.entries(filters);
		if (started.length)
			store.batch(started.map(([name, value]) => [name, selectionOf(store.field(name), value)]));

		this.cards = charts.map(
			(chart) => new Card({ config: chart, store, theme: this.look, rows, boardColor: this.color })
		);
		const widths = layOut(
			charts.map(({ type, width }) => ({
				width: Math.min(12, width ?? CHART_TYPES[type].width),
				isFixed: width !== undefined
			}))
		);
		this.cards.map(({ element }, i) => {
			element.style.setProperty('--wide', widths[i].wide);
			element.style.setProperty('--medium', widths[i].medium);
		});
		const head =
			(title || themes) &&
			make(
				'header.cfc-head',
				{},
				make(
					'div',
					{},
					title && make('h1.cfc-title', {}, title),
					subtitle && make('p.cfc-subtitle', {}, subtitle)
				),
				themes && this.buildThemes()
			);
		this.bar = make('div.cfc-bar');
		this.element.classList.toggle('is-bare', !hasBar);
		this.element.replaceChildren(
			...[
				head,
				hasBar && this.bar,
				make(
					hasBar ? 'div.cfc-grid' : 'div.cfc-grid.is-bare',
					{},
					...this.cards.map(({ element }) => element)
				)
			].filter(Boolean)
		);
		this.cards.map((card) => card.start());
		this.stop = store.onChange(() => this.update());
		this.update();
	}

	buildThemes() {
		this.themeButtons = Object.entries(THEMES).map(([name, { label, page, accent, ink }]) =>
			make(
				'button.cfc-theme',
				{ 'data-theme-name': name, onclick: () => this.theme(name) },
				make(
					'span.cfc-swatch',
					{},
					...[page, accent, ink].map((color) => make('i', { style: `background: ${color}` }))
				),
				label
			)
		);
		this.markTheme();
		return make('div.cfc-themes', { role: 'group', 'aria-label': 'Theme' }, ...this.themeButtons);
	}

	markTheme() {
		this.themeButtons?.map((button) =>
			button.setAttribute('aria-pressed', String(button.dataset.themeName === this.look.name))
		);
	}

	update() {
		this.cards.map((card) => card.update());
		this.withoutJump(() => this.updateBar());
		[...this.listeners].map((listener) => listener(this));
	}

	/**
	 * When a filter is added, the sticky bar can grow by a line. Browsers then keep the scroll position,
	 * except Safari, where the chart would move away from the finger.
	 */
	withoutJump(change) {
		const before = this.bar.offsetHeight;
		change();
		const grown = this.bar.offsetHeight - before;
		const isStuck = grown && this.element.getBoundingClientRect().top < 0;
		if (isStuck && !CSS.supports('overflow-anchor', 'auto')) window.scrollBy(0, grown);
	}

	updateBar() {
		const { store, config } = this;
		const names = store.filtered();
		const rows = config.rows ?? 'rows';
		const count = make(
			'div.cfc-count',
			{ role: 'status' },
			make('b', {}, formatCount(store.passing)),
			make(
				'span',
				{},
				names.length
					? `of ${formatCount(store.count)} ${rows}, ${formatShare(store.passing / store.count)}`
					: rows
			)
		);
		const chips = names.map((name) => {
			const text = [store.field(name).label, store.describe(name)].filter(Boolean).join(': ');
			return make(
				'button.cfc-chip',
				{
					'aria-label': `Remove the filter ${text}`,
					title: text,
					onclick: () => store.clear([name])
				},
				make('span', {}, text),
				icon(X)
			);
		});
		const clearAll =
			names.length > 1 &&
			make('button.cfc-clear-all', { onclick: () => store.clear() }, 'Clear all');
		const speed =
			config.hasSpeed &&
			store.version > 0 &&
			make(
				'span.cfc-speed',
				{ title: 'Time taken to update the counts of all visible charts' },
				`filtered in ${Math.max(1, Math.round(store.lastMs))} ms`
			);
		this.bar.replaceChildren(
			...[
				count,
				this.buildLegend(),
				make('div.cfc-chips', {}, ...chips, ...(clearAll ? [clearAll] : [])),
				speed
			].filter(Boolean)
		);
	}

	/** The legend for all charts. Clicking a value filters by it. */
	buildLegend() {
		const { store, color, look } = this;
		if (!color) return null;
		const base = store.field(color);
		const field = store.firstValues(base.nodes ? `${color}.1` : color, 8);
		return legendOf(store, field, colorsOf(field, look));
	}

	// ---- public methods ----

	/**
	 * Sets the theme: a name, or an object such as { base: 'paper', accent: '#00f' }. Without an argument,
	 * returns the current theme.
	 */
	theme(theme) {
		if (theme === undefined) return this.look;
		if (typeof theme === 'string' && !THEMES[theme])
			throw new Error(
				`crossfilter-charts: there is no theme "${theme}". Choose one of: ${Object.keys(THEMES).join(', ')}.`
			);
		this.look = themeOf(theme);
		applyTheme(this.element, this.look);
		this.cards.map((card) => card.setTheme(this.look));
		[...this.links].map((link) => link.restyle(this.look));
		this.markTheme();
		this.updateBar();
		return this;
	}

	/** Filters a field: board.filter('grade', ['A']), board.filter('kcal', [100, 300]), or null to clear it. */
	filter(name, value) {
		const field = this.store.field(name);
		if (!field) throw new Error(`crossfilter-charts: the data has no field "${name}".`);
		this.store.filter(name, selectionOf(field, value));
		return this;
	}

	/**
	 * Filters rows with your own function: `board.filterRows('Cheap', (get) => get('price') < 10)`. The name is
	 * the label of the filter. Pass null as the test to remove it.
	 */
	async filterRows(name, test) {
		await this.store.filterRows(name, test);
		return this;
	}

	/**
	 * Connects something outside the board to the filters, such as a chart from another library. The
	 * listener gets `{ items, pick, filter, theme, … }` now and after every change, like `draw` does.
	 * Returns `{ pick, filter, stop }`.
	 */
	link(fields, listener, settings = {}) {
		const link = linkTo(this.store, fields, listener, {
			theme: this.look,
			mainColor: this.color,
			...settings
		});
		this.links.add(link);
		return { ...link, stop: () => this.links.delete(link) && link.stop() };
	}

	/** The active field filters, in the format that `config.filters` accepts. */
	filters() {
		return Object.fromEntries(
			this.store
				.filtered()
				.filter((name) => !this.store.field(name).isTest)
				.map((name) => [name, valuesOf(this.store.field(name), this.store.selection(name))])
		);
	}

	clear() {
		this.store.clear();
		return this;
	}

	/** The rows that pass the filters, as objects. */
	async rows(limit = 100) {
		await this.store.loadAll();
		return rowsOf(this.store, limit);
	}

	/** The rows that pass the filters, as CSV. */
	async csv(limit) {
		await this.store.loadAll();
		return csvOf(this.store, limit);
	}

	/** Calls the listener whenever a filter changes. Returns a function that removes the listener. */
	onChange(listener) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	/** The current state of the board as plain data, for tests and for tools that can't see the page. */
	report() {
		const { store, cards } = this;
		return {
			rows: store.count,
			passing: store.passing,
			filters: this.filters(),
			lastFilterMs: Math.round(store.lastMs),
			theme: this.look.name,
			fields: [...store.fields.values()]
				.filter(({ name }) => !name.includes('.'))
				.map(({ name, type, label, size, names }) => ({
					name,
					type,
					label,
					values: size,
					first: names?.slice(0, 5)
				})),
			charts: cards.map(({ config, title, element, fact }) => {
				const { width, height } = element.getBoundingClientRect();
				return {
					type: config.type,
					title,
					fact: fact.textContent,
					width: Math.round(width),
					height: Math.round(height),
					marks: element.querySelectorAll(
						'.cfc-svg path, .cfc-svg rect, .cfc-svg circle, .cfc-svg .figure, .cfc-row, .cfc-custom *'
					).length
				};
			})
		};
	}

	destroy() {
		this.stop?.();
		this.cards.map((card) => card.destroy());
		[...this.links].map((link) => link.stop());
		this.element?.remove();
	}
}
