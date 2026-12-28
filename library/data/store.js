import * as d3 from 'd3';
import { DATE_PARTS, MISSING, datePart, finishField, firstValues, treeLevel } from './fields.js';
import { orderBy } from './order.js';

const MOST_FILTERS = 31; // one bit of a number for each filtered field

/**
 * The rows, their filters, and the counts that the charts draw.
 *
 * Each field can have one filter. A row has a bit for every filter that it fails. A view counts the rows
 * that pass all filters but those of its own fields, as in Crossfilter. When a filter changes, only the
 * rows whose bit changed are added to or taken from the views.
 */
export class Store {
	constructor({ count, fields }) {
		this.count = count;
		this.fields = new Map(fields.map((field) => [field.name, field]));
		this.failed = new Uint32Array(count);
		this.changed = new Uint32Array(count);
		this.filters = new Map(); // field name to { bit, selection }
		this.tests = new Map(); // name to a field with two values, for filters that are functions
		this.views = new Set();
		this.listeners = new Set();
		this.orders = new Map();
		this.shortened = new Map();
		this.waiting = new Map(); // changes that a drag asked for since the last frame
		this.passing = count;
		this.lastMs = 0; // how long the last change of a filter took
		this.isLive = false; // true while a drag goes on, when charts follow without a transition
		this.version = 0;
	}

	/**
	 * A field by its name. Two kinds are made when they are first asked for: parts of a date, such as
	 * `added.weekday`, and levels of a tree, such as `kind.1`.
	 */
	field(name) {
		if (this.fields.has(name)) return this.fields.get(name);
		if (this.tests.has(name)) return this.tests.get(name);
		const [, base, part] = /^(.+)\.(\w+)$/.exec(name) ?? [];
		const field = this.derive(this.fields.get(base), name, part);
		if (field) this.fields.set(name, field);
		return field;
	}

	derive(base, name, part) {
		if (base?.isDate && part in DATE_PARTS)
			return unsaved(
				finishField(
					name,
					{ type: 'category', label: `${base.label}: ${part}` },
					datePart(base, part)
				)
			);
		if (base?.nodes && base.nodes.some(({ level }) => level === +part))
			return unsaved(treeLevel(base, name, +part));
		return undefined;
	}

	/** A category with its first values only and the rest as "Other", for the colours of a chart. */
	firstValues(name, limit) {
		const key = `${name} ${limit}`;
		if (!this.shortened.has(key)) this.shortened.set(key, firstValues(this.field(name), limit));
		return this.shortened.get(key);
	}

	/**
	 * Counts rows for a chart: by one field, or by two for a grid. `split` divides every count by the
	 * values of another field. `sum` also adds up a number field. Each is a name or a field. The view does
	 * not listen to the filters of `names`, which are its own fields unless told otherwise.
	 */
	view({ fields, split, sum, names }) {
		const find = (field) => (typeof field === 'string' ? this.field(field) : field);
		const [first, second] = fields.map(find);
		const splitField = split && find(split);
		const view = {
			first,
			second,
			splitField,
			sumField: sum && find(sum),
			names: names ?? fields.map((field) => find(field).name),
			across: second ? second.size + 1 : 1,
			parts: splitField ? splitField.size + 1 : 1
		};
		const size = (first ? first.size + 1 : 1) * view.across * view.parts;
		view.counts = new Int32Array(size);
		if (view.sumField)
			Object.assign(view, { sums: new Float64Array(size), known: new Int32Array(size) });
		this.views.add(view);
		view.release = () => this.views.delete(view);
		// A chart that is out of sight pauses its view, which then costs nothing until the chart is back.
		view.pause = () => (view.isPaused = true);
		view.resume = () => {
			view.isPaused = false;
			if (view.isStale) this.refill(view);
		};
		this.refill(view);
		return view;
	}

	/** Counts the rows with and without a value in a field: counts[1] are those without. */
	missingView(name) {
		const field = this.field(name);
		if (!field.codes || !this.countMissing(name)) return null;
		const { size, codes, offsets } = field;
		const first = (i) => codes[offsets ? offsets[i] : i];
		const own = new Uint8Array(this.count);
		for (let i = 0; i < own.length; i++) own[i] = first(i) === size ? 1 : 0;
		return this.view({ fields: [{ name, codes: own, size: 1 }] });
	}

	/** How many rows have no value in a field, in the whole data. */
	countMissing(name) {
		return countMissing(this.field(name), this.count);
	}

	/** The bits of the filters that a view does not listen to: those of its own fields. */
	ownBits(view) {
		return view.names.reduce((bits, name) => bits | (this.filters.get(name)?.bit ?? 0), 0);
	}

	/** Counts a view from the start. */
	refill(view) {
		view.isStale = false;
		view.counts.fill(0);
		view.sums?.fill(0);
		view.known?.fill(0);
		const others = ~this.ownBits(view);
		const { failed, count } = this;
		const rows = new Uint32Array(count);
		let found = 0;
		for (let i = 0; i < count; i++) if ((failed[i] & others) === 0) rows[found++] = i;
		addRows(view, rows, found, null);
	}

