import * as d3 from 'd3';
import { allCountries, placeOf } from '../geo/places.js';
import { Chart } from './chart.js';

const LARGEST = 0.07; // the largest bubble's radius, as a part of the map's width
const SMALLEST = 2.5;
const FINGER = 9;
const PALEST = 0.1;
const SHAPE = 0.5; // the height of the map, as a part of its width

/** The countries of the world, with a bubble for each value, or filled: `show: 'fill'`. */
export class WorldMap extends Chart {
	constructor(ownAttrs) {
		super({
			field: null,
			show: 'bubbles',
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
		const { chart, chartWidth, chartHeight, show, data } = this.getState();
		const land = { type: 'FeatureCollection', features: allCountries() };
		const projection = d3.geoNaturalEarth1().fitSize([chartWidth, chartHeight], land);
		const path = d3.geoPath(projection);
		const shapes = chart
			._add('g.land-layer')
			._add('path.land', allCountries())
			.attr('d', path)
			.attr('fill', 'var(--cfc-land)')
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.6);
		if (show === 'fill') return this.drawFill(data, path);
		shapes.on('mouseleave', null);
		return this.drawBubbles(data, projection);
	}

	drawFill(data, path) {
		const { chart, theme, field: name, hasEntered } = this.getState();
		const known = data.filter(({ place, count }) => place.shape && count);
		const [low, high] = d3.extent(known, (d) => d.value);
		const strength = (this.getState().average ? d3.scaleLinear() : d3.scaleSqrt())
			.domain([this.getState().average ? (low ?? 0) : 0, high || 1])
			.range([PALEST, 1]);
		const shade = d3.interpolateLab(theme.panel, theme.accent);
		const shapes = this.asButtons(chart._add('g.fill-layer')._add('path.country', known), name)
			.attr('d', (d) => path(d.place.shape))
			.attr('stroke', 'var(--cfc-panel)')
			.attr('stroke-width', 0.6);
		this.animate(shapes)
			.attr('fill', (d) => (hasEntered ? shade(strength(d.value)) : 'var(--cfc-land)'))
			.attr('opacity', (d) => this.opacityOf(name, d.id));
	}

	drawBubbles(data, projection) {
		const { chart, chartWidth, field: name } = this.getState();
		const radius = d3
			.scaleSqrt()
			.domain([0, d3.max(data, (d) => d.value) || 1])
			.range([0, chartWidth * LARGEST]);
		const bubbles = d3
			.sort(data, (d) => -d.value)
			.map((d, i, all) => ({ ...d, at: projection(d.place.point), order: i / all.length }));
		const marks = this.asButtons(chart._add('g.bubble-layer')._add('g.bubble', bubbles), name)
			.attr('transform', (d) => `translate(${d.at})`)
			.attr('opacity', (d) => this.opacityOf(name, d.id))
			.style('display', (d) => (d.count || !this.getState().hasEntered ? null : 'none'))
			.order(); // small bubbles on top
		marks
			._add('circle.hit-area', (d) => [d])
			.attr('r', (d) => Math.max(FINGER, radius(d.value)))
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
}
