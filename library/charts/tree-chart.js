import * as d3 from 'd3';
import { OTHER } from '../data/fields.js';
import { Chart } from './chart.js';

export const ROOT = 'root';

/**
 * The base class of tree charts. It adds up the leaves for every node. A category works too, as a tree with one
 * level.
 *
 * An item has an `id`, a `name`, a `level` from 1, its `parent` and `children`.
 */
export class TreeChart extends Chart {
	constructor(ownAttrs) {
		super({ field: null, levels: 3, limit: 12, ...ownAttrs });
	}

	treeField() {
		return this.fieldOf(this.getState().field);
	}

	openViews() {
		return [this.openView([this.getState().field])];
	}

	/** The nodes to show, outer nodes first. Small nodes are grouped into "Other". */
	read() {
		const { views, levels, limit } = this.getState();
		const field = this.treeField();
		const leaves = this.itemsOf(views[0]);
		const nodes =
			field.nodes ??
			field.names.map((name, leaf) => ({ id: leaf, name, level: 1, parent: null, leaves: [leaf] }));
		const childrenOf = this.childrenOf(nodes);
		const add = (all, one) => ({
			count: all.count + one.count,
			value: all.value + one.value,
			parts: all.parts ? all.parts.map((part, i) => addParts(part, one.parts[i])) : one.parts
		});
		const nothing = { count: 0, value: 0, parts: null };
		const grow = (parent, level) => {
			const children = (childrenOf.get(parent?.id ?? null) ?? []).map((node) => ({
				...node,
				...node.leaves.map((leaf) => leaves[leaf]).reduce(add, nothing)
			}));
			const largest = children.slice(0, limit);
			// The rest of the parent: children that are too small to show, and rows without a child.
			const shown = d3.sum(largest, (d) => d.value);
			const total = parent ? parent.value : d3.sum(children, (d) => d.value);
			const hasRest =
				children.length > largest.length || (parent && children.length > 0 && total - shown > 0);
			const rest = hasRest && {
				id: `${parent?.id ?? ''} › *`,
				name: OTHER,
				level,
				parent: parent?.id ?? null,
				isRest: true,
				count:
					(parent?.count ?? d3.sum(children, (d) => d.count)) - d3.sum(largest, (d) => d.count),
				value: total - shown,
				parts: restParts(parent?.parts ?? children.reduce(add, nothing).parts, largest)
			};
			const items = [...largest, ...(rest && rest.value > 0 ? [rest] : [])];
			return items.flatMap((item) => [
				{ ...item, top: parent?.top ?? item.id },
				...(level < levels && !item.isRest
					? grow({ ...item, top: parent?.top ?? item.id }, level + 1)
					: [])
			]);
		};
		return grow(null, 1);
	}

	/**
	 * The children of each node, in the order of their size in the whole dataset. A filter doesn't change this
	 * order.
	 */
	childrenOf(nodes) {
		if (!this.children) {
			const { codes, size } = this.treeField();
			const sizes = new Uint32Array(size + 1);
			for (let i = 0; i < codes.length; i++) sizes[codes[i]]++;
			const sorted = d3.sort(nodes, (node) => -d3.sum(node.leaves, (leaf) => sizes[leaf]));
			this.children = d3.group(sorted, (node) => node.parent);
		}
		return this.children;
	}

	/** The color of a node, which comes from its top-level ancestor. */
	topColors() {
		const { theme } = this.getState();
		const { colors } = this.treeField();
		const tops = this.children.get(null);
		return new Map([
			...tops.map(({ id, name }, i) => [id, colors?.[name] ?? theme.palette[i] ?? theme.other])
		]);
	}

	/** Whether a node, one of its ancestors or one of its descendants is selected. */
	isOn(d) {
		const picks = this.picksOf(this.treeField().name);
		if (!picks.length) return true;
		if (typeof d.id === 'number') return picks.includes(d.id);
		const id = d.isRest ? (d.parent ?? '') : d.id;
		return picks.some(
			(pick) =>
				pick !== null &&
				(`${id} › `.startsWith(`${pick} › `) || (!d.isRest && `${pick} › `.startsWith(`${id} › `)))
		);
	}

	/** Makes nodes clickable. Clicking "Other" selects its parent. */
	asNodes(marks) {
		const { field } = this.getState();
		return this.asButtons(marks, field, {
			codeOf: (d) => (d.isRest ? d.parent : d.id),
			pick: (d) =>
				d.isRest && d.parent === null ? null : this.togglePick(field, d.isRest ? d.parent : d.id)
		});
	}

	tipOf(d) {
		const tip = super.tipOf(d);
		return {
			...tip,
			title: d.isRest && d.parent ? `Other ${String(d.parent).split(' › ').at(-1)}` : d.name
		};
	}
}

const addParts = (a, b) => ({ ...a, from: a.from + b.from, to: a.to + b.to });

/** The parts of a node minus the parts of its visible children. */
const restParts = (all, items) =>
	all.map((part, i) => ({
		...part,
		from: part.from - d3.sum(items, ({ parts }) => parts[i].from),
		to: part.to - d3.sum(items, ({ parts }) => parts[i].to)
	}));
