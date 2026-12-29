import * as d3 from 'd3';
import { Minus, Plus } from 'lucide';
import { injectStyle } from '../style.js';
import { isStill, PRESS_REACH } from './chart.js';

const STEP = 2;
const ZOOM_MS = 350;
const STILL_MS = 120;
const ICON = 16;

const CSS = `
.cfc-chart .cfc-zoom { position: absolute; z-index: 1; bottom: 0; left: 0; display: flex; overflow: hidden; color: var(--cfc-ink); background: var(--cfc-panel); border: 1px solid var(--cfc-frame); border-radius: var(--cfc-small-radius); }
.cfc-chart .cfc-zoom button { display: grid; place-items: center; min-width: 32px; height: 32px; margin: 0; padding: 0 8px; font: inherit; font-size: 12.5px; color: inherit; background: none; border: 0; cursor: pointer; }
.cfc-chart .cfc-zoom button + button { border-left: 1px solid var(--cfc-line); }
.cfc-chart .cfc-zoom button:hover:enabled { background: var(--cfc-raised); }
.cfc-chart .cfc-zoom button:disabled { color: var(--cfc-muted); opacity: 0.5; cursor: default; }
.cfc-chart .cfc-zoom button:focus-visible { outline-offset: -3px; }
`;

/**
 * Zooming for a map: the + and − buttons, a pinch, the wheel with Ctrl or ⌘, and dragging. There is one for each
 * chart, so that a redraw doesn't end a drag.
 *
 *   closest    the maximum zoom factor
 *   place      draws the chart for a zoom, which is a d3 transform
 *   goal       the point, in pixels of the whole map, that the first zoom step goes to. The center can be empty
 *   canPan     whether a mouse event moves the zoomed map. By default, every drag does
 */
export class Zoom {
	constructor(chart, { closest, place, goal, canPan = () => true }) {
		injectStyle('zoom', CSS);
		Object.assign(this, { chart, closest, place, goal, canPan });
		this.zoomer = d3
			.zoom()
			.scaleExtent([1, closest])
			.clickDistance(PRESS_REACH)
			.duration(isStill() ? 0 : ZOOM_MS)
			.filter((event) => this.accepts(event))
			.on('start', (event) => chart.showTip(event, null))
			.on('zoom', ({ transform, sourceEvent }) => {
				if (sourceEvent) Object.assign(this, { target: null, heading: null });
				this.show(transform);
			});
	}

	accepts(event) {
		const isWhole = this.now().k === 1;
		// The wheel and one finger scroll the page. The map can only be dragged when it is zoomed in.
		if (event.type === 'wheel') return hasZoomKey(event);
		if (event.type === 'dblclick' || event.type === 'touchend')
			return !event.target.closest('[role=button]');
		if (event.touches) return !isWhole || event.touches.length > 1;
		return !isWhole && !event.button && !event.ctrlKey && this.canPan(event);
	}

	/**
	 * Draws the chart with its current zoom. `map` converts between points and the pixels of the whole map with
	 * `toPixels` and `fromPixels`. When the size changes, the same point stays in the center.
	 */
	draw(map) {
		const { svg, chartWidth, chartHeight } = this.chart.getState();
		const { map: oldMap, middle: oldMiddle } = this;
		const corners = [
			[0, 0],
			[chartWidth, chartHeight]
		];
		this.zoomer.extent(corners).translateExtent(corners);
		Object.assign(this, { map, middle: [chartWidth / 2, chartHeight / 2] });
		svg.call(this.zoomer).on(
			'wheel.page',
			(event) => hasZoomKey(event) && event.preventDefault(), // or the page would zoom at the minimum and maximum
			{ passive: false }
		);
		const hasNewSize = oldMiddle && String(oldMiddle) !== String(this.middle);
		if (!hasNewSize) return this.show(d3.zoomTransform(svg.node()));
		const zoomed = this.now();
		const place = map.toPixels(oldMap.fromPixels(zoomed.invert(oldMiddle)));
		return this.chart.withoutMotion(() => this.to(this.around(place, zoomed.k)));
	}

	show(transform) {
		this.place(transform);
		this.chart.getState().svg.style('touch-action', transform.k === 1 ? 'pan-x pan-y' : 'none');
		this.drawButtons(transform.k);
	}

	drawButtons(k) {
		const buttons = [
			{ id: 'plus', icon: Plus, name: 'Zoom in', press: () => this.in(), isOff: k >= this.closest },
			{
				id: 'minus',
				icon: Minus,
				name: 'Zoom out',
				press: () => this.by(1 / STEP),
				isOff: k <= 1
			}
		];
		const box = this.chart
			.getState()
			.d3Container._add('div.cfc-zoom')
			.attr('role', 'group')
			.attr('aria-label', 'Zoom');
		const steps = box
			._add('button.zoom-step', buttons)
			.attr('type', 'button')
			.attr('title', (d) => d.name)
			.attr('aria-label', (d) => d.name)
			.property('disabled', (d) => d.isOff)
			.on('click', (event, d) => d.press());
		const drawings = steps
			._add('svg.zoom-icon', (d) => [d])
			.attr('width', ICON)
			.attr('height', ICON)
			.attr('stroke', 'currentColor');
		this.chart.drawIcons(drawings, (d) => d.icon, ICON);
		box
			._add('button.zoom-all', k > 1 ? [k] : [])
			.attr('type', 'button')
			.text('Reset zoom')
			.on('click', () => this.to(d3.zoomIdentity));
	}

	/** Calls a function once the zoom has stopped for a moment. */
	whenStill(action) {
		clearTimeout(this.timer);
		// The chart may have been removed from the page in the meantime.
		this.timer = setTimeout(() => this.chart.getState().d3Container && action(), STILL_MS);
	}

	/** The current zoom, or the target of a running zoom animation, so that quick clicks add up. */
	now() {
		return this.target ?? d3.zoomTransform(this.chart.getState().svg.node());
	}

	/** Zooms in on the goal, until the reader moves the map. */
	in() {
		const { k } = this.now();
		if (k === 1) this.heading = this.goal();
		if (!this.heading) return this.by(STEP);
		return this.to(this.around(this.heading, Math.min(this.closest, k * STEP)));
	}

	by(factor) {
		const zoomed = this.now();
		const k = Math.max(1, Math.min(this.closest, zoomed.k * factor));
		this.to(this.around(zoomed.invert(this.middle), k));
	}

	/** The zoom that centers a point, as far as the edges of the map allow. */
	around([x, y], k) {
		const { zoomer, middle } = this;
		const zoom = d3.zoomIdentity.translate(middle[0] - k * x, middle[1] - k * y).scale(k);
		return zoomer.constrain()(zoom, zoomer.extent()(), zoomer.translateExtent());
	}

	to(zoom) {
		const { svg, isInstant } = this.chart.getState();
		this.target = zoom;
		const isMoving = !isInstant && !isStill();
		(isMoving ? svg.transition().duration(ZOOM_MS) : svg).call(this.zoomer.transform, zoom);
	}
}

/** Whether the wheel should zoom. A pinch on a trackpad arrives as a wheel with Ctrl. */
const hasZoomKey = (event) => event.ctrlKey || event.metaKey;
