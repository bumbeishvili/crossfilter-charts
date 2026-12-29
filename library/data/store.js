import * as d3 from 'd3';
import { MISSING, finishField, firstValues, inFineSteps, treeLevel } from './fields.js';
import { orderBy } from './order.js';

const MOST_FILTERS = 31; // each filter uses one bit of a 32-bit integer

/**
 * The rows, their filters, and the counts that the charts draw.
 *
 * Each field can have one filter. Each row stores one bit for every filter that it fails. A view counts the rows
 * that pass all filters except those on its own fields, as in Crossfilter. When a filter changes, only the
 * rows whose bit changed are added to or taken from the views.
 */
export class Store {
	constructor({ count, fields }) {
		this.count = count;
		this.fields = new Map(fields.map((field) => [field.name, field]));
		this.failed = new Uint32Array(count);
		this.changed = new Uint32Array(count);
		this.filters = new Map(); // field name to { bit, selection }
		this.tests = new Map(); // filter name to a field with two values, for `filterRows`
		this.views = new Set();
		this.listeners = new Set();
		this.orders = new Map();
		this.shortened = new Map();
		this.waiting = new Map(); // filter changes since the last frame, during a drag
		this.passing = count;
		this.lastMs = 0; // how long the last filter change took
		this.isLive = false; // true during a drag, when charts update without a transition
		this.version = 0;
	}

	/**
	 * Returns a field by name. Three kinds are created on first use: parts of a date, such as `added.weekday`,
	 * levels of a tree, such as `kind.1`, and a number in fine steps, `latitude.fine`.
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
		const datePart = base?.partOf?.(part);
		if (datePart)
			return unsaved(
				finishField(
					name,
					{ type: datePart.isDate ? 'date' : 'category', label: `${base.label}: ${part}` },
					datePart
				)
			);
		if (base?.nodes && base.nodes.some(({ level }) => level === +part))
			return unsaved(treeLevel(base, name, +part));
		if (part === 'fine' && base?.type === 'number') return unsaved(inFineSteps({ ...base, name }));
		return undefined;
	}

	/** A category with its first values, and the rest grouped into "Other", for the colors of a chart. */
	firstValues(name, limit) {
		const key = `${name} ${limit}`;
		if (!this.shortened.has(key)) this.shortened.set(key, firstValues(this.field(name), limit));
		return this.shortened.get(key);
	}

	/**
	 * Counts rows for a chart: by one field, or by two for a grid. `split` splits every count by the
	 * values of another field. `sum` also adds up a number field. Each one is a name or a field. The view
	 * ignores the filters on `names`, which are its own fields by default.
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
		// A chart that is out of view pauses its view, so it isn't updated until the chart is visible again.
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
		if (!field.missingCodes) {
			const { codes, offsets, size } = field;
			field.missingCodes = new Uint8Array(this.count);
			for (let i = 0; i < this.count; i++)
				if (codes[offsets ? offsets[i] : i] === size) field.missingCodes[i] = 1;
		}
		return this.view({ fields: [{ name, codes: field.missingCodes, size: 1 }] });
	}

	/** The number of rows without a value in a field, in the whole dataset. */
	countMissing(name) {
		return countMissing(this.field(name), this.count);
	}

	/** The bits of the filters that a view ignores: those on its own fields. */
	ownBits(view) {
		return view.names.reduce((bits, name) => bits | (this.filters.get(name)?.bit ?? 0), 0);
	}

