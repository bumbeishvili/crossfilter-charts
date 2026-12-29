import * as d3 from 'd3';
import { Globe } from 'lucide';
import { flatMap } from '../geo/flat.js';
import { allCountries, placeOf } from '../geo/places.js';
import { Chart } from './chart.js';
import { Zoom } from './zoom.js';

const LARGEST = 0.07; // the radius of the largest bubble, as a share of the map width
const SMALLEST = 2.5;
const FINGER = 9;
const PALEST = 0.1;
const SHAPE = 0.5; // the height of the map, as a share of its width
const CLOSEST = 8; // the maximum zoom factor
const SAMPLE = 40; // the number of names to look up when the config is checked
const FEW_PLACES = 0.3; // if a smaller share of them is on the map, the config is probably wrong

/**
 * A world map with a bubble for each country, or with filled countries: `show: 'fill'`. Zooming moves the
 * bubbles apart and keeps their size. Large ones then no longer cover small countries.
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

	/** Filled countries show amounts and no colors. */
	needsLegend() {
		return super.needsLegend() && this.getState().show !== 'fill';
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
		const { zoom = this.makeZoom() } = this.getState();
		this.setState({ zoom, map });
		zoom.draw(map);
	}

	makeZoom() {
		return new Zoom(this, {
			closest: CLOSEST,
			place: (transform) => this.placeMap(transform),
			goal: () => this.largestPlace()
		});
	}

	/** The country with the largest value. The center of the map is ocean. Selected countries come first. */
	largestPlace() {
		const { data, field, map } = this.getState();
		const picks = this.picksOf(field);
		const picked = data.filter(({ id }) => picks.includes(id));
		const largest = d3.greatest(picked.length ? picked : data, (d) => d.value);
		return largest && map.at(largest.place.point);
	}

	/** Applies the current zoom to everything on the map. */
	placeMap(transform) {
		const { svg, chart, chartWidth, chartHeight } = this.getState();
		const isWhole = transform.k === 1;
		svg.style('overflow', isWhole ? null : 'hidden').style('cursor', isWhole ? null : 'grab');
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
	}
}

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
		about: ({ show, hasZoom = true }) =>
			`${show === 'fill' ? 'A darker country has {more}' : 'A larger bubble means {more}'}. Click one or more countries to filter by them.${hasZoom ? ' To zoom, use the + and − buttons, pinch, or hold Ctrl or ⌘ and scroll. After you zoom in, drag to move the map.' : ''}`,
		check: ({ field }, path, store) => {
			const names = store.field(field).names.slice(0, SAMPLE);
			const found = names.filter(placeOf);
			return found.length >= names.length * FEW_PLACES
				? []
				: [
						`${path}.field is "${field}", but only ${found.length} of its ${names.length} most common values are countries that the map knows. Use English names or two-letter codes.`
					];
		}
	}
};
