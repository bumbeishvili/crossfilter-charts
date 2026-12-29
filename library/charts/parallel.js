import * as d3 from 'd3';
import { SlidersVertical } from 'lucide';
import { placeAmongBins } from '../data/fields.js';
import { RANGE } from '../types.js';
import { LABEL_SIZE, ticksOf, withRoom } from './axis.js';
import { drawOnCanvas } from './canvas.js';
import { Chart, formatCount } from './chart.js';
import { pickedRangeOf, rangeAfterClick, rangeAfterKey, wholeBins } from './ranges.js';
import { rowColors, rowTip } from './rows.js';
import { fitText } from './text.js';

const DEFAULT_AXES = 6;
const BAND = 28; // pixels, the width of the area around an axis where dragging selects a range
const NAME_SIZE = 12;
const NAME_LINE = 16;
const NAME_GAP = 10;
const REACH = 8; // pixels, the maximum distance between the pointer and a line
const TICK_GAP = 6;
const RANGE_LABEL = { height: 20, padding: 8, gap: 7 }; // the label with the selected range
const BEHIND = 0.06; // the opacity of the lines outside the selection

const numberFields = (store) =>
	[...store.fields.values()].filter(({ name, type }) => type === 'number' && !name.includes('.'));

/**
 * One vertical axis for each field, and one line for each row, or for an even sample of them. Dragging along an
 * axis selects a range. The lines are on a canvas below the axes.
 */
export class Parallel extends Chart {
	constructor(ownAttrs) {
		super({
			fields: null,
			limit: 1500,
			name: null,
			height: 340,
			marginLeft: BAND / 2,
			marginRight: BAND / 2,
			marginBottom: 30,
			behind: [], // the lines outside the selection on the axes
			...ownAttrs
		});
	}

	/** The fields of the axes. By default, the first number fields of the data. */
	axisFields() {
		const { fields, store } = this.getState();
		return fields?.map((name) => this.fieldOf(name)) ?? numberFields(store).slice(0, DEFAULT_AXES);
	}

	filteredFields() {
		return this.axisFields();
	}

	openViews() {
		// This view counts the rows that the lines represent. No filter is ignored.
		return [this.getState().store.view({ fields: [], names: [] })];
	}

	read() {
		const { store, limit } = this.getState();
		const names = this.axisFields().map(({ name }) => name);
		const isFiltered = names.some((name) => store.selection(name));
		this.setState({ behind: isFiltered ? this.linesOf(store.sample(limit, names)) : [] });
		return this.linesOf(store.sample(limit, []));
	}

	/** A line for each row, with its position among the bins of every axis, or NaN without a value. */
	linesOf(rows) {
		const fields = this.axisFields();
		const colorOf = rowColors(this);
		return rows.map((row) => ({
			id: row,
			color: colorOf(row),
			places: fields.map((field) => placeOf(field, row))
		}));
	}

	emptied(data) {
		return data;
	}

	/** Names that are too wide for one line are placed on two lines in turn. */
	measure() {
		super.measure();
		const { chartWidth } = this.getState();
		const fields = this.axisFields();
		const step = chartWidth / (fields.length - 1);
		const isStaggered = fields.some(
			({ label }, i) => this.widthOf(label, NAME_SIZE, 600) > roomFor(i, fields.length, step)
		);
		this.setState({ isStaggered, marginTop: NAME_LINE * (isStaggered ? 2 : 1) + NAME_GAP });
		this.setSize();
	}

	draw() {
		const { svg, chart, chartWidth, chartHeight } = this.getState();
		svg.style('position', 'relative').style('z-index', 1); // above the canvas
		const fields = this.axisFields();
		const step = chartWidth / (fields.length - 1);
		const axes = fields
			.map((field, i) => ({
				id: field.name,
				field,
				x: i * step,
				isLast: i === fields.length - 1,
				// Numbers increase upwards. Names are listed from top to bottom.
				along: d3
					.scaleLinear()
					.domain([0, field.size])
					.range(field.edges ? [chartHeight, 0] : [0, chartHeight])
					.clamp(true)
					.unknown(NaN)
			}))
			.map((axis) => ({ ...axis, picked: this.rangeLabel(axis) }));
		this.setState({ axes, step });
		chart.selectAll('.hover-line').remove();
		this.drawLines();
		this.drawAxes();
		this.drawNames();
		this.drawBrushes();
		this.drawRanges();
		this.drawCount();
		svg
			.on('mousemove', (event) => this.showLine(event, this.lineAt(event)))
			.on('mouseleave', (event) => this.showLine(event, null));
	}

