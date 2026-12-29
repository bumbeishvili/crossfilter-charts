import * as d3 from 'd3';
import { Globe, Minus, Plus } from 'lucide';
import { flatMap } from '../geo/flat.js';
import { allCountries, placeOf } from '../geo/places.js';
import { injectStyle } from '../style.js';
import { Chart, isStill, PRESS_REACH } from './chart.js';

const LARGEST = 0.07; // the radius of the largest bubble, as a share of the map width
const SMALLEST = 2.5;
const FINGER = 9;
const PALEST = 0.1;
const SHAPE = 0.5; // the height of the map, as a share of its width
const CLOSEST = 8; // the maximum zoom factor
const ZOOM_STEP = 2;
const ZOOM_MS = 350;
const ZOOM_ICON = 16;
const SAMPLE = 40; // the number of names to look up when the config is checked
const FEW_PLACES = 0.3; // if a smaller share of them is on the map, the config is probably wrong

const CSS = `
.cfc-chart .cfc-zoom { position: absolute; z-index: 1; bottom: 0; left: 0; display: flex; overflow: hidden; color: var(--cfc-ink); background: var(--cfc-panel); border: 1px solid var(--cfc-frame); border-radius: var(--cfc-small-radius); }
.cfc-chart .cfc-zoom button { display: grid; place-items: center; min-width: 32px; height: 32px; margin: 0; padding: 0 8px; font: inherit; font-size: 12.5px; color: inherit; background: none; border: 0; cursor: pointer; }
.cfc-chart .cfc-zoom button + button { border-left: 1px solid var(--cfc-line); }
.cfc-chart .cfc-zoom button:hover:enabled { background: var(--cfc-raised); }
.cfc-chart .cfc-zoom button:disabled { color: var(--cfc-muted); opacity: 0.5; cursor: default; }
.cfc-chart .cfc-zoom button:focus-visible { outline-offset: -3px; }
`;

/**
 * A world map with a bubble for each country, or with filled countries: `show: 'fill'`. Zooming spreads
 * the bubbles without enlarging them, so that small countries are no longer hidden by large ones.
 */
export class WorldMap extends Chart {
	constructor(ownAttrs) {
		super({
			field: null,
			show: 'bubbles',
			hasZoom: true,
			height: 430,
			marginTop: 0,
			marginBottom: 0,
			...ownAttrs
		});
	}

	leastHeight() {
		const { width } = d3.select(this.getState().container).node().getBoundingClientRect();
		return Math.min(this.getState().height, Math.round(width * SHAPE));
	}

	openViews() {
		const { field, show } = this.getState();
		return [this.openView([field], { split: show === 'fill' ? null : this.colorField() })];
	}

	read() {
		return this.itemsOf(this.getState().views[0])
			.map((d) => ({ ...d, place: placeOf(d.name) }))
			.filter(({ place }) => place);
	}

