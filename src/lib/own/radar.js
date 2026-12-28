import { Chart, registerables } from 'chart.js';
import { addChartType } from 'crossfilter-charts';

Chart.register(...registerables);

addChartType('radar', {
	icon: 'sparkles',
	use: 'A Chart.js radar chart, connected to the same filters.',
	about: 'Points further from the center have more {rows}. Click a point to filter by it.',
	fields: { field: { accepts: ['ordered'] } },
	draw({ element, items, pick, theme, state, isMoving }) {
		if (!state.chart) {
			const canvas = element.appendChild(document.createElement('canvas'));
			state.chart = new Chart(canvas, {
				type: 'radar',
				data: { datasets: [{ fill: true, borderWidth: 2, hitRadius: 24 }] },
				options: {
					maintainAspectRatio: false,
					plugins: { legend: { display: false } },
					onClick: (event, [point]) => point && state.pick(point.index)
				}
			});
		}
		const { data, options } = state.chart;
		state.pick = (index) => pick(items[index]);
		data.labels = items.map(({ name }) => name);
		Object.assign(data.datasets[0], {
			data: items.map(({ value }) => value),
			borderColor: theme.accent,
			backgroundColor: `${theme.accent}33`,
			pointRadius: items.map(({ isOn }) => (isOn ? 5 : 2)),
			pointBackgroundColor: theme.accent
		});
		options.scales = {
			r: {
				min: 0,
				ticks: { display: false },
				grid: { color: theme.line },
				angleLines: { color: theme.line },
				pointLabels: { color: theme.ink, font: { family: theme.font, size: 12 } }
			}
		};
		state.chart.update(isMoving ? undefined : 'none');
	},
	destroy: ({ state }) => state.chart?.destroy()
});
