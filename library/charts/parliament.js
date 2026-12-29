import * as d3 from 'd3';
import { Landmark } from 'lucide';
import { ShareChart } from './share-chart.js';

const HOLE = 0.42; // the radius of the first row of seats, as a share of the last one
const SEAT = 0.42; // the radius of a seat, as a share of the distance between two rows
const NAME_ROOM = 24; // for the name of the value below the center of the half circle
const ROOM_ABOVE = 46; // for a name with its value and its line

/** The share of each value, as seats in a half circle like the ones used for election results. */
export class Parliament extends ShareChart {
	constructor(ownAttrs) {
		super({
			seats: 200,
			tall: 0.5,
			roomAbove: ROOM_ABOVE,
			roomBelow: 0,
			marginBottom: NAME_ROOM,
			...ownAttrs
		});
	}

	draw() {
		const { chart, data, seats: count, hasEntered } = this.getState();
		const { size, left, top } = this.places();
		const { name } = this.shownField();
		const { seats, distance } = seatsOf(count);
		// The outer row is half a seat smaller than the half circle, so that its seats stay inside.
		const radius = Math.max(30, size / 2) / (1 + distance * SEAT);
		const ends = d3.cumsum(
			portions(
				count,
				data.map(({ value }) => value)
			)
		);
		const layer = chart
			._add('g.parliament')
			.attr('transform', `translate(${left + size / 2},${top + size / 2})`);

		const owners = seats.map((seat, i) => data[d3.bisectRight(ends, i)]);
		const dots = layer
			._add('g.seat-layer')
			._add(
				'circle.seat',
				seats.map((seat, i) => ({ ...seat, owner: owners[i], order: seat.angle / Math.PI }))
			)
			.attr('cx', (d) => -Math.cos(d.angle) * d.row * radius)
			.attr('cy', (d) => -Math.sin(d.angle) * d.row * radius)
			.attr('pointer-events', 'none');
		this.fade(dots, (d) => (d.owner ? this.opacityOf(name, d.owner.id) : 1));
		this.animate(dots)
			.attr('r', hasEntered ? distance * SEAT * radius : 0)
			.attr('fill', (d) => d.owner?.color ?? 'var(--cfc-raised)');

		// One button for all seats of a value, without gaps between the seats.
		const angleAt = (seat) =>
			seat <= 0 ? 0 : seat >= count ? Math.PI : (seats[seat - 1].angle + seats[seat].angle) / 2;
		const areas = this.asButtons(
			layer._add(
				'path.seat-area',
				data
					.map((d, i) => ({ ...d, first: ends[i - 1] ?? 0, end: ends[i] }))
					.filter((d) => d.end > d.first)
					.map((d) => ({ ...d, angle: (angleAt(d.first) + angleAt(d.end) - Math.PI) / 2 }))
			),
			name,
			this.pickOptions()
		)
			.attr('fill', 'transparent')
			.attr('d', (d) =>
				sector(
					angleAt(d.first),
					angleAt(d.end),
					(HOLE - distance / 2) * radius,
					(1 + distance / 2) * radius
				)
			);
		const middle = layer._add('g.middle').attr('transform', 'translate(0,-6)');
		const showOwn = this.drawResting(middle, 2 * (HOLE - distance / 2) * radius);
		showOwn(areas);
		const box = { radius: size / 2, top: -top - size / 2, bottom: NAME_ROOM };
		this.drawNames(layer, areas.data(), box, name)?.call(showOwn);
	}
}

/**
 * The places of the seats, from left to right: { row, angle }, with 1 as the radius of the last row. `distance`
 * is the space between two rows, which is about the same as between two seats of a row.
 */
function seatsOf(count) {
	const rowsFor = (rows) => {
		const distance = (1 - HOLE) / (rows - 1);
		const radii = d3.range(rows).map((row) => HOLE + row * distance);
		return { distance, radii, room: d3.sum(radii, (radius) => (Math.PI * radius) / distance + 1) };
	};
	let rows = 2;
	while (rowsFor(rows).room < count) rows++;
	const { distance, radii } = rowsFor(rows);
	const seats = portions(count, radii).flatMap((size, i) =>
		d3.range(size).map((seat) => ({
			row: radii[i],
			angle: size > 1 ? (seat / (size - 1)) * Math.PI : Math.PI / 2
		}))
	);
	return {
		distance,
		seats: d3
			.sort(
				seats,
				(d) => d.angle,
				(d) => d.row
			)
			.map((seat, id) => ({ ...seat, id }))
	};
}

/** Splits a number of seats in proportion to some values. The largest remainders get the last seats. */
function portions(count, values) {
	const total = d3.sum(values);
	if (!total) return values.map(() => 0);
	const exact = values.map((value) => (value / total) * count);
	const left = count - d3.sum(exact, Math.floor);
	const lucky = d3
		.sort(d3.range(values.length), (i) => Math.floor(exact[i]) - exact[i])
		.slice(0, left);
	return exact.map((value, i) => Math.floor(value) + (lucky.includes(i) ? 1 : 0));
}

/** The path of a part of a half ring. Angles go from 0 on the left to π on the right. */
function sector(from, to, inner, outer) {
	const at = (angle, radius) => `${-Math.cos(angle) * radius},${-Math.sin(angle) * radius}`;
	return `M${at(from, outer)}A${outer},${outer},0,0,1,${at(to, outer)}L${at(to, inner)}A${inner},${inner},0,0,0,${at(from, inner)}Z`;
}

export const types = {
	parliament: {
		Chart: Parliament,
		icon: Landmark,
		width: 6,
		shared: ['sum'],
		fields: { field: { accepts: ['category'] } },
		options: {
			seats: { type: 'number', default: 200 },
			limit: { type: 'number', default: 8 },
			hasLegend: { type: 'boolean', default: true }
		},
		heading: '{field}',
		about:
			'Every seat stands for the same share of the {rows}. Click a group of seats or its name to filter by it. Click it again to clear the filter.'
	}
};
