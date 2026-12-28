import * as d3 from 'd3';
import { allCountries, placeOf } from '../geo/places.js';
import { iconOf } from '../icons.js';
import { Chart, isStill, PRESS_REACH } from './chart.js';

const LARGEST = 0.07; // the largest bubble's radius, as a part of the map's width
const SMALLEST = 2.5;
const FINGER = 9;
const PALEST = 0.1;
const SHAPE = 0.5; // the height of the map, as a part of its width
const CLOSEST = 8; // how many times the map can be enlarged
const ZOOM_STEP = 2;
const ZOOM_MS = 350;
const ZOOM_ICON = 16;

/**
 * The countries of the world, with a bubble for each value, or filled: `show: 'fill'`. Zooming spreads
 * the bubbles and keeps their size, so that small countries come out from under large ones.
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
		const land = { type: 'FeatureCollection', features: allCountries() };
		const projection = d3.geoNaturalEarth1().fitSize([chartWidth, chartHeight], land);
		const path = d3.geoPath(projection);
		chart
			._add('g.land-layer')
			._add('path.land', allCountries())
			.attr('d', path)
			.attr('fill', 'var(--cfc-land)')
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.6)
			.attr('vector-effect', 'non-scaling-stroke');
		if (show === 'fill') this.drawFill(data, path);
		else this.drawBubbles(data, projection);
		if (hasZoom) this.drawZoom(projection);
	}

	drawFill(data, path) {
		const { chart, theme, field: name, hasEntered } = this.getState();
		const known = data
			.filter(({ place, count }) => place.shape && count)
			.map((d) => ({ ...d, box: path.bounds(d.place.shape), reach: 0 }));
		const [low, high] = d3.extent(known, (d) => d.value);
		const strength = (this.getState().average ? d3.scaleLinear() : d3.scaleSqrt())
			.domain([this.getState().average ? (low ?? 0) : 0, high || 1])
			.range([PALEST, 1]);
		const shade = d3.interpolateLab(theme.panel, theme.accent);
		const shapes = this.marks(chart._add('g.fill-layer'), 'path.country', known, {
			opacityOf: (d) => this.opacityOf(name, d.id)
		});
		this.asButtons(shapes, name)
			.attr('d', (d) => path(d.place.shape))
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.6)
			.attr('vector-effect', 'non-scaling-stroke');
		this.animate(shapes).attr('fill', (d) =>
			hasEntered ? shade(strength(d.value)) : 'var(--cfc-land)'
		);
	}

	drawBubbles(data, projection) {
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
				const at = projection(d.place.point);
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
		// A bubble that would be too small to see is one dot, in the colour that most of its rows have.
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

	drawZoom(projection) {
		const { svg, chartWidth, chartHeight, zoomer = this.makeZoomer() } = this.getState();
		const { projection: oldProjection, middle: oldMiddle } = this.getState();
		const corners = [
			[0, 0],
			[chartWidth, chartHeight]
		];
		zoomer.extent(corners).translateExtent(corners);
		this.setState({ zoomer, projection, middle: [chartWidth / 2, chartHeight / 2] });
		svg.call(zoomer).on(
			'wheel.page',
			(event) => hasZoomKey(event) && event.preventDefault(), // or the page would zoom at the ends
			{ passive: false }
		);
		const hasNewSize = oldMiddle && String(oldMiddle) !== String(this.getState().middle);
		if (hasNewSize) this.keepPlace(oldProjection, oldMiddle);
		else this.placeMap(d3.zoomTransform(svg.node()));
	}

	/** One zoom for the life of the chart, so that a redraw does not end a drag. */
	makeZoomer() {
		return d3
			.zoom()
			.scaleExtent([1, CLOSEST])
			.clickDistance(PRESS_REACH)
			.duration(isStill() ? 0 : ZOOM_MS)
			.filter((event) => {
				const isWhole = this.zoomedTo().k === 1;
				const isOnMark = event.target.closest('[role=button]');
				// The wheel and one finger scroll the page, and the whole map has nowhere to be dragged.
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

	/** Moves everything on the map to where the zoom puts it. */
	placeMap(transform) {
		const { svg, chart, chartWidth, chartHeight } = this.getState();
		const isWhole = transform.k === 1;
		svg
			.style('overflow', isWhole ? null : 'hidden')
			.style('cursor', isWhole ? null : 'grab')
			.style('touch-action', isWhole ? 'pan-x pan-y' : 'none');
		chart.selectAll('.land-layer, .fill-layer').attr('transform', transform);
		chart.selectAll('.bubble').attr('transform', (d) => `translate(${transform.apply(d.at)})`);
		// The keys must not reach a mark that is out of the view.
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
			{ id: 'plus', name: 'Zoom in', press: () => this.zoomIn(), isOff: k >= CLOSEST },
			{ id: 'minus', name: 'Zoom out', press: () => this.zoomBy(1 / ZOOM_STEP), isOff: k <= 1 }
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
		this.drawIcons(drawings, (d) => iconOf(d.id), ZOOM_ICON);
		box
			._add('button.zoom-all', k > 1 ? [k] : [])
			.attr('type', 'button')
			.text('Whole map')
			.on('click', () => this.zoomTo(d3.zoomIdentity));
	}

	/** Where the zoom is, or where a press on a button is taking it, so that quick presses add up. */
	zoomedTo() {
		const { svg, zoomGoal } = this.getState();
		return zoomGoal ?? d3.zoomTransform(svg.node());
	}

	/** The middle of the whole map is an ocean, so the first step goes to the largest amount. */
	zoomIn() {
		const { data, field, projection } = this.getState();
		const picks = this.picksOf(field);
		const picked = data.filter(({ id }) => picks.includes(id));
		const largest = d3.greatest(picked.length ? picked : data, (d) => d.value);
		if (this.zoomedTo().k > 1 || !largest) return this.zoomBy(ZOOM_STEP);
		return this.zoomTo(this.zoomAround(projection(largest.place.point), ZOOM_STEP));
	}

	zoomBy(factor) {
		const zoomed = this.zoomedTo();
		const k = Math.max(1, Math.min(CLOSEST, zoomed.k * factor));
		this.zoomTo(this.zoomAround(zoomed.invert(this.getState().middle), k));
	}

	/** The zoom that has a point of the map in the middle, or as near to it as the map's edges allow. */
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

	/** After a change of size, the same place is in the middle as before. */
	keepPlace(oldProjection, oldMiddle) {
		const { projection } = this.getState();
		const zoomed = this.zoomedTo();
		const place = zoomed.invert(oldMiddle).map((value, i) => {
			const onGlobe = (value - oldProjection.translate()[i]) / oldProjection.scale();
			return onGlobe * projection.scale() + projection.translate()[i];
		});
		this.withoutMotion(() => this.zoomTo(this.zoomAround(place, zoomed.k)));
	}
}

/** Whether the wheel should zoom. A pinch on a trackpad arrives as a wheel with Ctrl. */
const hasZoomKey = (event) => event.ctrlKey || event.metaKey;
