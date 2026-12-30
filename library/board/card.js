import { Download, Info, X } from 'lucide';
import { MISSING } from '../data/fields.js';
import { formatCount } from '../charts/chart.js';
import { CHART_TYPES } from '../types.js';
import { csvOf } from './rows.js';
import { factOf } from './facts.js';
import { icon, make } from './elements.js';
import { legendOf } from './legend.js';

const OWN = ['type', 'title', 'about', 'icon', 'width'];
const SELF_EVIDENT = ['number', 'donut', 'sunburst', 'table']; // these charts don't need a fact
const SHOWS_MISSING = ['table', 'number', 'sankey']; // these charts include the rows without a value
/** From this share of the rows, a button shows how many have no value. Otherwise the number is in the info text. */
const MANY_MISSING = 0.05;

/**
 * What the size or the color of a mark means: "orders", "sum of Revenue" or "average Price". `more` is the text for a
 * larger mark: "more orders" or "a higher sum of Revenue".
 */
function measureOf({ sum, average }, store, rows) {
	const field = sum ?? average;
	if (!field) return { amount: rows, more: `more ${rows}` };
	const amount = `${sum ? 'sum of' : 'average'} ${store.field(field).label}`;
	return { amount, more: `a higher ${amount}` };
}

/** Puts names from the config into a text: "A longer bar means {more}." */
function fillIn(text, names) {
	return text.replace(/\{(\w+)\}/g, (_, name) => {
		if (name === 'Rows') return names.rows.charAt(0).toUpperCase() + names.rows.slice(1);
		return names[name] ?? '';
	});
}

/** A card with a title, an info text, the chart and a button to clear its filter. */
export class Card {
	constructor({ config, store, theme, rows, boardColor }) {
		const type = CHART_TYPES[config.type];
		const roles = Object.keys(type.fields);
		const color =
			config.color === undefined
				? type.shared.includes('color')
					? boardColor
					: undefined
				: config.color;
		const settings = { ...config, color };
		Object.assign(this, { config, store, theme, rows, type, boardColor });
		const labels = Object.fromEntries(
			[...roles, 'color']
				.filter((role) => settings[role])
				.map((role) => [role, store.field(settings[role]).label])
		);
		const names = { ...measureOf(config, store, rows), ...labels, rows };
		const textOf = (text) =>
			fillIn(
				typeof text === 'function'
					? text(
							{ ...config, show: config.show ?? type.options.show?.default },
							store.field(config[roles[0]])
						)
					: text,
				names
			);
		this.title = config.title ?? textOf(type.heading);
		this.about = config.about ?? textOf(type.about);
		this.chart = new type.Chart();
		const given = Object.entries(settings).filter(
			([name, value]) => !OWN.includes(name) && value !== undefined
		);
		given.map(([name, value]) => this.chart[name]?.(value));
		this.chart.store(store);
		this.fields =
			this.chart.filteredFields?.() ?? // the table has none
			roles.filter((role) => config[role]).map((role) => store.field(config[role]));
		// The table marks the values of the color field, although it has no `color` setting.
		if (config.type === 'table') this.chart.color(boardColor);
		this.element = this.build();
	}

	build() {
		const { config, type, title } = this;
		this.clearButton = make(
			'button.cfc-clear',
			{ 'aria-label': `Clear the filter of ${title}`, onclick: () => this.clear() },
			icon(X),
			'Clear'
		);
		this.legend = make('div.cfc-card-legend');
		this.body = make('div.cfc-body');
		this.foot = make('div.cfc-foot');
		const info = make(
			'button.cfc-info',
			{ 'aria-label': `About this chart: ${title}`, hidden: !this.about },
			icon(Info)
		);
		// A tap fires "enter" before "click". The click would then close the text again.
		info.addEventListener(
			'pointerenter',
			(event) => event.pointerType === 'mouse' && this.showAbout(true)
		);
		info.addEventListener('pointerleave', () => this.showAbout(false));
		info.addEventListener('click', () => this.showAbout(!this.aboutBox));
		info.addEventListener('blur', () => this.showAbout(false));
		info.addEventListener('keydown', (event) => event.key === 'Escape' && this.showAbout(false));
		const switches = Object.entries(type.switches?.(config) ?? {}).map(([name, label]) =>
			this.buildSwitch(name, label)
		);
		const save =
			config.type === 'table' &&
			make('button.cfc-save', { onclick: () => this.save() }, icon(Download), 'Save as CSV');
		return make(
			'section.cfc-card',
			{ 'aria-label': title, 'data-type': config.type },
			make(
				'header.cfc-card-head',
				{},
				make('span.cfc-badge', {}, icon(config.icon ?? type.icon)),
				make('h2.cfc-card-title', {}, title),
				info,
				this.fields.length > 0 && this.clearButton,
				...switches,
				save
			),
			this.legend,
			this.body,
			this.foot
		);
	}

