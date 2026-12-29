import * as d3 from 'd3';
import { selectionOf } from '../data/selection.js';
import { rowsOf } from '../board/rows.js';
import { completeTheme } from '../themes.js';
import { TreeChart } from './tree-chart.js';

const MOST_ITEMS = 100;

/**
 * A chart that is drawn by code outside the library. It does the counting and filtering, and passes the
 * result to `drawWith` as plain items. `addChartType` creates chart types from it, and `linkTo` uses it
 * without an element on the page.
 */
export class CustomChart extends TreeChart {
	constructor(ownAttrs) {
		super({
			by: null, // the names of the fields. Without it, `roles` lists the settings that contain them
			roles: [],
			options: [], // the names of the settings of this type
			hasPairs: false, // counts how often two values of a list appear together
			drawWith: () => {},
			stopWith: () => {},
			memory: {}, // passed to `draw` as `state` and kept between draws
			limit: MOST_ITEMS,
			...ownAttrs
		});
	}

	/** The fields that are counted: the first two that aren't text. */
	counted() {
		const state = this.getState();
		const names = (state.by ?? state.roles.map((role) => state[role])).filter(Boolean);
		const [first, second] = names.map((name) => this.fieldOf(name)).filter(({ codes }) => codes);
		const fields = [first, state.hasPairs ? first : second].filter(Boolean);
		const tree = fields.length > 1 && fields.find(({ nodes }) => nodes);
		if (tree)
			throw new Error(
				`crossfilter-charts: "${tree.name}" is a tree, and a tree cannot be combined with a second field. Use one of its levels instead, such as "${tree.name}.1".`
			);
		return fields;
	}

	/** Whether both values of a pair come from the same field. */
	isWithin([first, second] = this.counted()) {
		return first !== undefined && first === second;
	}

	treeField() {
		return this.counted()[0];
	}

	openViews() {
		return [this.openView(this.counted().map(({ name }) => name))];
	}

	/** The values to show: all values of an ordered field, or the currently largest values of other fields. */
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
		const isWithin = this.isWithin([first, second]);
		const columns = isWithin
			? rows
			: this.shownCodes(second, (code) =>
					d3.sum(rows, (a) => countOf((a * across + code) * parts, parts))
				);
		return d3.cross(rows, columns).map(([a, b]) => {
			const names = [first.names[a], second.names[b]];
			return {
				id: `${a} ${b}`,
				codes: [a, b],
				// A value paired with itself counts all rows with that value.
				name: isWithin ? [...new Set(names)].join(' + ') : names.join(', '),
				names,
				...this.amountOf(view, a * across + b)
			};
		});
	}

	/** Whether an item passes the filters on the chart's own fields. */
	keeps(item) {
		const fields = this.counted();
		if (!fields.length) return true;
		if (fields[0].nodes) return this.isOn(item);
		if (this.isWithin(fields)) return this.keepsPair(fields[0].name, [...new Set(item.codes)]);
		return fields.every(({ name }, i) => {
			const picks = this.picksOf(name);
			return !picks.length || picks.includes(item.codes ? item.codes[i] : item.id);
		});
	}

	/** Whether rows with both of these list values can pass the filter. */
	keepsPair(name, codes) {
		const { picks, hasAll } = this.getState().store.selection(name) ?? {};
		if (!picks) return true;
		const isPicked = (code) => picks.includes(code);
		return hasAll ? codes.every(isPicked) : codes.some(isPicked);
	}

	/**
	 * Filters by an item, or removes that filter. Without an item, it clears the filters on the chart's own
	 * fields.
	 */
	pick(item) {
		const { store } = this.getState();
		const fields = this.counted();
		if (!item) return store.clear([...new Set(fields.map(({ name }) => name))]);
		if (!fields.length) return undefined;
		if (item.codes) return this.togglePair(fields.map(({ name }, i) => [name, item.codes[i]]));
		const id = item.isRest ? item.parent : item.id;
		return id === null ? undefined : this.togglePick(fields[0].name, id);
	}

	/** The object passed to `draw`. The items are copies, so custom code can change and store them. */
	context() {
		const { data, store, theme, chartWidth, chartHeight, memory, options } = this.getState();
		const [field] = this.counted();
		const colors = field && !field.nodes ? this.colorsOf(field) : [];
		const tops = field?.nodes ? this.topColors() : null;
		const isWithin = this.isWithin();
		const outer = data.filter(
			({ level = 1, codes }) => level === 1 && (!isWithin || codes[0] === codes[1])
		);
		const total = d3.sum(outer, ({ value }) => value);
		const items = data.map((item) => ({
			...item,
			color: tops
				? (tops.get(item.top) ?? theme.other)
				: (colors[item.codes?.[0] ?? item.id] ?? theme.accent),
			share: total ? item.value / total : 0,
			isOn: this.keeps(item),
			parts: item.parts.map((part) => ({ ...part, value: part.to - part.from }))
		}));
		return {
			items,
			fields: this.counted().map(({ name }) => name),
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

	/** Other libraries create their own elements, so there is no SVG. */
	drawSvgAndWrappers() {
		this.setSize();
	}

	draw() {
		const { d3Container, hasEntered, drawWith } = this.getState();
		const element = d3Container._add('div.cfc-custom').node();
		// The element is added with the first draw, so that the other library can play its own entrance animation.
		if (!hasEntered) return;
		try {
			drawWith({
				element,
				tip: (event, item) => this.showTip(event, item),
				...this.context()
			});
		} catch (error) {
			// An error in one chart must not stop the others from updating.
			element.textContent = `Could not draw this chart: ${error.message}`;
			reportError(error);
		}
	}

	destroy() {
		const { stopWith, memory, d3Container } = this.getState();
		if (d3Container) stopWith({ state: memory });
		super.destroy();
	}
}

/** The start and end of a number or date bin. */
const rangeOf = ({ edges, isDate }, code) => {
	if (!edges) return {};
	const write = (edge) => (isDate ? new Date(edge) : edge);
	return { from: write(edges[code]), to: write(edges[code + 1]) };
};

/** Creates the class for a type that is defined by a `draw` function. */
export function chartClassOf({
	draw,
	destroy = () => {},
	fields,
	options,
	height,
	hasPairs = false
}) {
	const roles = Object.keys(fields);
	const defaults = Object.fromEntries(
		Object.entries(options).map(([name, option]) => [name, option.default ?? null])
	);
	return class extends CustomChart {
		constructor() {
			super({
				...Object.fromEntries(roles.map((role) => [role, null])),
				...(height ? { height } : {}),
				...defaults,
				roles,
				options: Object.keys(options),
				hasPairs,
				drawWith: draw,
				stopWith: destroy
			});
		}
	};
}

/** Connects a listener to the filters of a store. `linkTo` loads this file and calls it. */
export function openLink(store, by, listener, settings) {
	const reader = new CustomChart({ by, hasEntered: true, ...settings, store });
	reader.setState({ views: reader.openViews() });
	const tell = () => {
		reader.setState({ data: reader.read() });
		listener(reader.context());
		reader.setState({ firstRender: false });
	};
	tell();
	const stop = store.onChange(tell);
	const { pick, filter } = reader.context();
	return {
		pick,
		filter,
		restyle: (theme) => {
			reader.setState({ theme });
			tell();
		},
		stop: () => {
			stop();
			reader.destroy();
		}
	};
}
