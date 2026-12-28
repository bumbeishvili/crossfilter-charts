import * as d3 from 'd3';
import { ticksOf, withRoom } from './axis.js';
import { Chart } from './chart.js';
import { styleBrush } from './range-chart.js';
import { fitText } from './text.js';

const LABEL_SIZE = 11.5;
const MOST_LABEL_WIDTH = 0.3; // of the chart

/**
 * Two fields, one on each axis. If both are ordered, dragging selects a box, and clicking selects a cell
 * or clears the box. Subclasses implement `drawMarks()`.
 */
export class GridChart extends Chart {
	constructor(ownAttrs) {
		super({
			x: null,
			y: null,
			limit: 14,
			height: 300,
			marginTop: 6,
			marginBottom: 26,
			isExact: false, // marks are placed at the exact value instead of the center of its bin
			...ownAttrs
		});
	}

	/** The field of an axis, and the number of values to show, which is all of them for an ordered field. */
	side(name) {
		const { limit } = this.getState();
		const field = this.fieldOf(this.getState()[name]);
		return { field, size: field.isOrdered ? field.size : Math.min(limit, field.size) };
	}

	/** Whether dragging can select a box. */
	canDrag() {
		return this.side('x').field.isOrdered && this.side('y').field.isOrdered;
	}

	/** The labels of `y`: axis ticks for numbers and dates, or a name for every row. */
	rowTicks(room) {
		const { field, size } = this.side('y');
		if (field.edges) return ticksOf(field, room * 1.6, this.getState());
		return field.names
			.slice(0, size)
			.map((name, code) => ({ id: code, at: code + 0.5, label: name }));
	}

	measure() {
		super.measure();
		const { svgWidth, chartHeight } = this.getState();
		const widest =
			d3.max(this.rowTicks(chartHeight), ({ label }) => this.widthOf(label, LABEL_SIZE)) ?? 0;
		this.setState({ marginLeft: Math.ceil(Math.min(svgWidth * MOST_LABEL_WIDTH, widest)) + 10 });
		this.setSize();
	}

	draw() {
		const { chartWidth, chartHeight } = this.getState();
		const [x, y] = [this.side('x'), this.side('y')];
		this.setState({
			alongX: d3.scaleLinear().domain([0, x.size]).range([0, chartWidth]).clamp(true),
			// Numbers increase upwards. Names are listed from top to bottom.
			alongY: d3
				.scaleLinear()
				.domain([0, y.size])
				.range(y.field.edges ? [chartHeight, 0] : [0, chartHeight])
				.clamp(true)
		});
		this.drawLabels();
		this.drawMarks();
		if (this.canDrag()) this.drawBrush();
	}

	drawLabels() {
		const { chart, alongX, alongY, chartWidth, chartHeight, marginLeft } = this.getState();
		const layer = chart._add('g.label-layer');
		const style = (texts) => texts.attr('font-size', LABEL_SIZE).attr('fill', 'var(--cfc-muted)');
		const { field, size } = this.side('x');
		const step = chartWidth / size;
		const isNamed = !field.edges;
		const columns = isNamed
			? field.names.slice(0, size).map((name, code) => ({
					id: code,
					at: code + 0.5,
					label: field.isOrdered
						? name
						: fitText(name, Math.max(34, step - 6), this.textStyle(LABEL_SIZE))
				}))
			: ticksOf(field, chartWidth, this.getState());
		const short =
			isNamed && field.isOrdered
				? columns.map((d) => ({
						...d,
						label: shortest(d.label, step, (text) => this.widthOf(text, LABEL_SIZE))
					}))
				: columns;
		layer
			._add(
				'text.x-label',
				withRoom(
					short,
					(d) => alongX(d.at),
					(label) => this.widthOf(label, LABEL_SIZE),
					chartWidth + 4
				)
			)
			.call(style)
			.attr('x', (d) => alongX(d.at))
			.attr('y', chartHeight + 17)
			.attr('text-anchor', (d) =>
				alongX(d.at) + this.widthOf(d.label, LABEL_SIZE) / 2 > chartWidth + 4 ? 'end' : 'middle'
			)
			.text((d) => d.label);
		const rows = withRoom(
			d3.sort(this.rowTicks(chartHeight), (d) => alongY(d.at)),
			(d) => alongY(d.at),
			() => LABEL_SIZE - 4
		);
		layer
			._add('text.y-label', rows)
			.call(style)
			.attr('x', -8)
			.attr('y', (d) => alongY(d.at))
			.attr('dy', '0.35em')
			.attr('text-anchor', 'end')
			.text((d) => fitText(d.label, marginLeft - 10, this.textStyle(LABEL_SIZE)));
	}

