import * as d3 from 'd3';
import { Hash } from 'lucide';
import { Chart, formatCount, formatShare } from './chart.js';
import { spread } from './labels.js';

const LARGEST = 72; // pixels, the figure
const [THINNEST, THICKEST] = [12, 28]; // pixels, the bar
const CAPTION_HEIGHT = 28;
const NAME_SIZE = 12;
const NAME_HEIGHT = 18; // below the bar
const NAME_GAP = 6;
const WORDS = {
	sum: 'total',
	average: 'average',
	median: 'median',
	min: 'lowest',
	max: 'highest'
};

/** One large number, above a bar that splits the rows by color. */
export class Figure extends Chart {
	constructor(ownAttrs) {
		super({ field: null, show: 'count', height: 96, marginTop: 0, marginBottom: 0, ...ownAttrs });
	}

	openViews() {
		// The bar shows all colors, even if one of them is selected.
		const color = this.colorField();
		return color ? [this.openView([color], { split: null })] : [];
	}

	/** The names are below the bar, if all of them fit next to each other. */
	needsLegend() {
		const widths = this.colorNames().map((name) => this.widthOf(name, NAME_SIZE) + NAME_GAP);
		return super.needsLegend() && d3.sum(widths) > this.getState().svgWidth;
	}

	read() {
		const { store, field, show, views } = this.getState();
		const value = store.measure(field, show);
		const names = views[0]?.first.names ?? [];
		const colors = views[0] ? this.colorsOf(views[0].first) : [];
		const ends = d3.cumsum(names.map((name, code) => views[0].counts[code]));
		return names.length || value !== undefined
			? [
					{
						id: 'figure',
						value,
						parts: names.map((name, code) => ({
							id: code,
							name,
							color: colors[code],
							value: views[0].counts[code],
							from: code ? ends[code - 1] : 0,
							to: ends[code]
						}))
					}
				]
			: [];
	}

	emptied(data) {
		return data.map((d) => ({
			...d,
			value: d.value === null ? null : 0,
			parts: d.parts.map((part) => ({ ...part, from: 0, to: 0 }))
		}));
	}

	draw() {
		const { data, field, show, store, rowsName, chartWidth, chartHeight, theme } = this.getState();
		const [figure] = data;
		const format = show === 'count' ? formatCount : (value) => this.fieldOf(field).format(value);
		const caption =
			show === 'count'
				? `${formatShare(store.passing / store.count)} of ${formatCount(store.count)} ${rowsName}`
				: `${WORDS[show]} ${this.fieldOf(field).label.toLowerCase()}`;
		// The number and the bar grow with the card and are centered vertically.
		const size = Math.min(LARGEST, chartWidth / 6, chartHeight * 0.46);
		const thickness = Math.min(THICKEST, Math.max(THINNEST, chartHeight * 0.1));
		const hasNames = figure.parts.length > 0 && !this.needsLegend();
		const block =
			size + CAPTION_HEIGHT + (figure.parts.length ? thickness : 0) + (hasNames ? NAME_HEIGHT : 0);
		const group = this.getState()
			.chart._add('g.block')
			.attr('transform', `translate(0,${Math.max(0, (chartHeight - block) / 2)})`);
		const texts = group
			._add('text.figure', [figure])
			.attr('y', size * 0.82)
			.attr('font-size', size)
			.attr('font-weight', 700)
			.attr('letter-spacing', '-0.02em')
			.attr('fill', 'var(--cfc-ink)');
		if (figure.value === null) texts.interrupt('count').text('no value');
		else this.writeNumbers(texts, (d) => d.value, format);
		group
			._add('text.caption')
			.attr('y', size + 14)
			.attr('font-size', 13)
			.attr('fill', 'var(--cfc-muted)')
			.text(caption);

		if (!figure.parts.length) return;
		const color = this.colorField();
		const x = d3
			.scaleLinear()
			.domain([0, figure.parts.at(-1).to || 1])
			.range([0, chartWidth]);
		const bars = group
			._add('g.bar')
			.attr('transform', `translate(0,${size + CAPTION_HEIGHT})`)
			._add('rect.part', figure.parts)
			.attr('height', thickness)
			.attr('fill', (d) => d.color)
			.attr('rx', Math.min(2, theme.radius));
		this.asButtons(bars, color.name, {
			pick: (d) => this.togglePickedColor(d.id)
		});
		this.fade(bars, (d) => this.opacityOf(color.name, d.id));
		this.animate(bars)
			.attr('x', (d) => x(d.from))
			.attr('width', (d) => Math.max(0, x(d.to) - x(d.from) - 2));

		// Each name is below the middle of its part. The names next to thin parts move aside.
		const widthOf = (d) => this.widthOf(d.name, NAME_SIZE) + NAME_GAP;
		const names = hasNames ? figure.parts.filter((d) => d.to > d.from) : [];
		const places = spread(
			names.map((d) => ({ ...d, y: (x(d.from) + x(d.to)) / 2, height: widthOf(d) })),
			{ top: -NAME_GAP / 2, bottom: chartWidth + NAME_GAP / 2 }
		);
		const labels = this.marks(group._add('g.name-layer'), 'text.part-name', places, {
			opacityOf: (d) => this.opacityOf(color.name, d.id)
		})
			.attr('y', size + CAPTION_HEIGHT + thickness + NAME_HEIGHT - 4)
			.attr('text-anchor', 'middle')
			.attr('font-size', NAME_SIZE)
			.attr('fill', 'var(--cfc-ink)')
			.text((d) => d.name);
		this.asButtons(labels, color.name, { pick: (d) => this.togglePickedColor(d.id) });
		this.move(labels, (moving) => moving.attr('x', (d) => d.y));
		this.showLast(labels);
	}

	keepClear() {
		return this.getState().chart.selectAll('.figure, .caption').nodes();
	}

	tipOf(d) {
		return { title: d.name, value: formatCount(d.value) };
	}
}

export const types = {
	number: {
		Chart: Figure,
		icon: Hash,
		width: 3,
		shared: ['color'],
		fields: { field: { accepts: ['number'], isOptional: true } },
		options: {
			show: {
				type: 'string',
				default: 'count',
				values: ['count', 'sum', 'average', 'median', 'min', 'max']
			}
		},
		heading: ({ field, show }) => (show === 'count' || !field ? 'Number of {rows}' : '{field}'),
		about:
			'This number is for the {rows} that match the filters. Click a part of the bar to filter by it.',
		check: ({ show = 'count', field }, path) =>
			show === 'count' || field
				? []
				: [`${path}: show "${show}" needs "field", the number to measure.`]
	}
};
