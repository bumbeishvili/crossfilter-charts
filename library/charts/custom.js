import * as d3 from 'd3';
import { selectionOf } from '../data/selection.js';
import { rowsOf } from '../board/rows.js';
import { completeTheme } from '../themes.js';
import { TreeChart } from './tree-chart.js';

const MOST_ITEMS = 100;

/**
 * A chart that code from outside the library draws. It does the counting and the filtering, and hands the
 * result to `drawWith` as plain items. `addChartType` makes chart types of it, and `linkTo` uses it without
 * a place on the page.
 */
export class CustomChart extends TreeChart {
	constructor(ownAttrs) {
		super({
			by: null, // the names of the fields, or else the `roles` tell which settings hold them
			roles: [],
			options: [], // the names of the chart's own settings
			drawWith: () => {},
			stopWith: () => {},
			memory: {}, // stays between two draws: the place for a chart object of another library
			limit: MOST_ITEMS,
			...ownAttrs
		});
	}

	/** The fields that are counted: the first two with values that can be counted. */
	counted() {
		const state = this.getState();
		const names = (state.by ?? state.roles.map((role) => state[role])).filter(Boolean);
		const fields = names
			.map((name) => this.fieldOf(name))
			.filter(({ codes }) => codes)
			.slice(0, 2);
		const tree = fields.length > 1 && fields.find(({ nodes }) => nodes);
		if (tree)
			throw new Error(
				`crossfilter-charts: "${tree.name}" is a tree, which cannot be counted together with another field. Use one level of it: "${tree.name}.1".`
			);
		return fields;
	}

	treeField() {
		return this.counted()[0];
	}

	openViews() {
		return [this.openView(this.counted().map(({ name }) => name))];
	}

	/** The values of a field that are shown: all of an ordered one, else the largest now. */
	shownCodes(field, sizeOf) {
		const codes = d3.range(field.size);
		const { limit } = this.getState();
		if (field.isOrdered || field.size <= limit) return codes;
		return d3
			.sort(codes, (code) => -sizeOf(code))
			.slice(0, limit)
			.filter(sizeOf);
	}

	read() {
		const [view] = this.getState().views;
		const [first, second] = this.counted();
		if (!first) return [{ id: 'all', name: '', ...this.amountOf(view, 0) }];
		if (first.nodes) return super.read();
		const { across, parts, counts } = view;
		const countOf = (start, length) => d3.sum(counts.subarray(start, start + length));
		const row = across * parts;
		const rows = this.shownCodes(first, (code) => countOf(code * row, row));
		if (!second)
			return rows.map((code) => ({
				id: code,
				name: first.names[code],
				...rangeOf(first, code),
				...this.amountOf(view, code)
			}));
		const columns = this.shownCodes(second, (code) =>
			d3.sum(rows, (a) => countOf((a * across + code) * parts, parts))
		);
		return d3.cross(rows, columns).map(([a, b]) => ({
			id: `${a} ${b}`,
			codes: [a, b],
			name: `${first.names[a]}, ${second.names[b]}`,
			names: [first.names[a], second.names[b]],
			...this.amountOf(view, a * across + b)
		}));
	}

	/** Whether the filter of its own fields keeps an item. */
	keeps(item) {
		const fields = this.counted();
		if (!fields.length) return true;
		if (fields[0].nodes) return this.isOn(item);
		return fields.every(({ name }, i) => {
			const picks = this.picksOf(name);
			return !picks.length || picks.includes(item.codes ? item.codes[i] : item.id);
		});
	}

	/** Picks an item, or takes the pick back. Without an item it clears the filter of its own fields. */
	pick(item) {
		const { store } = this.getState();
		const fields = this.counted();
		if (!item) return store.clear(fields.map(({ name }) => name));
		if (!fields.length) return undefined;
		if (item.codes) return this.togglePair(fields.map(({ name }, i) => [name, item.codes[i]]));
		const id = item.isRest ? item.parent : item.id;
		return id === null ? undefined : this.togglePick(fields[0].name, id);
	}

	/** What a draw gets. Nothing in it belongs to the library, so it can be changed and kept. */
	context() {
		const { data, store, theme, chartWidth, chartHeight, memory, options } = this.getState();
		const [field] = this.counted();
		const colors = field && !field.nodes ? this.colorsOf(field) : [];
		const tops = field?.nodes ? this.topColors() : null;
		const outer = data.filter(({ level = 1 }) => level === 1);
		const total = d3.sum(outer, ({ value }) => value);
		const items = data.map((item) => ({
			...item,
			color: tops?.get(item.top) ?? colors[item.codes?.[0] ?? item.id] ?? theme.accent,
			share: total ? item.value / total : 0,
			isOn: this.keeps(item),
			parts: item.parts.map((part) => ({ ...part, value: part.to - part.from }))
		}));
		return {
			items,
			total,
			passing: store.passing,
			theme: completeTheme(theme),
			width: chartWidth,
			height: chartHeight,
			settings: Object.fromEntries(options.map((name) => [name, this.getState()[name]])),
			state: memory,
			isLive: store.isLive,
			isMoving: this.isMoving(),
			format: (value) => this.formatValue(value),
			rows: (limit = MOST_ITEMS) => store.loadAll().then(() => rowsOf(store, limit)),
			pick: (item) => this.pick(item),
			filter: (name, value) => store.soon([[name, selectionOf(this.fieldOf(name), value)]])
		};
	}

	/** Other libraries bring their own elements, so there is no SVG. */
	drawSvgAndWrappers() {
		this.setSize();
	}

	draw() {
		const { d3Container, hasEntered, drawWith } = this.getState();
		const element = d3Container._add('div.cfc-custom').node();
		// It enters the page with its first draw, so that the other library can show its own entrance.
		if (!hasEntered) return;
		try {
			drawWith({
				element,
				tip: (event, item) => this.showTip(event, item),
				...this.context()
			});
		} catch (error) {
			// A mistake in one chart must not stop the others from following the filters.
			element.textContent = `This chart could not be drawn: ${error.message}`;
			reportError(error);
		}
	}

	destroy() {
		const { stopWith, memory, d3Container } = this.getState();
		if (d3Container) stopWith({ state: memory });
		super.destroy();
	}
}

/** Where a bin of a number or a date begins and ends. */
const rangeOf = ({ edges, isDate }, code) => {
	if (!edges) return {};
	const write = (edge) => (isDate ? new Date(edge) : edge);
	return { from: write(edges[code]), to: write(edges[code + 1]) };
};