	drawLines() {
		const { theme, data, behind, svgWidth, svgHeight, marginLeft, marginTop } = this.getState();
		// The more lines there are, the more transparent they are, so that dense areas stay readable.
		const strength = data.length > 600 ? 0.32 : data.length > 150 ? 0.5 : 0.8;
		drawOnCanvas(this, (pen, share) => {
			// In the entrance animation, the lines grow from left to right.
			pen.beginPath();
			pen.rect(-marginLeft, -marginTop, svgWidth * share, svgHeight);
			pen.clip();
			const stroke = (line, color) => {
				pen.strokeStyle = color;
				pen.beginPath();
				this.trace(pen, line);
				pen.stroke();
			};
			pen.globalAlpha = BEHIND;
			behind.map((line) => stroke(line, theme.muted));
			pen.globalAlpha = strength;
			data.map((line) => stroke(line, line.color));
		});
	}

	/** Draws a line from axis to axis. `pen` is a canvas context or a `d3.path()`. */
	trace(pen, { places }) {
		const { axes } = this.getState();
		const points = axes.map(({ x, along }, i) => [x, along(places[i])]);
		d3.pairs(points).map(([[x0, y0], [x1, y1]]) => {
			if (Number.isNaN(y0 + y1)) return;
			const middle = (x0 + x1) / 2;
			pen.moveTo(x0, y0);
			pen.bezierCurveTo(middle, y0, middle, y1, x1, y1);
		});
	}

	/** The label with the selected range of an axis: above the box, or below it at the top of the chart. */
	rangeLabel({ field, along, x }) {
		const { store, chartWidth } = this.getState();
		const { height, padding, gap } = RANGE_LABEL;
		const range = pickedRangeOf(store, field);
		if (!range) return null;
		const text = field.nameOfRange(...range);
		const width = this.widthOf(text, NAME_SIZE, 600) + 2 * padding;
		const [top, bottom] = d3.sort(range.map(along));
		return {
			id: field.name,
			text,
			width,
			x: Math.max(width / 2 - BAND / 2, Math.min(chartWidth + BAND / 2 - width / 2, x)),
			y: top > height + gap ? top - gap - height : bottom + gap
		};
	}

	drawAxes() {
		const { chart, axes, chartHeight } = this.getState();
		const groups = chart
			._add('g.axis-layer')
			._add('g.axis', axes)
			.attr('transform', ({ x }) => `translate(${x},0)`);
		groups
			._add('line.axis-line', (d) => [d])
			.attr('y2', chartHeight)
			.attr('stroke', 'var(--cfc-ink)')
			.attr('stroke-opacity', 0.55);
		// Next to a selection, the ticks move out of its box, and the label of the range replaces the ones it covers.
		const isCovered = (picked, y) =>
			picked && y > picked.y - TICK_GAP && y < picked.y + RANGE_LABEL.height + TICK_GAP;
		const ticks = groups._add('text.axis-tick', ({ field, along, isLast, picked }) =>
			withRoom(
				d3
					.sort(ticksOf(field, chartHeight, { isExact: true }), ({ at }) => along(at))
					.map((tick) => ({
						...tick,
						y: along(tick.at),
						x: (isLast ? -1 : 1) * (TICK_GAP + (picked ? BAND / 2 : 0))
					}))
					.filter(({ y }) => !isCovered(picked, y)),
				({ y }) => y,
				() => LABEL_SIZE - 4
			)
		);
		ticks
			.attr('class', 'axis-tick cfc-halo')
			.attr('x', ({ x }) => x)
			.attr('y', ({ y }) => y)
			.attr('dy', '0.35em')
			.attr('text-anchor', ({ x }) => (x > 0 ? 'start' : 'end'))
			.attr('font-size', LABEL_SIZE)
			.attr('pointer-events', 'none')
			.text(({ label }) => label);
	}

