import { addChartType } from 'crossfilter-charts';

const SIDE = 10; // squares per side

addChartType('waffle', {
	icon: 'grid',
	use: 'A 10 × 10 grid of HTML buttons, drawn without a chart library.',
	about: 'Each square is 1% of the {rows}. Click a square to filter by its value.',
	fields: { field: { accepts: ['category'] } },
	draw({ element, items, total, width, height, pick, tip, state, isMoving }) {
		// Reuse the same squares so that CSS can animate the color changes.
		state.squares ??= Array.from({ length: SIDE ** 2 }, () =>
			element.appendChild(document.createElement('button'))
		);
		const size = Math.min(width, height) / SIDE - 4;
		element.style.cssText = `
			display: grid; gap: 4px; place-content: center;
			grid: repeat(${SIDE}, ${size}px) / repeat(${SIDE}, ${size}px)`;
		const itemAt = (share) => items.find((item) => (share -= item.share) < 0) ?? items.at(-1);
		state.squares.forEach((square, i) => {
			const item = itemAt((i + 0.5) / SIDE ** 2);
			square.ariaLabel = item.name;
			square.disabled = !total;
			square.style.transition = isMoving ? `all 0.4s ${i * 2}ms` : 'none';
			square.style.background = item.color;
			square.style.opacity = !total ? 0 : item.isOn ? 1 : 0.25;
			square.onclick = () => pick(item);
			square.onmousemove = (event) => tip(event, item);
			square.onmouseleave = (event) => tip(event, null);
		});
	}
});