	/** The selected box: the range on both axes, or null if neither is filtered. */
	pickedBox() {
		const { store } = this.getState();
		const rangeOf = ({ field }) => {
			const picks = this.picksOf(field.name).filter((code) => code < field.size);
			return picks.length ? [d3.min(picks), d3.max(picks) + 1] : null;
		};
		const [x, y] = [this.side('x'), this.side('y')];
		if (!store.selection(x.field.name) && !store.selection(y.field.name)) return null;
		return { x: rangeOf(x) ?? [0, x.size], y: rangeOf(y) ?? [0, y.size] };
	}

	drawBrush() {
		const { chart, alongX, alongY, chartWidth, chartHeight, title } = this.getState();
		const brush = d3
			.brush()
			.extent([
				[0, 0],
				[chartWidth, chartHeight]
			])
			.touchable(false)
			.on('start', (event) => event.sourceEvent && this.startBrush(event.sourceEvent))
			.on('brush', (event) => event.sourceEvent && this.pickBox(event.selection))
			.on('end', (event) => event.sourceEvent && this.endBrush(event));
		const group = chart
			._add('g.cfc-brush')
			.attr('tabindex', 0)
			.attr('role', 'group')
			.attr('aria-label', `${title}. Use the arrow keys to select a cell, and Escape to clear it.`)
			.on('mousemove', (event) => this.showTip(event, this.itemAt(this.cellAt(event))))
			.on('mouseleave', (event) => this.showTip(event, null))
			.on('keydown', (event) => this.moveByKey(event));
		if (this.getState().brushing) return;
		const box = this.pickedBox();
		const corners = box && [box.x.map(alongX), d3.sort(box.y.map(alongY))];
		group.call(brush);
		group.call(brush.move, corners && d3.zip(...corners));
		styleBrush(group);
	}

	cellAt(event) {
		const { chart, alongX, alongY } = this.getState();
		const [left, top] = d3.pointer(event, chart.node());
		const inside = (value, { size }) => Math.min(size - 1, Math.max(0, Math.floor(value)));
		return [
			inside(alongX.invert(left), this.side('x')),
			inside(alongY.invert(top), this.side('y'))
		];
	}

	itemAt([x, y]) {
		return this.getState().data.find((d) => d.x === x && d.y === y) ?? null;
	}

	changesFor(box) {
		return ['x', 'y'].map((name) => {
			const { field, size } = this.side(name);
			const isWhole = !box || (box[name][0] === 0 && box[name][1] === size);
			return [field.name, isWhole ? null : { range: box[name] }];
		});
	}

	pickBox(selection) {
		if (!selection) return;
		const { alongX, alongY, store, lastBox } = this.getState();
		const [[left, top], [right, bottom]] = selection;
		const snap = (scale, edges, { size }) => {
			const [from, to] = d3.sort(edges.map((edge) => Math.round(scale.invert(edge))));
			const first = Math.min(from, size - 1);
			return [first, Math.max(to, first + 1)];
		};
		const box = {
			x: snap(alongX, [left, right], this.side('x')),
			y: snap(alongY, [top, bottom], this.side('y'))
		};
		if (JSON.stringify(box) === JSON.stringify(lastBox)) return;
		this.setState({ lastBox: box });
		store.soon(this.changesFor(box));
	}

	endBrush(event) {
		const { store, lastBox } = this.getState();
		const [x, y] = this.cellAt(event.sourceEvent);
		const isPress = this.stopBrush(event.sourceEvent);
		this.setState({ lastBox: null });
		const box = this.pickedBox();
		if (!isPress) return store.batch(this.changesFor(lastBox ?? box));
		const isInside = box && x >= box.x[0] && x < box.x[1] && y >= box.y[0] && y < box.y[1];
		return store.batch(this.changesFor(isInside ? null : { x: [x, x + 1], y: [y, y + 1] }));
	}

	moveByKey(event) {
		const { store } = this.getState();
		if (event.key === 'Escape') return store.batch(this.changesFor(null));
		const up = this.side('y').field.edges ? 1 : -1;
		const [right, over] =
			{ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, up], ArrowDown: [0, -up] }[
				event.key
			] ?? [];
		if (right === undefined) return undefined;
		event.preventDefault();
		const box = this.pickedBox();
		const move = (range, step, { size }) => {
			const at = Math.min(size - 1, Math.max(0, range ? range[0] + step : 0));
			return [at, at + 1];
		};
		return store.batch(
			this.changesFor({
				x: move(box?.x, right, this.side('x')),
				y: move(box?.y, over, this.side('y'))
			})
		);
	}
}

/** A name, its first three letters, or its first letter: the longest that fits. */
const shortest = (name, room, widthOf) =>
	[name, name.slice(0, 3)].find((text) => widthOf(text) <= room - 4) ?? name.slice(0, 3);
