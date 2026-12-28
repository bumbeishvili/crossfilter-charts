import * as d3 from 'd3';
import { ticksOf, withRoom } from './axis.js';
import { Chart } from './chart.js';

const LEVELS = 3; // lines across the chart that tell the scale
const LABEL_SIZE = 11.5;
const BEYOND = 12; // pixels that a level moves past the edge while it comes or goes

/**
 * Bins in order, with a brush. Drag to pick a range, press a bin to pick it alone, press the picked
 * range to clear it, drag it to move it. On a touch screen a second press stretches the range, and
 * dragging scrolls the page. A chart extends it with `drawMarks()`.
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
		const levels = hasLevels
			? d3.ticks(low, high, LEVELS).filter((level) => level > 0 && Number.isFinite(level))
			: [];
		const label = (level) => this.formatLevel(level);
		const labelWidth = d3.max(levels, (level) => this.widthOf(label(level), LABEL_SIZE)) ?? -8;
		if (hasLevels) {
			// The room for the labels stays when they get shorter, or every filter would push the marks aside.
			const { isInstant, marginLeft } = this.getState();
			const needed = Math.ceil(labelWidth + 8);
			this.setState({ marginLeft: isInstant ? needed : Math.max(needed, marginLeft) });
		}
		this.drawSvgAndWrappers();

		const { chartWidth, chartHeight, across: lastAcross } = this.getState();
		this.setState({
			lastAcross,
			// A drag can begin a fraction of a pixel outside, where there are no bins.
			along: d3
				.scaleLinear()
				.domain([0, this.rangeField().size])
				.range([0, chartWidth])
				.clamp(true),
			across: d3.scaleLinear().domain([low, high]).range([chartHeight, 0])
		});
		this.drawLevels(levels, label);
		this.drawTicks();
		this.drawMarks();
		this.drawShade();
		this.drawBrush();
	}

	formatLevel(level) {
		const { sum, average } = this.getState();
		if (sum || average) return this.formatValue(level);
		return level >= 1000 ? d3.format('~s')(level) : d3.format('~r')(level);
	}

	drawLevels(levels, label) {
		const { chart, across, lastAcross = across, chartWidth, chartHeight } = this.getState();
		const placeOn = (scale) => (d) => {
			const y = Math.max(-BEYOND, Math.min(chartHeight + BEYOND, scale(d.level)));
			return `translate(0,${y})`;
		};
		// The lines keep their values and move with the scale, also those that come and those that go.
		const groups = this.marks(
			chart._add('g.level-layer'),
			'g.level',
			levels.map((level) => ({ id: level, level })),
			{ leaveTo: (gone) => this.animate(gone).attr('transform', placeOn(across)) }
		);
		groups
			.filter(function () {
				return !this.hasAttribute('transform');
			})
			.attr('transform', placeOn(lastAcross));
		this.animate(groups).attr('transform', placeOn(across));
		groups
			._add('line.level-line', (d) => [d])
			.attr('x2', chartWidth)
			.attr('stroke', 'var(--cfc-line)');
		groups
			._add('text.level-label', (d) => [d])
			.attr('x', -8)
			.attr('dy', '0.34em')
			.attr('text-anchor', 'end')
			.attr('font-size', LABEL_SIZE)
			.attr('fill', 'var(--cfc-muted)')
			.text((d) => label(d.level));
	}

	drawTicks() {
		const { chart, along, chartWidth, chartHeight } = this.getState();
		const field = this.rangeField();
		const position = (d) => along(d.at);
		const ticks = withRoom(
			ticksOf(field, chartWidth),
			position,
			(label) => this.widthOf(label, LABEL_SIZE),
			chartWidth
		);
		const layer = chart._add('g.tick-layer');
		layer
			._add('line.base')
			.attr('y1', chartHeight)
			.attr('y2', chartHeight)
			.attr('x2', chartWidth)
			.attr('stroke', 'var(--cfc-line)');
		layer
			._add('text.tick-label', ticks)
			.attr('x', position)
			.attr('y', chartHeight + 17)
			.attr('text-anchor', (d) => {
				const half = this.widthOf(d.label, LABEL_SIZE) / 2;
				if (position(d) < half - this.getState().marginLeft) return 'start';
				return position(d) + half > chartWidth ? 'end' : 'middle';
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

	/** The picked range: [first bin, bin after the last], or null. */
	pickedRange() {
		const { store } = this.getState();
		const { name, size } = this.rangeField();
		const selection = store.selection(name);
		if (!selection || selection.range) return selection?.range ?? null;
		const picks = selection.picks.filter((code) => code < size);
		return picks.length ? [d3.min(picks), d3.max(picks) + 1] : null;
	}

	/** Dims the bins that the filter leaves out. */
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
			// The cross says that a drag starts here; on a mark the hand says that a press picks it.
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
				`${title}: arrow keys pick a bar, with Shift they stretch the range, Escape clears`
			)
			.on('mousemove', (event) => showHover(event, this.binAt(event)))
			.on('mouseleave', (event) => showHover(event, null))
			.on('pointerdown', (event) => this.setState({ isTouch: event.pointerType === 'touch' }))
			.on('keydown', (event) => this.moveByKey(event));

		// A redraw during a drag must leave the brush to the pointer.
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
		const [from, to] = selection.map((edge) => Math.round(along.invert(edge)));
		const first = Math.min(from, size - 1);
		const range = [first, Math.max(to, first + 1)];
		if (String(range) === String(this.getState().lastRange)) return;
		this.setState({ lastRange: range });
		this.getState().store.soon([[name, { range }]]);
	}

	endBrush(event) {
		const { isTouch, lastRange } = this.getState();
		const bin = this.binAt(event.sourceEvent);
		const isPress = this.stopBrush(event.sourceEvent);
		this.setState({ lastRange: null });
		const range = this.pickedRange();
		if (!isPress) return this.pick(lastRange ?? range);
		// Where the press is counts, not what it hits: a finger easily hits the edge of the range.
		if (range && bin >= range[0] && bin < range[1]) return this.pick(null);
		return this.pick(
			range && isTouch ? [Math.min(range[0], bin), Math.max(range[1], bin + 1)] : [bin, bin + 1]
		);
	}

	moveByKey(event) {
		const { size } = this.rangeField();
		const range = this.pickedRange();
		if (event.key === 'Escape') return this.pick(null);
		const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
		if (!step) return undefined;
		event.preventDefault();
		if (range && event.shiftKey)
			return this.pick([range[0], Math.min(size, Math.max(range[0] + 1, range[1] + step))]);
		const bin = Math.min(size - 1, Math.max(0, range ? range[0] + step : 0));
		return this.pick([bin, bin + 1]);
	}

	pick(range) {
		this.getState().store.filter(this.rangeField().name, range && { range });
	}
}

/** Colours the box of a brush. `selectAll` matters: `select` would replace the data d3 moves the box by. */
export const styleBrush = (group) =>
	group
		.selectAll('.selection')
		.attr('fill', 'var(--cfc-ink)')
		.attr('fill-opacity', 0.06)
		.attr('stroke', 'var(--cfc-muted)');