	draw() {
		const { chart, chartWidth, chartHeight, show, hasZoom, data } = this.getState();
		const map = flatMap(allCountries(), [chartWidth, chartHeight]);
		chart
			._add('g.land-layer')
			._add('path.land', allCountries())
			.attr('d', map.pathOf)
			.attr('fill', 'var(--cfc-land)')
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.6)
			.attr('vector-effect', 'non-scaling-stroke');
		if (show === 'fill') this.drawFill(data, map);
		else this.drawBubbles(data, map);
		if (hasZoom) this.drawZoom(map);
	}

	drawFill(data, map) {
		const { chart, theme, field: name, hasEntered } = this.getState();
		const known = data
			.filter(({ place, count }) => place.shape && count)
			.map((d) => ({ ...d, box: map.boxOf(d.place.shape), reach: 0 }));
		const [low, high] = d3.extent(known, (d) => d.value);
		const strength = (this.getState().average ? d3.scaleLinear() : d3.scaleSqrt())
			.domain([this.getState().average ? (low ?? 0) : 0, high || 1])
			.range([PALEST, 1]);
		const shade = d3.interpolateLab(theme.panel, theme.accent);
		const shapes = this.marks(chart._add('g.fill-layer'), 'path.country', known, {
			opacityOf: (d) => this.opacityOf(name, d.id)
		});
		this.asButtons(shapes, name)
			.attr('d', (d) => map.pathOf(d.place.shape))
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.6)
			.attr('vector-effect', 'non-scaling-stroke');
		this.animate(shapes).attr('fill', (d) =>
			hasEntered ? shade(strength(d.value)) : 'var(--cfc-land)'
		);
	}

	drawBubbles(data, map) {
		const { chart, chartWidth, field: name } = this.getState();
		const radius = d3
			.scaleSqrt()
			.domain([0, d3.max(data, (d) => d.value) || 1])
			.range([0, chartWidth * LARGEST]);
		const bubbles = d3
			.sort(
				data.filter(({ count }) => count),
				(d) => -d.value
			)
			.map((d, i, all) => {
				const at = map.at(d.place.point);
				const reach = Math.max(FINGER, radius(d.value));
				return { ...d, at, box: [at, at], reach, order: i / all.length };
			});
		const marks = this.marks(chart._add('g.bubble-layer'), 'g.bubble', bubbles, {
			opacityOf: (d) => this.opacityOf(name, d.id),
			leaveTo: (gone) => this.animate(gone.selectAll('.part')).attr('r', 0)
		});
		this.asButtons(marks, name)
			.attr('transform', (d) => `translate(${d.at})`)
			.order(); // small bubbles on top
		marks
			._add('circle.hit-area', (d) => [d])
			.attr('r', (d) => d.reach)
			.attr('fill', 'transparent');
		// A very small bubble is drawn as one dot, in the most common color of its rows.
		const isDot = (d) => radius(d.value) < SMALLEST;
		const ringsOf = (d) => {
			const { color } = d3.greatest(d.parts, ({ from, to }) => to - from);
			const parts = d.parts
				.toReversed()
				.map((part) => ({ ...part, order: d.order, r: part.to > part.from ? radius(part.to) : 0 }));
			return isDot(d)
				? parts.map((part, i) => ({ ...part, color, r: i || !d.value ? 0 : SMALLEST }))
				: parts;
		};
		const { color } = this.getState();
		const rings = marks
			._add('circle.part', ringsOf)
			.attr('fill', (d) => d.color)
			.attr('stroke', (d) => (color ? 'none' : d.color))
			.attr('fill-opacity', color ? 0.92 : 0.62);
		this.animate(rings).attr('r', (d) => d.r);
	}

	// ---- zooming ----

	drawZoom(map) {
		injectStyle('zoom', CSS);
		const { svg, chartWidth, chartHeight, zoomer = this.makeZoomer() } = this.getState();
		const { map: oldMap, middle: oldMiddle } = this.getState();
		const corners = [
			[0, 0],
			[chartWidth, chartHeight]
		];
		zoomer.extent(corners).translateExtent(corners);
		this.setState({ zoomer, map, middle: [chartWidth / 2, chartHeight / 2] });
		svg.call(zoomer).on(
			'wheel.page',
			(event) => hasZoomKey(event) && event.preventDefault(), // or the page would zoom at the minimum and maximum
			{ passive: false }
		);
		const hasNewSize = oldMiddle && String(oldMiddle) !== String(this.getState().middle);
		if (hasNewSize) this.keepPlace(oldMap, oldMiddle);
		else this.placeMap(d3.zoomTransform(svg.node()));
	}

	/** Created once for each chart, so that a redraw doesn't end a drag. */
	makeZoomer() {
		return d3
			.zoom()
			.scaleExtent([1, CLOSEST])
			.clickDistance(PRESS_REACH)
			.duration(isStill() ? 0 : ZOOM_MS)
			.filter((event) => {
				const isWhole = this.zoomedTo().k === 1;
				const isOnMark = event.target.closest('[role=button]');
				// The wheel and one finger scroll the page. The map can only be dragged when it is zoomed in.
				if (event.type === 'wheel') return hasZoomKey(event);
				if (event.type === 'dblclick' || event.type === 'touchend') return !isOnMark;
				if (event.touches) return !isWhole || event.touches.length > 1;
				return !isWhole && !event.button && !event.ctrlKey;
			})
			.on('start', (event) => this.showTip(event, null))
			.on('zoom', ({ transform, sourceEvent }) => {
				if (sourceEvent) this.setState({ zoomGoal: null });
				this.placeMap(transform);
			});
	}

	/** Applies the current zoom to everything on the map. */
	placeMap(transform) {
		const { svg, chart, chartWidth, chartHeight } = this.getState();
		const isWhole = transform.k === 1;
		svg
			.style('overflow', isWhole ? null : 'hidden')
			.style('cursor', isWhole ? null : 'grab')
			.style('touch-action', isWhole ? 'pan-x pan-y' : 'none');
		chart.selectAll('.land-layer, .fill-layer').attr('transform', transform);
		chart.selectAll('.bubble').attr('transform', (d) => `translate(${transform.apply(d.at)})`);
		// Marks outside the visible area can't get keyboard focus.
		chart.selectAll('.bubble, .country').style('visibility', ({ box, reach }) => {
			const [[left, top], [right, bottom]] = box.map((corner) => transform.apply(corner));
			const isInView =
				right + reach > 0 &&
				left - reach < chartWidth &&
				bottom + reach > 0 &&
				top - reach < chartHeight;
			return isInView ? null : 'hidden';
		});
		this.drawZoomButtons(transform.k);
	}

	drawZoomButtons(k) {
		const buttons = [
			{ id: 'plus', icon: Plus, name: 'Zoom in', press: () => this.zoomIn(), isOff: k >= CLOSEST },
			{
				id: 'minus',
				icon: Minus,
				name: 'Zoom out',
				press: () => this.zoomBy(1 / ZOOM_STEP),
				isOff: k <= 1
			}
		];
		const box = this.getState()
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
			.attr('width', ZOOM_ICON)
			.attr('height', ZOOM_ICON)
			.attr('stroke', 'currentColor');
		this.drawIcons(drawings, (d) => d.icon, ZOOM_ICON);
		box
			._add('button.zoom-all', k > 1 ? [k] : [])
			.attr('type', 'button')
			.text('Reset zoom')
			.on('click', () => this.zoomTo(d3.zoomIdentity));
	}

	/** The current zoom, or the target of a running zoom animation, so that quick clicks add up. */
	zoomedTo() {
		const { svg, zoomGoal } = this.getState();
		return zoomGoal ?? d3.zoomTransform(svg.node());
	}

	/** The center of the map is ocean, so the first zoom step goes to the country with the largest value. */
	zoomIn() {
		const { data, field, map } = this.getState();
		const picks = this.picksOf(field);
		const picked = data.filter(({ id }) => picks.includes(id));
		const largest = d3.greatest(picked.length ? picked : data, (d) => d.value);
		if (this.zoomedTo().k > 1 || !largest) return this.zoomBy(ZOOM_STEP);
		return this.zoomTo(this.zoomAround(map.at(largest.place.point), ZOOM_STEP));
	}

	zoomBy(factor) {
		const zoomed = this.zoomedTo();
		const k = Math.max(1, Math.min(CLOSEST, zoomed.k * factor));
		this.zoomTo(this.zoomAround(zoomed.invert(this.getState().middle), k));
	}

	/** The zoom that centers a point, as far as the edges of the map allow. */
	zoomAround([x, y], k) {
		const { zoomer, middle } = this.getState();
		const zoom = d3.zoomIdentity.translate(middle[0] - k * x, middle[1] - k * y).scale(k);
		return zoomer.constrain()(zoom, zoomer.extent()(), zoomer.translateExtent());
	}

	zoomTo(zoom) {
		const { svg, zoomer, isInstant } = this.getState();
		this.setState({ zoomGoal: zoom });
		const isMoving = !isInstant && !isStill();
		(isMoving ? svg.transition().duration(ZOOM_MS) : svg).call(zoomer.transform, zoom);
	}

	/** Keeps the same point in the center when the size changes. */
	keepPlace(oldMap, oldMiddle) {
		const zoomed = this.zoomedTo();
		const place = this.getState().map.toPixels(oldMap.fromPixels(zoomed.invert(oldMiddle)));
		this.withoutMotion(() => this.zoomTo(this.zoomAround(place, zoomed.k)));
	}
}

/** Whether the wheel should zoom. A pinch on a trackpad arrives as a wheel with Ctrl. */
const hasZoomKey = (event) => event.ctrlKey || event.metaKey;

export const types = {
	map: {
		Chart: WorldMap,
		icon: Globe,
		width: 8,
		shared: ['color', 'sum', 'average'],
		fields: { field: { accepts: ['category', 'list'] } },
		options: {
			show: { type: 'string', default: 'bubbles', values: ['bubbles', 'fill'] },
			hasZoom: { type: 'boolean', default: true }
		},
		heading: '{field}',
		about:
			'Larger bubbles have more {rows}. Click one or more countries to filter by them. To zoom, use the + and − buttons, pinch, or hold Ctrl or ⌘ and scroll. Drag to move the map once you have zoomed in.',
		check: ({ field }, path, store) => {
			const names = store.field(field).names.slice(0, SAMPLE);
			const found = names.filter(placeOf);
			return found.length >= names.length * FEW_PLACES
				? []
				: [
						`${path}.field is "${field}", but only ${found.length} of its ${names.length} most common values were recognized as countries. Use English names or two-letter codes.`
					];
		}
	}
};
