import * as d3 from 'd3';
import { ChartColumnStacked } from 'lucide';
import { drawLevels, levelLabel, levelsOf, makeRoomForLevels } from './axis.js';
import { formatShare } from './chart.js';
import { hasRoom, nameParts, partNameWidth, widestName } from './labels.js';
import { RankedChart } from './ranked-chart.js';
import { fitText, textWidth } from './text.js';

const LEAST_STEP = 54; // pixels from one column to the next, so that names stay readable
const LEVEL_ROOM = 40; // about the width of the labels on the left
const WIDEST = 84;
const COLUMN = 0.72; // the width of a column, as a share of its step
const PART_GAP = 1.5;
const NAME_SIZE = 12;
const NAME_LINE = 14;

/** One column for each value, split by color. With `isGrouped`, the colors are next to each other. */
export class Columns extends RankedChart {
	constructor(ownAttrs) {
		super({
			field: null,
			limit: 12,
			share: false, // stretches every column to 100%
			isGrouped: false,
			height: 280,
			marginTop: 10,
			marginBottom: 2 * NAME_LINE + 10,
			...ownAttrs
		});
	}

	/** The most columns that fit. */
	room() {
		const { limit, svgWidth } = this.getState();
		return Math.max(1, Math.min(limit, Math.floor((svgWidth - LEVEL_ROOM) / LEAST_STEP)));
	}

	/** The names are in the columns, if all of them are short enough. */
	needsLegend() {
		const { svgWidth, field, isGrouped } = this.getState();
		const count = Math.min(this.room(), this.fieldOf(field).size);
		const width = Math.min(WIDEST, ((svgWidth - LEVEL_ROOM) / count) * COLUMN);
		const parts = isGrouped ? this.colorNames().length : 1;
		return super.needsLegend() && !hasRoom(widestName(this), width / parts);
	}

	/** The items, with the bottom and the top of every part on the axis. */
	read() {
		const { share, isGrouped } = this.getState();
		return this.ranked(this.room()).map((d) => {
			const whole = (share && d.value) || 1;
			const parts = d.parts.map((part) => {
				const start = isGrouped ? part.from : 0;
				return { ...part, low: (part.from - start) / whole, high: (part.to - start) / whole };
			});
			return { ...d, parts };
		});
	}

	emptied(data) {
		return data.map((d) => ({
			...d,
			parts: d.parts.map((part) => ({ ...part, low: 0, high: 0 }))
		}));
	}

