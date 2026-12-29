import * as d3 from 'd3';
import { MapPin } from 'lucide';
import { pathOn } from '../geo/flat.js';
import { landShapes } from '../geo/land.js';
import { formatCount } from './chart.js';
import { Scatter } from './scatter.js';
import { injectStyle } from '../style.js';
import { Zoom } from './zoom.js';

const FLATTEST = 0.36; // the smallest height of the chart, as a share of its width
const CONTROLS = 38; // pixels, the space below the dots for the zoom buttons and the number of rows
const EDGE = 0.04; // the space around the dots, as a share of the map
const CLOSEST = 20; // the maximum zoom factor
const CLICK_SIZE = 44; // pixels, the sides of the square that a click selects
const KEY_STEPS = 12; // an arrow key moves the selection by the width of the map divided by this
const CSS = `
.cfc-chart .cfc-map-count { position: absolute; z-index: 1; right: 0; bottom: 0; padding: 3px 8px; font-size: 12px; color: var(--cfc-muted); background: var(--cfc-panel); border-radius: var(--cfc-small-radius); pointer-events: none; }
.cfc-chart:has(> .cfc-map-count):has(.cfc-brush:focus-visible) { outline: 1.5px solid var(--cfc-ink); }
`;
const LIMITS = { longitude: 180, latitude: 90 };

/**
 * A map with a dot for each row, or for an even sample of them. Longitudes and latitudes have the same distance
 * everywhere on the map, so that a selected box is a range of both. The map starts with the area that has dots.
 */
export class DotMap extends Scatter {
	constructor(ownAttrs) {
		super({
			latitude: null,
			longitude: null,
			height: 460,
			marginTop: 0,
			marginBottom: 0,
			...ownAttrs
		});
	}

	/** The coordinates in fine steps. The bins of the fields themselves are too large to select a small area. */
	side(name) {
		const role = { x: 'longitude', y: 'latitude' }[name];
		const field = this.fieldOf(`${this.getState()[role]}.fine`);
		return { field, size: field.size };
	}

	filteredFields() {
		return ['x', 'y'].map((name) => this.side(name).field);
	}

	/** The height that the area with dots needs at the full width of the chart. */
	leastHeight() {
		const { container, height } = this.getState();
		const { width } = d3.select(container).node().getBoundingClientRect();
		const extent = this.extent();
		const shape = extent.height / (extent.width || 1);
		return Math.min(height, Math.round(width * Math.max(FLATTEST, shape)) + CONTROLS);
	}

	/**
	 * The area with dots, in degrees. Towards the poles, a degree of longitude is a shorter distance than a degree
	 * of latitude, so the width is multiplied by the ratio at the middle latitude.
	 */
	extent() {
		const [[west, east], [south, north]] = ['x', 'y'].map((name) => {
			const { edges } = this.side(name).field;
			return [edges[0], edges.at(-1)];
		});
		const ratio = Math.cos((((south + north) / 2) * Math.PI) / 180);
		return { width: (east - west) * ratio, height: north - south };
	}

	/** The map has no axes. */
	rowTicks() {
		return [];
	}

	/** Only rows in the visible area become dots, so that zooming in shows more of them. */
	isShown(longitude, latitude) {
		const { area } = this.getState();
		return (
			!area ||
			(longitude >= area.x[0] &&
				longitude <= area.x[1] &&
				latitude >= area.y[0] &&
				latitude <= area.y[1])
		);
	}

	read() {
		this.setState({ dotArea: this.getState().area });
		return super.read();
	}

	draw() {
		injectStyle('dotmap', CSS);
		const { zoom = this.makeZoom() } = this.getState();
		const map = this.wholeMap();
		this.setState({ zoom, map });
		this.drawLand(map);
		zoom.draw(map);
	}

	makeZoom() {
		return new Zoom(this, {
			closest: CLOSEST,
			place: (transform) => this.placeMap(transform),
			goal: () => this.middleOfDots(),
			canPan: (event) => event.shiftKey
		});
	}

	/** The scales of the map without zoom. The largest area that has all dots fits into the chart. */
	wholeMap() {
		const { chartWidth, chartHeight } = this.getState();
		const [x, y] = ['x', 'y'].map((name) => this.side(name));
		const { width, height } = this.extent();
		const room = chartHeight - CONTROLS;
		const perDegree = (1 - 2 * EDGE) * Math.min(chartWidth / (width || 1), room / (height || 1));
		const around = (middle, length) => [middle - length / 2, middle + length / 2];
		const alongX = d3
			.scaleLinear()
			.domain([0, x.size])
			.range(around(chartWidth / 2, width * perDegree));
		const alongY = d3
			.scaleLinear()
			.domain([0, y.size])
			.range(around(room / 2, height * perDegree).toReversed());
		const binOf = ({ field, size }, value) =>
			((value - field.edges[0]) / (field.edges.at(-1) - field.edges[0])) * size;
		return {
			alongX,
			alongY,
			at: ([longitude, latitude]) => [alongX(binOf(x, longitude)), alongY(binOf(y, latitude))],
			toPixels: ([across, up]) => [alongX(across), alongY(up)],
			fromPixels: ([left, top]) => [alongX.invert(left), alongY.invert(top)]
		};
	}

