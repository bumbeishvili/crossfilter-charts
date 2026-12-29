import * as d3 from 'd3';
import { Chart, formatCount, formatShare } from './chart.js';
import { lineShape, placeAround, roomAround } from './labels.js';
import { fitText, wrapText } from './text.js';

const ICON_SIZE = 22;
const NAME_SIZE = 12.5;
const NAME_LINE = 15;
const LABEL_GAP = 4; // between two names with their values
const LEAST_SHAPE = 116; // the width that the shape keeps on a narrow chart, where long names are shortened

/**
 * The share of each value of a category, with the names around the shape. The middle shows one value: the one under the
 * pointer, the selected one, or the largest. Subclasses draw the shape in `draw()`.
 */
export class ShareChart extends Chart {
	constructor(ownAttrs) {
		super({
			field: null,
			height: 210,
			limit: 8,
			hasLegend: true,
			marginTop: 2,
			marginBottom: 2,
			tall: 1, // the height of the shape, as a share of its width
			roomAbove: 8, // pixels for the names above the shape
			roomBelow: 8,
			...ownAttrs
		});
	}

	/** The field with its first values. The rest are grouped into "Other". */
	shownField() {
		const { field, limit, store } = this.getState();
		return store.firstValues(field, limit);
	}

	openViews() {
		return [this.openView([this.shownField()], { split: null })];
	}

	read() {
		const { sum, views } = this.getState();
		const field = this.shownField();
		const colors = this.colorsOf(field);
		const items = this.itemsOf(views[0]).map((d) => ({ ...d, color: colors[d.id] }));
		if (!sum || field.isOrdered) return items;
		this.totals ??= totalsOf(field, this.fieldOf(sum));
		const isOther = ({ id }) => Boolean(field.hasOther) && id === field.size - 1;
		return d3.sort(
			items,
			(a, b) => isOther(a) - isOther(b) || this.totals[b.id] - this.totals[a.id]
		);
	}

	/** The box of the shape, in the middle of the space that the names leave. */
	places() {
		const { chartWidth, chartHeight, hasLegend, tall, roomAbove, roomBelow } = this.getState();
		const [above, below] = hasLegend ? [roomAbove, roomBelow] : [0, 0];
		const room = chartHeight - above - below;
		const beside = hasLegend ? roomAround(this.nameWidth()) : 0;
		const size = Math.max(40, Math.min(chartWidth - 2 * beside, room / tall));
		return { size, left: (chartWidth - size) / 2, top: above + (room - size * tall) / 2 };
	}

	/** The width for the names on each side. A filter doesn't change it. */
	nameWidth() {
		const { chartWidth, data, isInstant, lastNameWidth = 0 } = this.getState();
		const names = this.shownField().names.map((name) => this.widthOf(name, NAME_SIZE));
		const values = data.map((d) => this.widthOf(this.formatValue(d.value), NAME_SIZE, 600));
		const most = (chartWidth - LEAST_SHAPE) / 2 - roomAround(0);
		const needed = Math.min(most, Math.ceil(d3.max([...names, ...values]) ?? 0));
		const width = isInstant ? needed : Math.max(needed, Math.min(most, lastNameWidth));
		this.setState({ lastNameWidth: width });
		return width;
	}

	/**
	 * Shows a value in the middle: the selected one or the largest. Returns a function for the marks. While the
	 * pointer is on a mark, the middle shows the value of that mark.
	 */
	drawResting(layer, width) {
		const { data } = this.getState();
		const picks = this.picksOf(this.shownField().name);
		const resting =
			data.find((d) => d.id === picks[0]) ?? d3.greatest(data, (d) => d.value) ?? data[0];
		this.drawMiddle(layer, resting, width);
		// The text changes immediately when the pointer moves.
		const show = (d) => this.withoutMotion(() => this.drawMiddle(layer, d, width));
		return (marks) =>
			marks.on('mouseenter', (event, d) => show(d)).on('mouseleave.middle', () => show(resting));
	}

	/** "Other" has many values, so a click on it can't select one. */
	pickOptions() {
		const { hasOther, size, name } = this.shownField();
		return { pick: (d) => (hasOther && d.id === size - 1 ? null : this.togglePick(name, d.id)) };
	}

	/** Writes the share and the name of a value around the origin of a layer, in a circle that is `width` wide. */
	drawMiddle(layer, item, width) {
		const { data, hasLegend } = this.getState();
		const d = { ...item, id: 'middle' }; // one id for all items, so that the number is animated
		const all = d3.sum(data, ({ value }) => value);
		const { icons } = this.shownField();
		const icon = icons?.[d.name];
		const share = Math.min(34, width * 0.3);
		const center = (texts) =>
			texts
				.attr('text-anchor', 'middle')
				.attr('fill', 'var(--cfc-ink)')
				.attr('pointer-events', 'none');
		const icons_ = layer
			._add('g.share-icon', icon ? [d] : [])
			.attr('transform', `translate(${-ICON_SIZE / 2},${-share - ICON_SIZE + 10})`)
			.attr('stroke', d.color);
		this.drawIcons(icons_, () => this.iconOf(icon), ICON_SIZE);
		const texts = layer
			._add('text.share', [d])
			.call(center)
			.attr('y', share * 0.32)
			.attr('font-size', share)
			.attr('font-weight', 700);
		this.writeNumbers(texts, ({ value }) => (all ? value / all : 0), formatShare);
		const name = fitText(d.name, width * 0.85, this.textStyle(NAME_SIZE));
		layer
			._add('text.share-name', [d])
			.call(center)
			.attr('y', share * 0.32 + 18)
			.attr('font-size', NAME_SIZE)
			// A name that doesn't fit is next to the shape. Here it is invisible, and the tooltip still avoids its
			// place.
			.attr('visibility', hasLegend && name !== d.name ? 'hidden' : null)
			.text(name);
	}