	draw() {
		const { share, field: name, across: lastAcross, hasEntered } = this.getState();
		// Before the entrance animation, all columns are empty. The scale already fits their real values.
		const real = hasEntered ? this.getState().data : this.read();
		const tallest = d3.max(real, ({ parts }) => d3.max(parts, ({ high }) => high)) || 1;
		const levels = levelsOf(0, tallest);
		const label = share ? formatShare : (level) => levelLabel(this, level);
		makeRoomForLevels(this, levels, label);
		this.drawSvgAndWrappers();

		const { chart, data, chartWidth, chartHeight, theme, isGrouped } = this.getState();
		const across = d3.scaleLinear().domain([0, tallest]).range([chartHeight, 0]);
		this.setState({ across, lastAcross });
		drawLevels(this, levels, label);

		const step = chartWidth / Math.max(1, data.length);
		const width = Math.min(WIDEST, step * COLUMN);
		const items = data.map((d, i) => ({ ...d, place: (i + 0.5) * step, order: i / data.length }));
		const columns = this.marks(chart._add('g.column-layer'), 'g.column', items, {
			opacityOf: (d) => this.opacityOf(name, d.id)
		});
		this.asButtons(columns, name);
		this.move(columns, (places) => places.attr('transform', (d) => `translate(${d.place},0)`));
		columns
			._add('rect.hit-area', (d) => [d])
			.attr('x', -step / 2)
			.attr('width', step)
			.attr('height', chartHeight + this.getState().marginBottom)
			.attr('fill', 'transparent');

		const partWidth = (d) => (isGrouped ? width / d.count : width);
		const parts = columns
			._add('rect.part', (d) =>
				d.parts.map((part, i) => ({ ...part, i, count: d.parts.length, order: d.order }))
			)
			.attr('x', (d) => -width / 2 + (isGrouped ? d.i * partWidth(d) : 0))
			.attr('width', (d) => Math.max(1, partWidth(d) - (isGrouped ? PART_GAP : 0)))
			.attr('rx', Math.min(2, theme.radius))
			.attr('fill', (d) => d.color);
		const heightOf = (d) => {
			const height = across(d.low) - across(d.high);
			return height > 3 * PART_GAP && !isGrouped ? height - PART_GAP : Math.max(0, height);
		};
		// New columns grow from the bottom.
		parts
			.filter(function () {
				return !this.hasAttribute('y');
			})
			.attr('y', chartHeight)
			.attr('height', 0);
		this.animate(parts)
			.attr('y', (d) => across(d.high))
			.attr('height', heightOf);

		const spots = items
			.filter((d) => this.opacityOf(name, d.id) === 1)
			.flatMap((d) =>
				d.parts.map((part, i) => {
					const own = { ...part, count: d.parts.length };
					return {
						...own,
						mark: d.id,
						x: d.place + (isGrouped ? (i + 0.5) * partWidth(own) - width / 2 : 0),
						y: (across(part.low) + across(part.high)) / 2,
						room: heightOf(part)
					};
				})
			)
			.filter((d) => d.name && hasRoom(partNameWidth(this, d.name), partWidth(d), d.room));
		nameParts(this, chart._add('g.part-name-layer'), spots);

		chart
			._add('line.base')
			.attr('y1', chartHeight)
			.attr('y2', chartHeight)
			.attr('x2', chartWidth)
			.attr('stroke', 'var(--cfc-line)');
		columns
			._add('text.column-name', (d) => [d])
			.attr('y', chartHeight + 6)
			.attr('text-anchor', 'middle')
			.attr('font-size', NAME_SIZE)
			.attr('fill', 'var(--cfc-ink)')
			._add('tspan.name-line', (d) => this.nameLines(d.name, step - 4))
			.attr('x', 0)
			.attr('dy', NAME_LINE)
			.text((d) => d.text);
	}

	/** A name in up to two lines. The first line takes as many words as fit. */
	nameLines(name, width) {
		const style = this.textStyle(NAME_SIZE);
		const words = name.split(' ');
		const fitting = d3
			.range(words.length, 0, -1)
			.find((count) => textWidth(words.slice(0, count).join(' '), style) <= width);
		const first = fitting ?? 1;
		return [words.slice(0, first), words.slice(first)]
			.map((line, id) => ({ id, text: fitText(line.join(' '), width, style) }))
			.filter(({ text }) => text);
	}

	tipOf(d) {
		const tip = super.tipOf(d);
		if (!this.getState().share || !d.value) return tip;
		const known = d.parts.filter(({ name, from, to }) => name && to > from);
		return {
			...tip,
			rows: known.map(({ name, color, from, to }) => ({
				name,
				color,
				value: formatShare((to - from) / d.value)
			}))
		};
	}
}

export const types = {
	columns: {
		Chart: Columns,
		icon: ChartColumnStacked,
		width: 6,
		shared: ['color', 'sum', 'average'],
		fields: { field: { accepts: ['category', 'list'] } },
		options: {
			share: { type: 'boolean', default: false },
			isGrouped: { type: 'boolean', default: false },
			limit: { type: 'number', default: 12 }
		},
		heading: '{field}',
		about: ({ share }) =>
			`${share ? 'Each column shows shares of the {amount}' : 'A taller column means {more}'}. Click one or more columns to filter by them.`
	}
};
