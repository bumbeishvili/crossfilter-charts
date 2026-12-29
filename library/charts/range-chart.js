import * as d3 from 'd3';
import {
	drawLevels,
	LABEL_SIZE,
	levelLabel,
	levelsOf,
	makeRoomForLevels,
	ticksOf,
	withOpenEnd,
	withRoom
} from './axis.js';
import { Chart } from './chart.js';
import { pickedRangeOf, rangeAfterClick, rangeAfterKey, wholeBins } from './ranges.js';

/**
 * Ordered bins with a brush. A drag selects a range, and a click selects a bin. A drag of the selection moves
 * it, and a click on it clears it. On a touch screen, a second tap extends the range, and a drag scrolls the
 * page. Subclasses implement `drawMarks()`.
 */
export class RangeChart extends Chart {
	constructor(ownAttrs) {
		super({
			field: null,
			height: 220,
			marginTop: 10,
			marginBottom: 24,
			hasLevels: true,
			...ownAttrs
		});
	}

	/** The field that the brush filters. */
	rangeField() {
		return this.fieldOf(this.getState().field);
	}

	openViews() {
		return [this.openView([this.getState().field])];
	}

	read() {
		return this.itemsOf(this.getState().views[0]);
	}

	/** The smallest and the largest value that the chart has to show. */
	extent() {
		return [0, d3.max(this.getState().data, (d) => d.value) || 1];
	}

	draw() {
		const { hasLevels } = this.getState();
		const [low, high] = this.extent();
		const levels = hasLevels ? this.levelsOf(low, high) : [];
		const label = (level) => this.formatLevel(level);
		if (hasLevels) makeRoomForLevels(this, levels, label);
		this.drawSvgAndWrappers();

		const { chartWidth, chartHeight, across: lastAcross } = this.getState();
		this.setState({
			lastAcross,
			// A drag can start a fraction of a pixel outside the bins.
			along: d3
				.scaleLinear()
				.domain([0, this.rangeField().size])
				.range([0, chartWidth])
				.clamp(true),
			across: this.scaleOf(low, high).range([chartHeight, 0])
		});
		drawLevels(this, levels, label);
		this.drawTicks();
		this.drawMarks();
		this.drawShade();
		this.drawBrush();
	}

	/** The scale from the values to the height of the chart. */
	scaleOf(low, high) {
		return d3.scaleLinear().domain([low, high]);
	}

	/** The values that get a horizontal grid line. */
	levelsOf(low, high) {
		return levelsOf(low, high);
	}

	formatLevel(level) {
		return levelLabel(this, level);
	}

	drawTicks() {
		const { chart, along, chartWidth, chartHeight } = this.getState();
		const field = this.rangeField();
		const position = (d) => along(d.at);
		const widthOf = (label) => this.widthOf(label, LABEL_SIZE);
		const ticks = withOpenEnd(
			withRoom(ticksOf(field, chartWidth), position, widthOf, chartWidth),
			field,
			position,
			widthOf,
			chartWidth
		);
		const isAtEnd = (d) => position(d) + widthOf(d.label) / 2 > chartWidth;
		const layer = chart._add('g.tick-layer');
		layer
			._add('line.base')
			.attr('y1', chartHeight)
			.attr('y2', chartHeight)
			.attr('x2', chartWidth)
			.attr('stroke', 'var(--cfc-line)');
		layer
			._add('text.tick-label', ticks)
			.attr('x', (d) => (isAtEnd(d) ? chartWidth : position(d)))
			.attr('y', chartHeight + 17)
			.attr('text-anchor', (d) => {
				if (position(d) < widthOf(d.label) / 2 - this.getState().marginLeft) return 'start';
				return isAtEnd(d) ? 'end' : 'middle';
			})
			.attr('font-size', LABEL_SIZE)
			.attr('fill', 'var(--cfc-muted)')
			.text((d) => d.label);
	}

	/** The place and size of a box that covers the bins `from` to `to` over the full height. */
	boxOf(from, to) {
		const { along, chartHeight } = this.getState();
		return { x: along(from), y: 0, width: along(to) - along(from), height: chartHeight };
	}

	/** The selected range: [first bin, bin after the last], or null. */
	pickedRange() {
		return pickedRangeOf(this.getState().store, this.rangeField());
	}