	keepClear(event, d) {
		const middle = this.getState().chart.selectAll('.share-icon, .share, .share-name');
		return [...middle.nodes(), ...this.labelsOf('.slice-name, .slice-value', d.id)];
	}

	/**
	 * Writes the name and the value of each item next to its slice, with a line between them. `items` have the `angle` of
	 * the middle of their slice, clockwise from the top. `box` has the `radius` of the shape, and the `top` and `bottom`
	 * of the space for the names, from the center.
	 */
	drawNames(layer, items, box, name) {
		if (!this.getState().hasLegend) return null;
		const labels = placeAround(this.labelsFor(items, box), box);
		const opacityOf = (d) => this.opacityOf(name, d.id);
		const lines = this.marks(layer._add('g.line-layer'), 'path.slice-line', labels, { opacityOf })
			.attr('fill', 'none')
			.attr('stroke', (d) => d.color)
			.attr('stroke-width', 1.5);
		this.morph(lines, (d) => d.line, lineShape);
		this.showLast(lines);

		const groups = this.marks(layer._add('g.name-layer'), 'g.slice-label', labels, { opacityOf });
		this.asButtons(groups, name, this.pickOptions());
		this.move(groups, (places) => places.attr('transform', ({ x, y }) => `translate(${x},${y})`));
		groups
			._add('rect.hit-area', (d) => [d])
			.attr('x', (d) => d.left - d.x)
			.attr('y', (d) => -d.height / 2)
			.attr('width', (d) => d.width)
			.attr('height', (d) => d.height)
			.attr('fill', 'transparent');
		const place = (texts) =>
			texts
				.attr('text-anchor', (d) => d.anchor)
				.attr('font-size', NAME_SIZE)
				.attr('fill', 'var(--cfc-ink)');
		const topOf = (d) => (-NAME_LINE * (d.lines.length + d.hasValue)) / 2;
		const baseOf = (d, line) => topOf(d) + (line + 0.78) * NAME_LINE;
		groups
			._add('text.slice-name', (d) => [d])
			.call(place)
			._add('tspan.name-line', (d) => d.lines.map((text, id) => ({ id, text, y: baseOf(d, id) })))
			.attr('x', 0)
			.attr('y', (d) => d.y)
			.text((d) => d.text);
		const values = groups
			._add('text.slice-value', (d) => (d.hasValue ? [d] : []))
			.call(place)
			.attr('y', (d) => baseOf(d, d.lines.length))
			.attr('font-weight', 600);
		this.writeNumbers(
			values,
			(d) => d.value,
			(value) => this.formatValue(value)
		);
		this.showLast(groups);
		return groups;
	}

	/**
	 * The text and the size of each label. If they don't all fit, they have no values, and the smallest are left
	 * out.
	 */
	labelsFor(items, { top, bottom }) {
		const { lastNameWidth: room } = this.getState();
		const style = this.textStyle(NAME_SIZE);
		const labelOf = (d, lines, hasValue) => {
			const widths = lines.map((line) => this.widthOf(line, NAME_SIZE));
			if (hasValue) widths.push(this.widthOf(this.formatValue(d.value), NAME_SIZE, 600));
			const height = (lines.length + hasValue) * NAME_LINE + (hasValue ? LABEL_GAP : 0);
			return { ...d, lines, hasValue, width: d3.max(widths), height };
		};
		const shown = items.filter(({ value }) => value > 0);
		const sides = d3.groups(
			shown.map((d) => {
				const lines = wrapText(d.name, room, style);
				const isWhole = lines.length === 1 || lines.length === 2;
				return labelOf(d, isWhole ? lines : [fitText(d.name, room, style)], true);
			}),
			({ angle }) => Math.sin(angle) < 0
		);
		if (sides.every(([, own]) => d3.sum(own, ({ height }) => height) <= bottom - top))
			return sides.flatMap(([, own]) => own);
		const count = Math.floor((bottom - top) / NAME_LINE);
		return sides.flatMap(([, own]) =>
			d3
				.sort(own, (d) => -d.value)
				.slice(0, count)
				.map((d) => labelOf(d, [fitText(d.name, room, style)], false))
		);
	}

	tipOf(d) {
		const all = d3.sum(this.getState().data, ({ value }) => value);
		return {
			title: d.name,
			value: formatShare(all ? d.value / all : 0),
			rows: [
				{
					name: this.valueName(),
					color: d.color,
					value: this.getState().sum ? this.formatValue(d.value) : formatCount(d.value)
				}
			]
		};
	}
}

/**
 * The sum of each value in the whole dataset. It sets the order of the values, because the codes are in the
 * order of the row counts. A filter doesn't change this order.
 */
function totalsOf({ codes, size }, { values }) {
	const totals = new Float64Array(size + 1);
	for (let i = 0; i < codes.length; i++)
		if (!Number.isNaN(values[i])) totals[codes[i]] += values[i];
	return totals;
}