	/** Counts all rows for a view. */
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
		this.addRows(view, rows.subarray(0, found), 1);
	}

	/** Adds rows to the counts of a view (sign 1), or takes them away (sign -1). */
	addRows(view, rows, sign) {
		const { first, second, splitField, sumField } = view;
		// A view without a field reads zeros, so that one short loop can count for all views.
		this.zeros ??= new Uint8Array(this.count);
		const codes = [first, second, splitField].map((field) => field?.codes ?? this.zeros);
		if (sumField || second?.offsets || splitField?.offsets) addAny(view, rows, sign, codes);
		else if (first?.offsets) addLists(view, rows, sign, codes);
		else addPlain(view, rows, sign, codes);
	}

	/**
	 * Sets the filter of a field. The selection is null for none, { range: [from, after] } for bins that
	 * are next to each other, or { picks: [code, …] }. In a tree, picks are node ids. A row with a list
	 * passes if it has any of the picks, or with `hasAll: true` only if it has all of them.
	 */
	filter(name, selection) {
		return this.batch([[name, selection]]);
	}

	/**
	 * Filters rows with a custom function, in addition to the field filters. The test gets a function that
	 * reads a field of the row: `(get) => get('name')?.includes('bio')`. Null removes the filter. If
	 * the test reads a text field of a packed file, the filter waits until that file has loaded.
	 */
	async filterRows(name, test) {
		if (!test) return this.tests.has(name) ? this.filter(name, null) : this;
		if (this.field(name) && !this.tests.has(name))
			throw new Error(
				`crossfilter-charts: "${name}" is already the name of a field. Choose another name for your filter.`
			);
		const codes = await this.runTest(test);
		this.tests.set(name, { name, label: name, codes, size: 1, names: [name], isTest: true });
		return this.filter(name, { picks: [0] });
	}

	/** 0 for each row that passes the test, or else 1, which means "missing" and fails the filter. */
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

	/** Loads the separate text files of a packed file, for features that need all fields. */
	loadAll() {
		return Promise.all([...this.fields.values()].map((field) => field.load?.()));
	}

	/** Sets filters in the next frame, because a drag fires more events than the screen can show. */
	soon(changes) {
		if (!this.waiting.size) requestAnimationFrame(() => this.waiting.size && this.batch([]));
		changes.map(([name, selection]) => this.waiting.set(name, selection));
	}

	/** Sets several filters and notifies the listeners once. */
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
				throw new Error(
					`crossfilter-charts: up to ${MOST_FILTERS} fields can be filtered at the same time.`
				);
			this.filters.set(name, { bit: 1 << this.filters.size, selection: null });
		}
		const filter = this.filters.get(name);
		filter.selection = isWhole(selection) ? null : selection;
		const { passes, all } = passTable(field, filter.selection);

		const { failed, changed, count } = this;
		const { codes, offsets } = field;
		const { bit } = filter;
		let moved = 0;
		let gained = 0;
		for (let i = 0; i < count; i++) {
			let found = offsets ? 0 : passes[codes[i]];
			if (offsets)
				for (let j = offsets[i]; j < offsets[i + 1] && found !== all; j++)
					found |= passes[codes[j]];
			if (((failed[i] & bit) === 0) === (found === all)) continue;
			changed[moved++] = i;
			if (failed[i] === 0) gained--;
			else if (failed[i] === bit) gained++;
		}
		this.passing += gained;
		const moves = new Map(); // the rows to add and to take away, for views that ignore the same filters
		for (const view of this.views) {
			const own = this.ownBits(view);
			if ((own & bit) !== 0) continue;
			if (view.isPaused) {
				view.isStale = true;
				continue;
			}
			if (!moves.has(own)) moves.set(own, movesOf(changed.subarray(0, moved), failed, ~own, bit));
			const { added, removed } = moves.get(own);
			this.addRows(view, added, 1);
			this.addRows(view, removed, -1);
		}
		for (let j = 0; j < moved; j++) failed[changed[j]] ^= bit;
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

	/** Describes a filter in words. */
	describe(name) {
		const field = this.field(name);
		const selection = this.selection(name);
		if (!selection || field.isTest) return null;
		if (selection.range) return field.nameOfRange(...selection.range);
		return selection.picks
			.map((pick) => (field.nodes ? (pick ?? MISSING) : (field.names[pick] ?? MISSING)))
			.join(selection.hasAll ? ' + ' : ', ');
	}

	/** All rows sorted by a field. The result is cached. */
	order(name) {
		if (!this.orders.has(name)) this.orders.set(name, orderBy(this.field(name), this.count));
		return this.orders.get(name);
	}

	/** A statistic of a number field, for the rows that pass every filter. */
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
		if (kind === 'min' || kind === 'max') return this.outermost(values, kind === 'min' ? -1 : 1);
		const order = this.order(name);
		const found = new Float64Array(this.passing);
		let known = 0;
		for (let j = 0; j < count; j++) {
			const row = order[j];
			if (failed[row] === 0 && !Number.isNaN(values[row])) found[known++] = values[row];
		}
		if (!known) return null;
		return d3.quantileSorted(found.subarray(0, known), 0.5);
	}

	/** The smallest value (side -1) or the largest one (side 1) of the rows that pass every filter. */
	outermost(values, side) {
		const { failed, count } = this;
		let best = null;
		for (let i = 0; i < count; i++)
			if (
				failed[i] === 0 &&
				!Number.isNaN(values[i]) &&
				(best === null || (values[i] - best) * side > 0)
			)
				best = values[i];
		return best;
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
			// Rows without a value stay at the end.
			const known = count - countMissing(field, count);
			for (let j = known - 1; j >= 0; j--) if (failed[order[j]] === 0) rows[found++] = order[j];
			for (let j = known; j < count; j++) if (failed[order[j]] === 0) rows[found++] = order[j];
		}
		return rows;
	}

	/**
	 * An even sample of up to `limit` rows that pass all filters except those on some fields.
	 * `isKnown` can exclude rows.
	 */
	sample(limit, names, isKnown = () => true) {
		const others = ~this.ownBits({ names });
		const { failed, count } = this;
		// Steps of about 0.618 of the dataset cover it evenly and always give the same rows.
		let step = Math.max(1, Math.round(count * 0.6180339887));
		while (greatestDivisor(step, count) !== 1) step++;
		const rows = [];
		for (let j = 0, i = 0; j < count && rows.length < limit; j++, i = (i + step) % count)
			if ((failed[i] & others) === 0 && isKnown(i)) rows.push(i);
		return rows;
	}

	/** Calls the listener whenever a filter changes. Returns a function that removes the listener. */
	onChange(listener) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}
}