	drawLand(map) {
		const { svg, chart, chartWidth, chartHeight, landSize } = this.getState();
		svg.style('overflow', 'hidden');
		const land = chart._add('g.land-layer')._add('path.land', landShapes());
		const size = `${chartWidth} ${chartHeight}`;
		if (size === landSize) return;
		this.setState({ landSize: size });
		land
			.attr('d', (geometry) => pathOn(geometry, map.at))
			.attr('fill', 'var(--cfc-land)')
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.6)
			.attr('vector-effect', 'non-scaling-stroke');
	}

	/** Applies the current zoom, and loads the dots of the new area once it stops. */
	placeMap(transform) {
		const { chart, map, zoom, chartWidth, chartHeight } = this.getState();
		const { alongX, alongY } = map;
		const isWhole = transform.k === 1;
		const [[west, north], [east, south]] = [
			[0, 0],
			[chartWidth, chartHeight]
		].map((corner) => map.fromPixels(transform.invert(corner)));
		const valueAt = (name, bin) => {
			const { edges, size } = this.side(name).field;
			return edges[0] + ((edges.at(-1) - edges[0]) * bin) / size;
		};
		const area = isWhole
			? null
			: {
					x: [west, east].map((bin) => valueAt('x', bin)),
					y: [south, north].map((bin) => valueAt('y', bin))
				};
		const hasMoved = JSON.stringify(area) !== JSON.stringify(this.getState().area ?? null);
		this.setState({
			transform,
			area,
			alongX: transform.rescaleX(alongX),
			alongY: transform.rescaleY(alongY)
		});
		chart.select('.land-layer').attr('transform', transform);
		if (!hasMoved) return this.drawOver();
		zoom.whenStill(() => this.withoutMotion(() => this.render()));
		return this.withoutMotion(() => this.drawOver());
	}

	drawOver() {
		this.drawMarks();
		this.drawBrush();
	}

	/** The number of dots, and of the rows that they represent. */
	drawNames() {
		const { d3Container, data, views, rowsName, limit, dotArea } = this.getState();
		const all = views[0].counts[0];
		const shown = formatCount(data.length);
		const inArea = `${shown} ${rowsName} in this area`;
		const text = !dotArea
			? `${data.length < all ? `${shown} of ` : ''}${formatCount(all)} ${rowsName}`
			: data.length < limit
				? inArea
				: `An even sample of ${inArea}`;
		d3Container._add('div.cfc-map-count').text(text);
	}

	/** The first zoom step goes to the selected area, or else to the middle of all dots. */
	middleOfDots() {
		const { data, map } = this.getState();
		const box = this.pickedBox();
		if (box) return map.toPixels([d3.mean(box.x), d3.mean(box.y)]);
		return data.length && map.toPixels(['x', 'y'].map((name) => d3.median(data, (d) => d[name])));
	}

	// ---- selecting ----

	/** The whole map, so that a selection keeps its size when a part of it is out of view. */
	brushArea() {
		return super.brushArea().map((corner) => this.getState().transform.apply(corner));
	}

	drawBrush() {
		super.drawBrush();
		const { chart, area } = this.getState();
		const brush = chart.select('.cfc-brush');
		// `select` instead of `selectAll` would replace the data of the brush.
		brush.on('mousemove.cursor', ({ shiftKey }) =>
			brush.selectAll('.overlay').attr('cursor', area && shiftKey ? 'grab' : 'crosshair')
		);
	}

	/** With Shift, dragging moves the zoomed map. */
	canBrush(event) {
		return super.canBrush(event) && !(event.shiftKey && this.getState().area);
	}

	/** Bins are too small to click, so a click selects a square around the pointer. */
	boxAround([x, y]) {
		const { alongX, alongY } = this.getState();
		const near = (along, bin) =>
			[-CLICK_SIZE / 2, CLICK_SIZE / 2].map((side) => along.invert(along(bin) + side));
		return this.boxBetween(near(alongX, x), near(alongY, y));
	}

	moveByKey(event) {
		const { store, alongX, alongY, chartWidth, chartHeight } = this.getState();
		if (event.key === 'Escape') return store.batch(this.changesFor(null));
		const [right, up] =
			{ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key] ??
			[];
		if (right === undefined) return undefined;
		event.preventDefault();
		const box = this.pickedBox();
		const step = chartWidth / KEY_STEPS;
		const [left, top] = box
			? [alongX(d3.mean(box.x)) + right * step, alongY(d3.mean(box.y)) - up * step]
			: [chartWidth / 2, chartHeight / 2];
		return store.batch(this.changesFor(this.boxAround([alongX.invert(left), alongY.invert(top)])));
	}
}

export const types = {
	dotmap: {
		Chart: DotMap,
		icon: MapPin,
		width: 8,
		shared: ['color'],
		fields: { latitude: { accepts: ['number'] }, longitude: { accepts: ['number'] } },
		options: { limit: { type: 'number', default: 20000 }, name: { type: 'field', default: null } },
		heading: 'Where the {rows} are',
		about:
			'Each dot is one of the {rows}. Large datasets are shown as an even sample, and zooming in shows more of them. Drag to select an area, and click the selection to clear it. To zoom, use the + and − buttons, pinch, or hold Ctrl or ⌘ and scroll. Hold Shift and drag to move the map once you have zoomed in.',
		check: (chart, path, store) =>
			Object.entries(LIMITS).flatMap(([role, most]) => {
				const [low, high] = d3.extent(store.field(chart[role]).values);
				return low >= -most && high <= most
					? []
					: [
							`${path}.${role} is "${chart[role]}", with values from ${low} to ${high}. A ${role} is between -${most} and ${most}.`
						];
			})
	}
};
