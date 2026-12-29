import * as d3 from 'd3';
import { Chart, formatCount, formatShare } from './chart.js';
import { fitText } from './text.js';

const ICON_SIZE = 22;
const ROW_HEIGHT = 26;
const LEGEND_WIDTH = 190;
const LEAST_SHAPE = 150; // the width that the shape needs to have the legend beside it
const GAP = 24;

/**
 * The share of each value of a category, with a legend. The middle shows one value: the one under the pointer, the
 * selected one, or the largest. Subclasses draw the shape in `draw()`.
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
			widest: 280, // the maximum width of the shape beside the legend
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

	/** The box of the shape, with the legend beside it, or below it on a narrow chart. */
	places() {
		const { chartWidth, chartHeight, hasLegend, data, tall, widest } = this.getState();
		const listHeight = data.length * ROW_HEIGHT;
		const fit = (width, height) => Math.min(width, height / tall);
		if (!hasLegend) {
			const size = fit(chartWidth, chartHeight);
			return { size, left: (chartWidth - size) / 2, top: (chartHeight - size * tall) / 2 };
		}
		if (this.isBeside(chartWidth)) {
			const size = Math.min(fit(chartWidth - LEGEND_WIDTH - GAP, chartHeight), widest);
			const listWidth = Math.min(280, chartWidth - size - GAP);
			const left = (chartWidth - size - GAP - listWidth) / 2;
			return {
				size,
				left,
				top: (chartHeight - size * tall) / 2,
				list: [left + size + GAP, Math.max(0, (chartHeight - listHeight) / 2)],
				listWidth
			};
		}
		const size = fit(chartWidth, chartHeight - listHeight - GAP / 2);
		return {
			size,
			left: (chartWidth - size) / 2,
			top: 0,
			list: [0, chartHeight - listHeight],
			listWidth: chartWidth
		};
	}

	/** Whether the legend fits beside the shape. */
	isBeside(width) {
		return width > LEGEND_WIDTH + LEAST_SHAPE + GAP;
	}

	leastHeight() {
		const { height, hasLegend, d3Container, container } = this.getState();
		const width = d3.select(container).node().getBoundingClientRect().width;
		return hasLegend && !this.isBeside(width) && !d3Container
			? height + this.shownField().size * ROW_HEIGHT + GAP / 2
			: height;
	}

	/** Shows the value under the pointer in the middle, and otherwise the selected one or the largest. */
	showInMiddle(marks, layer, width) {
		const { data } = this.getState();
		const picks = this.picksOf(this.shownField().name);
		const resting =
			data.find((d) => d.id === picks[0]) ?? d3.greatest(data, (d) => d.value) ?? data[0];
		this.drawMiddle(layer, resting, width);
		// Change the text immediately when the pointer moves.
		const show = (d) => this.withoutMotion(() => this.drawMiddle(layer, d, width));
		marks.on('mouseenter', (event, d) => show(d)).on('mouseleave.middle', () => show(resting));
	}

	/** "Other" contains many values, so it can't be clicked. */
	pickOptions() {
		const { hasOther, size, name } = this.shownField();
		return { pick: (d) => (hasOther && d.id === size - 1 ? null : this.togglePick(name, d.id)) };
	}

	/** Writes the share and the name of a value around the origin of a layer, in a circle that is `width` wide. */
	drawMiddle(layer, item, width) {
		const { data } = this.getState();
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
		layer
			._add('text.share-name', [d])
			.call(center)
			.attr('y', share * 0.32 + 18)
			.attr('font-size', 12.5)
			.text(fitText(d.name, width * 0.85, this.textStyle(12.5)));
	}

	keepClear(event, d) {
		const middle = this.getState().chart.selectAll('.share-icon, .share, .share-name');
		return [...middle.nodes(), ...this.labelsOf('.list-name, .list-value', d.id)];
	}

	drawList([left, top], width, name) {
		const { chart, data } = this.getState();
		const rows = this.asButtons(
			chart._add('g.list')._add('g.list-row', data),
			name,
			this.pickOptions()
		).attr('transform', (d, i) => `translate(${left},${top + i * ROW_HEIGHT})`);
		this.fade(rows, (d) => this.opacityOf(name, d.id));
		rows
			._add('rect.hit-area', (d) => [d])
			.attr('width', width)
			.attr('height', ROW_HEIGHT)
			.attr('fill', 'transparent');
		rows
			._add('rect.swatch', (d) => [d])
			.attr('y', 8)
			.attr('width', 10)
			.attr('height', 10)
			.attr('rx', 3)
			.attr('fill', (d) => d.color);
		const text = (texts) =>
			texts
				.attr('y', ROW_HEIGHT / 2)
				.attr('dy', '0.35em')
				.attr('font-size', 13)
				.attr('fill', 'var(--cfc-ink)');
		const numberWidth = d3.max(data, (d) => this.widthOf(this.formatValue(d.value), 13, 600)) ?? 0;
		rows
			._add('text.list-name', (d) => [d])
			.call(text)
			.attr('x', 18)
			.text((d) => fitText(d.name, width - 30 - numberWidth, this.textStyle(13)));
		const numbers = rows
			._add('text.list-value', (d) => [d])
			.call(text)
			.attr('x', width)
			.attr('text-anchor', 'end')
			.attr('font-weight', 600);
		this.writeNumbers(
			numbers,
			(d) => d.value,
			(value) => this.formatValue(Math.round(value))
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
 * The sum of each value in the whole dataset, for the order of the values. The codes of a field are in the order of
 * its row counts. Filters don't change the order, so that the values stay in place.
 */
function totalsOf({ codes, size }, { values }) {
	const totals = new Float64Array(size + 1);
	for (let i = 0; i < codes.length; i++)
		if (!Number.isNaN(values[i])) totals[codes[i]] += values[i];
	return totals;
}