	drawNames() {
		const { chart, axes, step, isStaggered } = this.getState();
		const anchorOf = (i) => (i === 0 ? 'start' : axes[i].isLast ? 'end' : 'middle');
		chart
			._add('text.axis-name', axes)
			.attr('x', ({ x }, i) => x + ({ start: -1, end: 1 }[anchorOf(i)] ?? 0) * (BAND / 2))
			.attr('y', (d, i) => -NAME_GAP - (isStaggered && i % 2 === 0 ? NAME_LINE : 0))
			.attr('text-anchor', (d, i) => anchorOf(i))
			.attr('font-size', NAME_SIZE)
			.attr('font-weight', 600)
			.attr('fill', ({ picked }) => (picked ? 'var(--cfc-accent)' : 'var(--cfc-ink)'))
			.text(({ field }, i) =>
				fitText(
					field.label,
					roomFor(i, axes.length, step * (isStaggered ? 2 : 1)),
					this.textStyle(NAME_SIZE, 600)
				)
			);
	}

	/** The number of lines, and of the rows that they represent. */
	drawCount() {
		const { chart, chartHeight, marginLeft, data, views, rowsName } = this.getState();
		const all = views[0].counts[0];
		chart
			._add('text.line-count')
			.attr('x', -marginLeft)
			.attr('y', chartHeight + 25)
			.attr('font-size', LABEL_SIZE)
			.attr('fill', 'var(--cfc-muted)')
			.text(
				`${data.length < all ? `${formatCount(data.length)} of ` : ''}${formatCount(all)} ${rowsName}`
			);
	}

	// ---- the line under the pointer ----

	showLine(event, line) {
		const path = d3.path();
		if (line) this.trace(path, line);
		this.getState()
			.chart._add('path.hover-line', line ? [line] : [])
			.attr('d', String(path))
			.attr('fill', 'none')
			.attr('stroke', ({ color }) => color)
			.attr('stroke-width', 3)
			.attr('pointer-events', 'none');
		this.showTip(event, line);
	}

	lineAt(event) {
		const { chart, data, axes, step, brushing } = this.getState();
		if (brushing) return null;
		const [left, top] = d3.pointer(event, chart.node());
		const first = Math.max(0, Math.min(axes.length - 2, Math.floor(left / step)));
		const climb = climbAt((left - axes[first].x) / step);
		const distance = ({ places }) => {
			const [from, to] = [first, first + 1].map((i) => axes[i].along(places[i]));
			return Math.abs(from + (to - from) * climb - top);
		};
		const closest = d3.least(data, distance);
		return closest && distance(closest) < REACH ? closest : null;
	}

	tipOf({ id }) {
		return rowTip(this, id, this.axisFields());
	}

	// ---- selecting ----

	drawBrushes() {
		const { chart, axes, store, chartHeight, brushing } = this.getState();
		const brush = d3
			.brushY()
			.extent(({ x }) => [
				[x - BAND / 2, 0],
				[x + BAND / 2, chartHeight]
			])
			.touchable(false)
			.on('start', (event) => event.sourceEvent && this.startBrush(event.sourceEvent))
			.on('brush', (event, axis) => event.sourceEvent && this.pickRange(event.selection, axis))
			.on('end', (event, axis) => event.sourceEvent && this.endBrush(event.sourceEvent, axis));
		const groups = chart
			._add('g.brush-layer')
			._add('g.cfc-brush', axes)
			.attr('tabindex', 0)
			.attr('role', 'group')
			.attr(
				'aria-label',
				({ field }) =>
					`${field.label}. Use the arrow keys to select a range, Shift and the arrow keys to extend it, and Escape to clear it.`
			)
			.on('pointerdown', (event) => this.setState({ isTouch: event.pointerType === 'touch' }))
			.on('keydown', (event, axis) => {
				const isDown = !axis.field.edges;
				const range = pickedRangeOf(store, axis.field);
				const next = rangeAfterKey(event, range, axis.field.size, { isDown });
				if (next !== undefined) this.pick(axis, next);
			});
		// Don't move the brushes during a drag, because the pointer controls one of them.
		if (brushing) return;
		groups.call(brush);
		groups.call(brush.move, ({ field, along }) => {
			const range = pickedRangeOf(store, field);
			return range && d3.sort(range.map(along));
		});
		// The lines behind the selection have many colors, so it needs a strong fill and thick ends.
		groups
			.selectAll('.selection')
			.attr('fill', 'var(--cfc-accent)')
			.attr('fill-opacity', 0.3)
			.attr('stroke', 'var(--cfc-accent)')
			.attr('stroke-width', 2);
		groups.selectAll('.handle').attr('fill', 'var(--cfc-accent)').attr('rx', 3);
	}