	/** Fades the bins outside the filter. */
	drawShade() {
		const { chart, store } = this.getState();
		const { name, size } = this.rangeField();
		const range = this.pickedRange();
		const outside = range
			? [
					[0, range[0]],
					[range[1], size]
				]
			: store.selection(name)
				? [[0, size]]
				: [];
		const shades = this.marks(
			chart._add('g.shade-layer'),
			'rect.shade',
			outside.map(([from, to]) => this.boxOf(from, to)),
			{ opacityOf: () => 0.74 }
		);
		shades.attr('fill', 'var(--cfc-panel)').attr('pointer-events', 'none');
		this.move(shades, (places) =>
			Object.keys(this.boxOf(0, 0)).map((key) => places.attr(key, (d) => d[key]))
		);
	}

	drawBrush() {
		const { chart, along, chartWidth, chartHeight, title } = this.getState();
		const hover = chart
			._add('rect.hover-bin')
			.attr('fill', 'var(--cfc-ink)')
			.attr('opacity', 0.09)
			.attr('pointer-events', 'none');
		const showHover = (event, bin) => {
			const box = bin === null ? { width: 0, height: 0 } : this.boxOf(bin, bin + 1);
			Object.entries(box).map(([name, value]) => hover.attr(name, value));
			this.showTip(event, bin === null ? null : this.itemAt(event, bin));
			if (bin === null || this.getState().brushing) return;
			// A crosshair cursor means that a drag selects a range. A pointer means that a click selects the mark.
			group
				.selectAll('.overlay')
				.attr('cursor', this.isOnMark(event, bin) ? 'pointer' : 'crosshair');
		};

		const brush = d3
			.brushX()
			.extent([
				[0, 0],
				[chartWidth, chartHeight]
			])
			.touchable(false)
			.on('start', (event) => event.sourceEvent && this.startBrush(event.sourceEvent))
			.on('brush', (event) => event.sourceEvent && this.pickRange(event.selection))
			.on('end', (event) => event.sourceEvent && this.endBrush(event));
		const group = chart
			._add('g.cfc-brush')
			.attr('tabindex', 0)
			.attr('role', 'group')
			.attr(
				'aria-label',
				`${title}. Use the arrow keys to select a bar. Hold Shift to select more. Press Escape to clear the selection.`
			)
			.on('mousemove', (event) => showHover(event, this.binAt(event)))
			.on('mouseleave', (event) => showHover(event, null))
			.on('pointerdown', (event) => this.setState({ isTouch: event.pointerType === 'touch' }))
			.on('keydown', (event) => this.moveByKey(event));

		// Don't move the brush during a drag, because the pointer moves it.
		if (this.getState().brushing) return;
		const range = this.pickedRange();
		group.call(brush);
		group.call(brush.move, range && range.map(along));
		styleBrush(group);
	}

	itemAt(event, bin) {
		return this.getState().data[bin];
	}

	isOnMark(event, bin) {
		const { chart, across, data } = this.getState();
		return d3.pointer(event, chart.node())[1] >= across(data[bin].value);
	}

	binAt(event) {
		const { chart, along } = this.getState();
		const bin = Math.floor(along.invert(d3.pointer(event, chart.node())[0]));
		return Math.min(this.rangeField().size - 1, Math.max(0, bin));
	}

	/** Snaps a dragged range to whole bins. */
	pickRange(selection) {
		if (!selection) return;
		const { along } = this.getState();
		const { size, name } = this.rangeField();
		const range = wholeBins(
			selection.map((edge) => along.invert(edge)),
			size
		);
		if (String(range) === String(this.getState().lastRange)) return;
		this.setState({ lastRange: range });
		this.clearHover();
		this.getState().store.soon([[name, { range }]]);
	}

	endBrush(event) {
		const { isTouch, lastRange } = this.getState();
		const bin = this.binAt(event.sourceEvent);
		const isPress = this.stopBrush(event.sourceEvent);
		this.setState({ lastRange: null });
		const range = this.pickedRange();
		if (!isPress) return this.pick(lastRange ?? range);
		if (this.clickMark(event.sourceEvent)) return undefined;
		// The position of the click matters and not its target. A finger easily hits the edge of the range.
		return this.pick(rangeAfterClick(range, bin, isTouch));
	}

	/** Handles a click on something that isn't a bin. Returns whether it did. */
	clickMark() {
		return false;
	}

	moveByKey(event) {
		const range = rangeAfterKey(event, this.pickedRange(), this.rangeField().size);
		if (range !== undefined) this.pick(range);
	}

	pick(range) {
		this.getState().store.filter(this.rangeField().name, range && { range });
	}
}

/**
 * Colors the box of a brush. `select` would replace the data that d3 needs to move the box, so this uses
 * `selectAll`.
 */
export const styleBrush = (group) =>
	group
		.selectAll('.selection')
		.attr('fill', 'var(--cfc-ink)')
		.attr('fill-opacity', 0.06)
		.attr('stroke', 'var(--cfc-muted)');