	/** A button that turns a setting of the chart on and off, such as the log scale. */
	buildSwitch(name, label) {
		const { chart } = this;
		const button = make(
			'button.cfc-toggle',
			{
				'aria-pressed': String(chart[name]()),
				onclick: () => {
					chart[name](!chart[name]()).render();
					button.setAttribute('aria-pressed', String(chart[name]()));
				}
			},
			label
		);
		return button;
	}

	showAbout(isOpen) {
		this.aboutBox?.remove();
		this.aboutBox = isOpen
			? make(
					'div.cfc-about',
					{ role: 'tooltip' },
					...[this.about, this.fact(), ...this.missingFacts()]
						.filter(Boolean)
						.map((text) => make('p', {}, text))
				)
			: null;
		if (isOpen) this.element.append(this.aboutBox);
	}

	/** Saves the rows that pass the filters as a file. */
	async save() {
		await this.store.loadAll();
		const address = URL.createObjectURL(new Blob([csvOf(this.store)], { type: 'text/csv' }));
		make('a', { href: address, download: `${this.rows}.csv` }).click();
		URL.revokeObjectURL(address);
	}

	/** Draws the chart. The card has to be in the DOM. */
	start() {
		const { chart, theme, title, rows } = this;
		chart.onResize?.(() => this.updateLegend()); // the table has no legend
		chart
			.container(this.body)
			.theme(theme)
			.title(title)
			.rowsName(rows)
			.mainColor(this.boardColor)
			.onShow(() => this.update())
			.render();
		this.update();
	}

	update() {
		const isFiltering = this.fields.some(({ name }) => this.store.selection(name));
		this.element.classList.toggle('is-filtering', isFiltering);
		// The button keeps its space, so that the title doesn't wrap differently and move the chart.
		this.clearButton.style.visibility = isFiltering ? '' : 'hidden';
		if (this.chart.getState().isActive === false) return; // it updates when it becomes visible
		this.updateFoot();
		this.updateLegend();
	}

	/** The colors of the marks. Many charts have the names on the marks and need no legend. The table has none. */
	updateLegend() {
		const isNeeded = this.chart.needsLegend?.() ?? false;
		this.legend.hidden = !isNeeded;
		if (!isNeeded) return;
		const field = this.chart.colorField();
		this.legend.replaceChildren(legendOf(this.store, field, this.chart.colorsOf(field)));
	}

	/** A fact about the rows that pass the filters, such as "Median: 260 kcal", or null. */
	fact() {
		const { store, rows, fields, config } = this;
		if (SELF_EVIDENT.includes(config.type) || fields.length !== 1) return null;
		return factOf(store, fields[0], rows, config);
	}

	/** How many rows have no value: "No value for Sugar: 572 foods". */
	missingFacts() {
		if (SHOWS_MISSING.includes(this.config.type)) return [];
		return this.fields
			.map((field) => ({ field, count: this.countMissing(field) }))
			.filter(({ count }) => count)
			.map(
				({ field, count }) => `${MISSING} for ${field.label}: ${formatCount(count)} ${this.rows}`
			);
	}

	/** Rows without a value aren't in the chart. If there are many, a button shows how many and filters by them. */
	updateFoot() {
		const { fields, store, config } = this;
		if (SHOWS_MISSING.includes(config.type)) return;
		const buttons = fields.flatMap((field) => {
			const missing = field.nodes ? null : field.size;
			const picks = store.selection(field.name)?.picks ?? [];
			const isPicked = picks.includes(missing);
			const share = store.countMissing(field.name) / store.count;
			if (share < MANY_MISSING && !isPicked) return [];
			const count = this.countMissing(field);
			if (!count) return [];
			const toggle = () => store.filter(field.name, isPicked ? null : { picks: [missing] });
			const label = fields.length > 1 ? `${field.label}: ${MISSING.toLowerCase()}` : MISSING;
			return [
				make(
					'button.cfc-toggle',
					{ 'aria-pressed': String(isPicked), onclick: toggle },
					`${label} ${formatCount(count)}`
				)
			];
		});
		this.foot.replaceChildren(...buttons);
		this.foot.style.display = buttons.length ? '' : 'none';
	}

	/** How many rows without a value in the field pass all other filters. */
	countMissing(field) {
		this.missingViews ??= new Map();
		if (!this.missingViews.has(field)) {
			const view = this.store.missingView(field.name);
			this.missingViews.set(field, view);
			// The chart pauses, resumes and releases this view together with its own views.
			if (view) this.chart.getState().views.push(view);
		}
		return this.missingViews.get(field)?.counts[1] ?? 0;
	}

	clear() {
		this.store.clear(
			this.fields.map(({ name }) => name).filter((name) => this.store.selection(name))
		);
	}

	setTheme(theme) {
		this.theme = theme;
		this.chart.restyle(theme);
		this.updateLegend();
	}

	destroy() {
		this.chart.destroy();
		this.element.remove();
	}
}
