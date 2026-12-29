import { addChartType } from 'crossfilter-charts';

const SIDE = 10; // squares per side
const LETTER = 8; // pixels, the usual width of a letter

addChartType('waffle', {
	icon: 'grid',
	about: 'Each square is 1% of the {rows}. Click a square to filter by its value.',
	fields: { field: { accepts: ['category'] } },
	draw({ element, items, total, width, height, pick, tip, state, isMoving }) {
		// Use the same squares again, so that CSS can animate the change of color.
		state.squares ??= Array.from({ length: SIDE ** 2 }, () =>
			element.appendChild(document.createElement('button'))
		);
		const longest = Math.max(...items.map(({ name }) => name.length)) * LETTER;
		const size = Math.min(width - longest, height) / SIDE - 4;
		element.style.cssText = `
			display: grid; gap: 4px; place-content: center; align-items: center;
			grid: repeat(${SIDE}, ${size}px) / repeat(${SIDE}, ${size}px) auto`;
		const itemAt = (share) => items.find((item) => (share -= item.share) < 0) ?? items.at(-1);
		state.squares.forEach((square, i) => {
			const item = itemAt((i + 0.5) / SIDE ** 2);
			square.ariaLabel = item.name;
			square.disabled = !total;
			square.style.height = '100%';
			square.style.transition = isMoving ? `all 0.4s ${i * 2}ms` : 'none';
			square.style.background = item.color;
			square.style.opacity = !total ? 0 : item.isOn ? 1 : 0.25;
			square.onclick = () => pick(item);
			square.onmousemove = (event) => tip(event, item);
			square.onmouseleave = (event) => tip(event, null);
		});

		// Each name is to the right of the squares, in the row with the middle of its value.
		state.names ??= state.squares
			.slice(0, SIDE)
			.map(() => element.appendChild(document.createElement('span')));
		const middles = items.map(({ share }, i) => {
			const before = items.slice(0, i).reduce((sum, item) => sum + item.share, 0);
			return Math.floor((before + share / 2) * SIDE);
		});
		state.names.forEach((label, row) => {
			const item = items.find(({ share }, i) => share && middles[i] === row);
			label.textContent = item?.name ?? '';
			label.style.cssText = `grid-area: ${row + 1} / ${SIDE + 1}; padding-left: 4px; font-size: 13px`;
		});
	}
});