	/** Writes the selected range of each axis. */
	drawRanges() {
		const { chart, axes } = this.getState();
		const { height } = RANGE_LABEL;
		const labels = axes.flatMap(({ picked }) => picked ?? []);
		const groups = chart
			._add('g.range-layer')
			.attr('pointer-events', 'none')
			._add('g.range-label', labels)
			.attr('transform', (d) => `translate(${d.x},${d.y})`);
		groups
			._add('rect.range-box', (d) => [d])
			.attr('x', (d) => -d.width / 2)
			.attr('width', (d) => d.width)
			.attr('height', height)
			.attr('rx', height / 2)
			.attr('fill', 'var(--cfc-accent)');
		groups
			._add('text.range-text', (d) => [d])
			.attr('y', height / 2)
			.attr('dy', '0.35em')
			.attr('text-anchor', 'middle')
			.attr('font-size', NAME_SIZE)
			.attr('font-weight', 600)
			.attr('fill', 'var(--cfc-on-accent)')
			.text((d) => d.text);
	}

	pickRange(selection, { field, along }) {
		if (!selection) return;
		const range = wholeBins(selection.map(along.invert), field.size);
		if (String(range) === String(this.getState().lastRange)) return;
		this.setState({ lastRange: range });
		this.clearHover();
		this.getState().store.soon([[field.name, { range }]]);
	}

	endBrush(event, axis) {
		const { chart, store, isTouch, lastRange } = this.getState();
		const { field, along } = axis;
		const isPress = this.stopBrush(event);
		this.setState({ lastRange: null });
		const range = pickedRangeOf(store, field);
		if (!isPress) return this.pick(axis, lastRange ?? range);
		const bin = Math.floor(along.invert(d3.pointer(event, chart.node())[1]));
		return this.pick(axis, rangeAfterClick(range, Math.min(field.size - 1, bin), isTouch));
	}

	pick({ field }, range) {
		this.getState().store.filter(field.name, range && { range });
	}
}

/** The position of a row among the bins of an axis. */
function placeOf(field, row) {
	if (field.edges)
		return Number.isNaN(field.values[row]) ? NaN : placeAmongBins(field, field.values[row]);
	return field.codes[row] < field.size ? field.codes[row] + 0.5 : NaN;
}

/** The space for the name of an axis, if the next name on the same line is `step` pixels away. */
const roomFor = (i, count, step) =>
	i === 0 || i === count - 1 ? step / 2 + BAND / 2 - 4 : step - 8;

const CURVE = d3.range(0, 1.001, 0.005);
const across = d3.bisector((t) => 1.5 * t * (1 - t) + t ** 3);

/** The height of a curve between two axes, from 0 to 1, at a share of the distance between them. */
function climbAt(share) {
	const t = CURVE[Math.min(CURVE.length - 1, across.left(CURVE, share))];
	return 3 * t ** 2 - 2 * t ** 3;
}

export const types = {
	parallel: {
		Chart: Parallel,
		icon: SlidersVertical,
		width: 12,
		shared: ['color'],
		fields: {},
		options: {
			fields: { type: 'fields', default: null, accepts: RANGE },
			limit: { type: 'number', default: 1500 },
			name: { type: 'field', default: null }
		},
		heading: '{Rows} by several numbers',
		about:
			'Each line is one of the {rows}, and it crosses every axis at its value. Large datasets are shown as an even sample. Drag along an axis to select a range, and click the selection to clear it. The {rows} outside the selection turn gray.',
		check: ({ fields }, path, store) => {
			if (fields && !Array.isArray(fields)) return [];
			const count = (fields ?? numberFields(store)).length;
			if (count > 1) return [];
			return [
				fields
					? `${path}.fields has ${count === 1 ? 'one field' : 'no fields'}. A parallel chart needs at least two, one for each axis.`
					: `${path}: a parallel chart needs at least two number fields. Choose other fields with "fields".`
			];
		}
	}
};
