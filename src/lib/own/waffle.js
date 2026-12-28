import { addChartType } from 'crossfilter-charts';

const SIDE = 10; // squares

addChartType('waffle', {
	icon: 'grid',
	use: 'Your own drawing code: a hundred squares, one for each percent.',
	about: 'Each square is 1% of the {rows}. Press a square to filter by its value.',
	fields: { field: { accepts: ['category'] } },
	draw({ element, items, total, width, height, pick, tip }) {
		const itemAt = (share) => items.find((item) => (share -= item.share) < 0) ?? items.at(-1);
		const squares = Array.from({ length: total ? SIDE ** 2 : 0 }, (_, i) =>
			itemAt((i + 0.5) / SIDE ** 2)
		);
		const size = Math.min(width, height) / SIDE - 4;
		element.style.cssText = `
			display: grid; gap: 4px; place-content: center;
			grid: repeat(${SIDE}, ${size}px) / repeat(${SIDE}, ${size}px)`;
		element.replaceChildren(
			...squares.map((item) => {
				const square = document.createElement('button');
				square.ariaLabel = item.name;
				square.style.background = item.color;
				square.style.opacity = item.isOn ? 1 : 0.25;
				square.onclick = () => pick(item);
				square.onmousemove = (event) => tip(event, item);
				square.onmouseleave = (event) => tip(event, null);
				return square;
			})
		);
	}
});
