import * as d3 from 'd3';
import { addChartType, allCountries, placeOf } from 'crossfilter-charts';

addChartType('globe', {
	icon: 'globe',
	use: 'A globe drawn with D3 on a canvas. It turns to the country with the most rows.',
	about:
		'A darker country has more {rows}. Drag to turn the globe. Press a country to filter by it.',
	fields: { field: { accepts: ['category', 'list'] } },
	options: { limit: { type: 'number', default: 300 } },
	height: 400,
	draw({ element, items, pick, tip, theme, width, height, state, isMoving }) {
		const canvas = d3.select(element).selectAll('canvas').data([0]).join('canvas');
		const density = window.devicePixelRatio;
		canvas
			.attr('width', width * density)
			.attr('height', height * density)
			.style('width', `${width}px`)
			.style('cursor', 'grab')
			.style('touch-action', 'pan-y');
		const pen = canvas.node().getContext('2d');
		const sphere = { type: 'Sphere' };
		const globe = d3.geoOrthographic().rotate(state.turn ?? [100, -10]);
		globe.fitExtent(
			[
				[2, 2],
				[width - 2, height - 2]
			],
			sphere
		);
		const path = d3.geoPath(globe, pen);

		// How dark and how solid each country is: before, and now.
		const placed = items.filter(({ name }) => placeOf(name)?.shape);
		const itemOf = new Map(placed.map((item) => [placeOf(item.name).shape, item]));
		const most = d3.max(items, ({ value }) => value) || 1;
		const looks = allCountries().map((shape) => {
			const item = itemOf.get(shape);
			return [
				item?.value ? 0.15 + 0.85 * Math.sqrt(item.value / most) : 0,
				(item?.isOn ?? true) ? 1 : 0.3
			];
		});
		const looksAt = d3.interpolate(state.looks ?? looks.map(() => [0, 1]), looks);
		const shade = d3.interpolateLab(theme.land, theme.accent);

		const paint = () => {
			state.turn = globe.rotate();
			pen.setTransform(density, 0, 0, density, 0, 0);
			pen.clearRect(0, 0, width, height);
			const fill = (shape, color, alpha) => {
				pen.beginPath();
				path(shape);
				Object.assign(pen, {
					fillStyle: color,
					globalAlpha: alpha,
					strokeStyle: theme.panel,
					lineWidth: 0.6
				});
				pen.fill();
				pen.stroke();
			};
			fill(sphere, theme.raised, 1);
			allCountries().forEach((shape, i) =>
				fill(shape, shade(state.looks[i][0]), state.looks[i][1])
			);
		};

		// The globe turns to the largest country that the filter keeps, while the colours change.
		const largest = d3.greatest(
			placed.filter(({ isOn }) => isOn),
			({ value }) => value
		);
		const [east, north] = largest ? placeOf(largest.name).point : [0, 20];
		const turnAt = d3.interpolate(globe.rotate(), [-east, -north * 0.6, 0]);
		const show = (share) => {
			state.looks = looksAt(share).map((look) => [...look]);
			globe.rotate(turnAt(share));
			paint();
		};
		canvas.interrupt();
		if (isMoving)
			canvas
				.transition()
				.duration(state.looks ? 700 : 1800)
				.tween('globe', () => show);
		else show(1);

		const itemAt = (event) => {
			const [x, y] = d3.pointer(event, canvas.node());
			if (Math.hypot(x - width / 2, y - height / 2) > globe.scale()) return null;
			const place = globe.invert([x, y]);
			return itemOf.get(allCountries().find((shape) => d3.geoContains(shape, place)));
		};
		const turnBy = ({ dx, dy }) => {
			const [across, up] = globe.rotate();
			const degrees = 60 / globe.scale();
			canvas.interrupt();
			state.looks = looks;
			globe.rotate([across + dx * degrees, Math.max(-70, Math.min(70, up - dy * degrees))]);
			paint();
		};
		canvas
			.call(d3.drag().on('drag', turnBy))
			.on('click', (event) => itemAt(event) && pick(itemAt(event)))
			.on('mousemove', (event) => tip(event, itemAt(event)))
			.on('mouseleave', (event) => tip(event, null));
	}
});