function countMissing(field, count) {
	if (field.missing !== undefined) return field.missing;
	const { codes, offsets, size } = field;
	let missing = 0;
	// Codes are much faster to read than values, but a text has none.
	if (codes) for (let i = 0; i < count; i++) missing += codes[offsets ? offsets[i] : i] === size;
	else
		for (let i = 0; i < count; i++) {
			const value = field.get(i);
			if (value === null || value.length === 0) missing++;
		}
	return (field.missing = missing);
}

/** A derived field has no spec, so it isn't packed. It can be created again. */
const unsaved = (field) => ({ ...field, spec: undefined });

const greatestDivisor = (a, b) => (b ? greatestDivisor(b, a % b) : a);

const isWhole = (selection) => !selection || selection.picks?.length === 0;

/**
 * The bits that each code gives to its row, and `all`, the bits that a row needs to pass. This is
 * one shared bit for all selected codes, or with `hasAll` one bit for each pick.
 */
function passTable(field, selection) {
	const passes = new Int32Array(field.size + 1);
	if (!selection) return { passes: passes.fill(1), all: 1 };
	if (selection.range) return { passes: passes.fill(1, ...selection.range), all: 1 };
	if (selection.hasAll) {
		selection.picks.map((code, i) => (passes[code] = 1 << i));
		return { passes, all: 2 ** selection.picks.length - 1 };
	}
	const codes = field.nodes
		? selection.picks.flatMap((id) =>
				id === null ? [field.size] : field.nodes.find((node) => node.id === id).leaves
			)
		: selection.picks;
	codes.map((code) => (passes[code] = 1));
	return { passes, all: 1 };
}

/**
 * Splits the rows whose bit changes: a row is added if this bit was the only one that excluded it, and removed if it
 * was included and the bit now excludes it. `others` are the bits that count.
 */
function movesOf(changed, failed, others, bit) {
	const added = new Uint32Array(changed.length);
	const removed = new Uint32Array(changed.length);
	let gained = 0;
	let lost = 0;
	for (let j = 0; j < changed.length; j++) {
		const kept = failed[changed[j]] & others;
		if (kept === 0) removed[lost++] = changed[j];
		else if (kept === bit) added[gained++] = changed[j];
	}
	return { added: added.subarray(0, gained), removed: removed.subarray(0, lost) };
}

/** Counts rows with one value in each field. */
function addPlain({ counts, across, parts }, rows, sign, [a, b, s]) {
	for (let j = 0; j < rows.length; j++) {
		const i = rows[j];
		counts[(a[i] * across + b[i]) * parts + s[i]] += sign;
	}
}

/** Counts rows with a list of values in the first field. */
function addLists({ first: { offsets }, counts, across, parts }, rows, sign, [a, b, s]) {
	for (let j = 0; j < rows.length; j++) {
		const i = rows[j];
		const rest = b[i] * parts + s[i];
		for (let x = offsets[i]; x < offsets[i + 1]; x++) counts[a[x] * across * parts + rest] += sign;
	}
}

/** Counts rows with lists in any field, and adds up a number. */
function addAny(view, rows, sign, [a, b, s]) {
	const { first, second, sumField, across, parts, counts, sums, known } = view;
	const starts = first?.offsets;
	const startsB = second?.offsets;
	for (let j = 0; j < rows.length; j++) {
		const i = rows[j];
		const value = sumField ? sumField.values[i] : NaN;
		const xEnd = starts ? starts[i + 1] : i + 1;
		const yEnd = startsB ? startsB[i + 1] : i + 1;
		for (let x = starts ? starts[i] : i; x < xEnd; x++)
			for (let y = startsB ? startsB[i] : i; y < yEnd; y++) {
				const cell = (a[x] * across + b[y]) * parts + s[i];
				counts[cell] += sign;
				if (!Number.isNaN(value)) {
					sums[cell] += sign * value;
					known[cell] += sign;
				}
			}
	}
}