	/**
	 * Sets the filter of a field. The selection is null for none, { range: [from, after] } for bins that
	 * lie side by side, or { picks: [code, …] }. In a tree the picks are the ids of nodes.
	 */
	filter(name, selection) {
		return this.batch([[name, selection]]);
	}

	/**
	 * Filters rows by a test of your own, next to the filters of the fields. The test gets a function that
	 * reads a field of the row: `(get) => get('name')?.includes('bio')`. Null takes the filter off. It
	 * waits for the texts of a packed file if the test reads one.
	 */
	async filterRows(name, test) {
		if (!test) return this.tests.has(name) ? this.filter(name, null) : this;
		if (this.field(name) && !this.tests.has(name))
			throw new Error(
				`crossfilter-charts: "${name}" is a field. Give the filter of your own another name.`
			);
		const codes = await this.runTest(test);
		this.tests.set(name, { name, label: name, codes, size: 1, names: [name], isTest: true });
		return this.filter(name, { picks: [0] });
	}

	/** 0 for each row that passes the test, else 1, which stands for "missing" and so fails the filter. */
	async runTest(test) {
		const codes = new Uint8Array(this.count);
		let row = 0;
		let unread = null;
		const get = (name) => {
			const field = this.field(name);
			if (!field) throw new Error(`crossfilter-charts: the data has no field "${name}".`);
			if (field.load && !field.isLoaded) unread = field;
			return field.get(row);
		};
		for (; row < this.count && !unread; row++) codes[row] = test(get) ? 0 : 1;
		if (!unread) return codes;
		await unread.load();
		return this.runTest(test);
	}

	/** Loads the texts that a packed file keeps apart, for whatever needs all fields. */
	loadAll() {
		return Promise.all([...this.fields.values()].map((field) => field.load?.()));
	}

	/** Sets filters in the next frame. A drag asks more often than the screen can follow. */
	soon(changes) {
		if (!this.waiting.size) requestAnimationFrame(() => this.waiting.size && this.batch([]));
		changes.map(([name, selection]) => this.waiting.set(name, selection));
	}

	/** Sets a few filters at once, and tells the listeners once. */
	batch(asked) {
		const changes = [...this.waiting, ...asked];
		this.waiting.clear();
		const start = performance.now();
		changes.map(([name, selection]) => this.apply(name, selection));
		this.lastMs = performance.now() - start;
		this.version += 1;
		[...this.listeners].map((listener) => listener(this));
		return this;
	}

	apply(name, selection) {
		const field = this.field(name);
		if (!this.filters.has(name)) {
			if (this.filters.size === MOST_FILTERS)
				throw new Error(`No more than ${MOST_FILTERS} fields can be filtered.`);
			this.filters.set(name, { bit: 1 << this.filters.size, selection: null });
		}
		const filter = this.filters.get(name);
		filter.selection = isWhole(selection) ? null : selection;
		const passes = passTable(field, filter.selection);

		const { failed, changed, count } = this;
		const { codes, offsets } = field;
		const { bit } = filter;
		let found = 0;
		let gained = 0;
		for (let i = 0; i < count; i++) {
			let isIn = offsets ? 0 : passes[codes[i]];
			if (offsets)
				for (let j = offsets[i]; j < offsets[i + 1] && !isIn; j++) isIn = passes[codes[j]];
			if (((failed[i] & bit) === 0) === (isIn === 1)) continue;
			changed[found++] = i;
			if (failed[i] === 0) gained--;
			else if (failed[i] === bit) gained++;
		}
		this.passing += gained;
		for (const view of this.views) {
			const own = this.ownBits(view);
			if ((own & bit) !== 0) continue;
			if (view.isPaused) view.isStale = true;
			else addRows(view, changed, found, { failed, others: ~own, bit });
		}
		for (let j = 0; j < found; j++) failed[changed[j]] ^= bit;
	}

	selection(name) {
		return this.filters.get(name)?.selection ?? null;
	}

	/** The names of the fields that have a filter now. */
	filtered() {
		return [...this.filters].filter(([, { selection }]) => selection).map(([name]) => name);
	}

	clear(names = this.filtered()) {
		return this.batch(names.map((name) => [name, null]));
	}

	/** What a filter keeps, in words. */
	describe(name) {
		const field = this.field(name);
		const selection = this.selection(name);
		if (!selection || field.isTest) return null;
		if (selection.range) return field.nameOfRange(...selection.range);
		return selection.picks
			.map((pick) => (field.nodes ? (pick ?? MISSING) : (field.names[pick] ?? MISSING)))
			.join(', ');
	}

	/** All rows in the order of a field, sorted once. */
	order(name) {
		if (!this.orders.has(name)) this.orders.set(name, orderBy(this.field(name), this.count));
		return this.orders.get(name);
	}

