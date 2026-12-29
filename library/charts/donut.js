import * as d3 from 'd3';
import { Chart, formatCount, formatShare } from './chart.js';
import { fitText } from './text.js';

const RING = 0.3; // the thickness of the ring, as a share of the radius
const ICON_SIZE = 22;
const ROW_HEIGHT = 26;
const LEGEND_WIDTH = 190;
const GAP = 24;

/**
 * The share of each value. The middle shows one value: the one under the pointer, the selected one, or the
 * largest.
 */
export class Donut extends Chart {
	constructor(ownAttrs) {
		super({
			field: null,
			height: 210,
			limit: 8,
			icons: {},
			hasLegend: true,
			marginTop: 2,
			marginBottom: 2,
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
		const colors = this.colorsOf(this.shownField());
		return this.itemsOf(this.getState().views[0]).map((d) => ({ ...d, color: colors[d.id] }));
	}

	/** The ring with the legend beside it, or below it on a narrow chart. */
	places() {
		const { chartWidth, chartHeight, hasLegend, data } = this.getState();
		const listHeight = data.length * ROW_HEIGHT;
		if (!hasLegend)
			return { ring: Math.min(chartWidth, chartHeight), center: [chartWidth / 2, chartHeight / 2] };
		const isBeside = chartWidth > LEGEND_WIDTH + 150 + GAP;
		if (isBeside) {
			const ring = Math.min(chartHeight, chartWidth - LEGEND_WIDTH - GAP, 280);
			const listWidth = Math.min(280, chartWidth - ring - GAP);
			const left = (chartWidth - ring - GAP - listWidth) / 2;
			return {
				ring,
				center: [left + ring / 2, chartHeight / 2],
				list: [left + ring + GAP, Math.max(0, (chartHeight - listHeight) / 2)],
				listWidth
			};
		}
		const ring = Math.min(chartWidth, chartHeight - listHeight - GAP / 2);
		return {
			ring,
			center: [chartWidth / 2, ring / 2],
			list: [0, chartHeight - listHeight],
			listWidth: chartWidth
		};
	}

	leastHeight() {
		const { height, hasLegend, d3Container, container } = this.getState();
		const width = d3.select(container).node().getBoundingClientRect().width;
		const isBeside = width > LEGEND_WIDTH + 150 + GAP;
		return hasLegend && !isBeside && !d3Container
			? height + this.shownField().size * ROW_HEIGHT + GAP / 2
			: height;
	}

	draw() {
		const { chart, data } = this.getState();
		const { ring, center, list, listWidth } = this.places();
		const { name } = this.shownField();
		const radius = Math.max(20, ring / 2);
		const arc = d3
			.arc()
			.innerRadius(radius * (1 - RING))
			.outerRadius(radius)
			.cornerRadius(3)
			.padAngle(0.02);
		const angles = d3
			.pie()
			.sort(null)
			.value((d) => d.value)(data);
		const layer = chart._add('g.ring').attr('transform', `translate(${center})`);
		const picks = this.picksOf(name);
		const resting =
			data.find((d) => d.id === picks[0]) ?? d3.greatest(data, (d) => d.value) ?? data[0];
		this.drawMiddle(layer, resting, radius);
		// Change the text immediately when the pointer moves.
		const showMiddle = (d) => this.withoutMotion(() => this.drawMiddle(layer, d, radius));
		const slices = this.asButtons(layer._add('path.slice', data), name, this.pickOptions())
			.attr('fill', (d) => d.color)
			.on('mouseenter', (event, d) => showMiddle(d))
			.on('mouseleave.middle', () => showMiddle(resting));
		this.fade(slices, (d) => this.opacityOf(name, d.id));
		this.morph(
			slices,
			(d) => ({ startAngle: angles[d.id].startAngle, endAngle: angles[d.id].endAngle }),
			arc
		);
		if (list) this.drawList(list, listWidth, name);
	}

	/** "Other" contains many values, so it can't be clicked. */
	pickOptions() {
		const { hasOther, size, name } = this.shownField();
		return { pick: (d) => (hasOther && d.id === size - 1 ? null : this.togglePick(name, d.id)) };
	}

	drawMiddle(layer, item, radius) {
		const { data } = this.getState();
		const d = { ...item, id: 'middle' }; // one id for all items, so that the number is animated
		const all = d3.sum(data, ({ value }) => value);
		const { icons } = this.shownField();
		const icon = icons?.[d.name];
		const share = Math.min(34, radius * 0.42);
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
			.text(fitText(d.name, radius * (1 - RING) * 1.7, this.textStyle(12.5)));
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
