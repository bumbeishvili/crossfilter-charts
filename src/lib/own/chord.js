import * as d3 from 'd3';
import { addChartType } from 'crossfilter-charts';

const RING = 12; // arc thickness
const LETTER = 6.6; // average letter width
const NAME_HEIGHT = 14;
const NAME_GAP = 8; // space between an arc and its name
const TURN = -1.1; // moves the short arcs to the left side, where their names have room

addChartType('chord', {
	icon: 'swap',
	use: 'A D3 chord diagram that shows which values of a list appear together.',
	about:
		'Wider bands have more {rows} with both values. Click a band to filter by both values, or click an arc to filter by one.',
	fields: { field: { accepts: ['list'] } },
	options: { limit: { type: 'number', default: 10 } },
	hasPairs: true, // count pairs of values
	height: 370,
	draw({ element, items, pick, tip, width, height, theme, state, isMoving }) {
		const itemOf = new Map(items.map((item) => [String(item.codes), item]));
		const pairs = items.filter(({ codes: [a, b], value }) => a !== b && value > 0);
		const paired = new Set(pairs.map(({ codes }) => codes[0]));
		// The pair [a, a] counts all rows with the value a.
		const values = d3
			.sort(items, ({ codes }) => codes[0])
			.filter(({ codes: [a, b] }) => a === b && paired.has(a));
		const layout = d3.chord().padAngle(0.04).sortSubgroups(d3.descending)(
			values.map(({ codes: [a] }) =>
				values.map(({ codes: [b] }) => (a === b ? 0 : itemOf.get(`${a},${b}`).value))
			)
		);
		const arcs = layout.groups.map(({ startAngle, endAngle, index }) => ({
			item: values[index],
			angles: [startAngle + TURN, endAngle + TURN]
		}));
		const bands = layout.map(({ source, target }) => {
			const [from, to] = d3.sort([source, target], ({ index }) => index);
			return {
				item: itemOf.get(`${values[from.index].codes[0]},${values[to.index].codes[0]}`),
				angles: [from.startAngle, from.endAngle, to.startAngle, to.endAngle].map((a) => a + TURN)
			};
		});

		const letters = width < 420 ? 9 : 14; // maximum length of a name
		const outer = Math.min(
			width / 2 - letters * LETTER - NAME_GAP,
			height / 2 - NAME_HEIGHT - NAME_GAP
		);
		const inner = outer - RING;
		const arcOf = d3.arc().innerRadius(inner).outerRadius(outer).cornerRadius(2);
		const ribbonOf = d3.ribbon().radius(inner - 2);
		const middle = d3
			.select(element)
			.selectAll('svg')
			.data([0])
			.join('svg')
			.attr('width', width)
			.attr('height', height)
			.selectAll('g.middle')
			.data([0])
			.join('g')
			.attr('class', 'middle')
			.attr('transform', `translate(${width / 2},${height / 2})`);

		// New marks fade in, old ones fade out, and the rest move.
		const isFirst = !state.isDrawn;
		state.isDrawn = true;
		const fade = (marks) =>
			isMoving ? marks.transition('fade').duration(isFirst ? 900 : 400) : marks.interrupt('fade');
		const marksOf = (name, data) =>
			middle
				.selectAll(`g.${name}s`)
				.data([0])
				.join('g')
				.attr('class', `${name}s`)
				.selectAll(`g.${name}`)
				.data(data, ({ item }) => item.id)
				.join(
					(enter) => enter.append('g').attr('class', name).style('opacity', 0),
					(update) => update,
					(exit) => fade(exit.attr('class', 'gone')).style('opacity', 0).remove()
				)
				.style('cursor', 'pointer')
				.on('click', (event, { item }) => pick(item))
				.on('mousemove', (event, { item }) => tip(event, item))
				.on('mouseenter', (event, { item }) => light(item.codes))
				.on('mouseleave', (event) => {
					tip(event, null);
					light([]);
				});
		const place = (marks, paint) => {
			const pathTo = function ({ angles }) {
				const between = d3.interpolate(
					this.angles ?? (isFirst ? angles.map(() => TURN) : angles),
					angles
				);
				return (share) => paint(d3.select(this), (this.angles = [...between(share)]));
			};
			if (isMoving)
				marks
					.transition()
					.duration(isFirst ? 900 : 400)
					.tween('place', pathTo);
			else
				marks.interrupt().each(function (d) {
					pathTo.call(this, d)(1);
				});
			fade(marks).style('opacity', ({ item }) => (item.isOn ? 1 : 0.15));
		};

		const ribbons = marksOf('band', bands);
		ribbons
			.selectAll('path')
			.data((d) => [d])
			.join('path')
			.attr('fill', ({ item }) => item.color)
			.attr('stroke', theme.panel)
			.attr('stroke-width', 0.5);
		place(ribbons, (mark, [a, b, c, d]) =>
			mark.select('path').attr(
				'd',
				ribbonOf({
					source: { startAngle: a, endAngle: b },
					target: { startAngle: c, endAngle: d }
				})
			)
		);
		// Highlight the bands under the pointer.
		const light = (codes) =>
			ribbons
				.select('path')
				.attr('fill-opacity', ({ item }) =>
					codes.every((code) => item.codes.includes(code)) ? 0.75 : 0.12
				);
		light([]);

		const rings = marksOf('arc', arcs)
			.attr('role', 'button')
			.attr('tabindex', 0)
			.attr('aria-label', ({ item }) => `${item.name}: ${item.value}`)
			.on('keydown', (event, { item }) => {
				if (event.key !== 'Enter' && event.key !== ' ') return;
				event.preventDefault();
				pick(item);
			});
		rings
			.selectAll('path')
			.data((d) => [d])
			.join('path')
			.attr('fill', ({ item }) => item.color);
		// Hide a name if it would overlap the name of a more common value.
		const placeOfName = ([start, end]) => {
			const angle = (start + end) / 2;
			return [Math.sin(angle) * (outer + NAME_GAP), -Math.cos(angle) * (outer + NAME_GAP)];
		};
		const shown = [];
		arcs.map(({ item, angles }) => {
			const [x, y] = placeOfName(angles);
			const isFree = shown.every(
				(other) => other.x * x < 0 || Math.abs(other.y - y) >= NAME_HEIGHT
			);
			if (isFree) shown.push({ x, y, id: item.id });
		});
		rings
			.selectAll('text')
			.data((d) => [d])
			.join('text')
			.attr('dy', '0.35em')
			.attr('font-size', 12.5)
			.attr('fill', theme.ink)
			.text(({ item: { name } }) =>
				name.length > letters ? `${name.slice(0, letters - 1)}…` : name
			)
			.style('opacity', ({ item }) => (shown.some(({ id }) => id === item.id) ? 1 : 0));
		place(rings, (mark, angles) => {
			const [x, y] = placeOfName(angles);
			mark.select('path').attr('d', arcOf({ startAngle: angles[0], endAngle: angles[1] }));
			mark
				.select('text')
				.attr('x', x)
				.attr('y', y)
				.attr('text-anchor', x < 0 ? 'end' : 'start');
		});
	}
});