	/** One figure about a number field, for the rows that pass every filter. */
	measure(name, kind) {
		if (kind === 'count') return this.passing;
		const { values } = this.field(name);
		const { failed, count } = this;
		if (kind === 'sum' || kind === 'average') {
			let sum = 0;
			let known = 0;
			for (let i = 0; i < count; i++)
				if (failed[i] === 0 && !Number.isNaN(values[i])) {
					sum += values[i];
					known++;
				}
			if (!known) return null;
			return kind === 'sum' ? sum : sum / known;
		}
		const order = this.order(name);
		const found = new Float64Array(this.passing);
		let known = 0;
		for (let j = 0; j < count; j++) {
			const row = order[j];
			if (failed[row] === 0 && !Number.isNaN(values[row])) found[known++] = values[row];
		}
		if (!known) return null;
		return d3.quantileSorted(found.subarray(0, known), { min: 0, median: 0.5, max: 1 }[kind]);
	}

	/** The rows that pass every filter, in the order of the data or of a field. */
	rows({ sort, descending = false } = {}) {
		const order = sort && this.order(sort);
		const field = sort && this.field(sort);
		const { failed, count } = this;
		const rows = new Uint32Array(this.passing);
		let found = 0;
		if (!order) for (let i = 0; i < count; i++) if (failed[i] === 0) rows[found++] = i;
		if (order && !descending)
			for (let j = 0; j < count; j++) if (failed[order[j]] === 0) rows[found++] = order[j];
		if (order && descending) {
			// The rows without a value stay at the end.
			const known = count - countMissing(field, count);
			for (let j = known - 1; j >= 0; j--) if (failed[order[j]] === 0) rows[found++] = order[j];
			for (let j = known; j < count; j++) if (failed[order[j]] === 0) rows[found++] = order[j];
		}
		return rows;
	}

	/**
	 * Rows that pass all filters but those of some fields, up to `limit`, picked from all over the data.
	 * `isKnown` can leave rows out.
	 */
	sample(limit, names, isKnown = () => true) {
		const others = ~this.ownBits({ names });
		const { failed, count } = this;
		// Steps of about 0.618 of the data spread evenly, and always visit rows in the same order.
		let step = Math.max(1, Math.round(count * 0.6180339887));
		while (greatestDivisor(step, count) !== 1) step++;
		const rows = [];
		for (let j = 0, i = 0; j < count && rows.length < limit; j++, i = (i + step) % count)
			if ((failed[i] & others) === 0 && isKnown(i)) rows.push(i);
		return rows;
	}

	/** Calls the listener after each change of a filter. Returns what stops it. */
	onChange(listener) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}
}

function countMissing(field, count) {
	if (field.missing !== undefined) return field.missing;
	field.missing = 0;
	for (let i = 0; i < count; i++) {
		const value = field.get(i);
		if (value === null || value.length === 0) field.missing++;
	}
	return field.missing;
}

/** A derived field has no spec, so that it is not packed: it can be made again. */
const unsaved = (field) => ({ ...field, spec: undefined });

const greatestDivisor = (a, b) => (b ? greatestDivisor(b, a % b) : a);

const isWhole = (selection) => !selection || selection.picks?.length === 0;

/** For each code of a field, 1 if the filter keeps it. */
function passTable(field, selection) {
	const passes = new Uint8Array(field.size + 1);
	if (!selection) return passes.fill(1);
	if (selection.range) return passes.fill(1, ...selection.range);
	const codes = field.nodes
		? selection.picks.flatMap((id) =>
				id === null ? [field.size] : field.nodes.find((node) => node.id === id).leaves
			)
		: selection.picks;
	codes.map((code) => (passes[code] = 1));
	return passes;
}

/**
 * Adds rows to a view. With `change`, a row is added when the bit was the only one that kept it out,
 * and taken away when it was in and the bit now keeps it out.
 */
function addRows(view, rows, count, change) {
	const { first, second, splitField, sumField, across, parts, counts, sums, known } = view;
	const isPlain = !first?.offsets && !second?.offsets && !splitField?.offsets && !sumField;
	const a = first?.codes;
	const b = second?.codes;
	const s = splitField?.codes;
	for (let j = 0; j < count; j++) {
		const i = rows[j];
		let sign = 1;
		if (change) {
			const kept = change.failed[i] & change.others;
			if (kept === 0) sign = -1;
			else if (kept !== change.bit) continue;
		}
		if (isPlain) {
			counts[((a ? a[i] : 0) * across + (b ? b[i] : 0)) * parts + (s ? s[i] : 0)] += sign;
			continue;
		}
		const value = sumField ? sumField.values[i] : NaN;
		for (let x = startOf(first, i); x < endOf(first, i); x++)
			for (let y = startOf(second, i); y < endOf(second, i); y++) {
				const cell = ((a ? a[x] : 0) * across + (b ? b[y] : 0)) * parts + (s ? s[i] : 0);
				counts[cell] += sign;
				if (!Number.isNaN(value)) {
					sums[cell] += sign * value;
					known[cell] += sign;
				}
			}
	}
}

const startOf = (field, i) => (field?.offsets ? field.offsets[i] : i);
const endOf = (field, i) => (field?.offsets ? field.offsets[i + 1] : i + 1);
