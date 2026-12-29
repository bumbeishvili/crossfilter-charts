import { crossfilterCharts } from 'crossfilter-charts';
import { TYPES } from '../../docs/texts.js';
import { titleOf } from '../../library/data/fields.js';
import { SCENES } from './scenes.js';

/** Shows one scene: page.html?scene=dates. `record.js` moves the pointer and takes the pictures. */

const { steps, needs, ...config } = SCENES[new URLSearchParams(location.search).get('scene')];
await needs?.();

const [name, text] = document.querySelector('#caption').children;
const pointer = document.querySelector('#pointer');
const place = ({ clientX, clientY }) =>
	(pointer.style.transform = `translate(${clientX - 20}px,${clientY - 20}px)`);
const press = (isDown) => () => pointer.classList.toggle('is-down', isDown);
window.addEventListener('mousemove', place, true);
window.addEventListener('mousedown', press(true), true);
window.addEventListener('mouseup', press(false), true);

/** Writes the name of a chart type and what the pointer does there. */
window.say = (index) => {
	const { chart, say } = steps[index] ?? { say: 'Every chart filters the others' };
	name.textContent = chart ? (TYPES[chart]?.title ?? titleOf(chart)) : '';
	text.textContent = say;
};
window.say(null);

/** Takes back every filter, zoom and search. */
window.startOver = () => {
	window.say(null);
	window.board.clear();
	document.querySelectorAll('.zoom-all').forEach((button) => button.click());
	const search = document.querySelector('.cfc-search');
	if (!search?.value) return;
	search.value = '';
	search.dispatchEvent(new Event('input'));
};

window.board = await crossfilterCharts('#stage', config);
