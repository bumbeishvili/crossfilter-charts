import { countryNameOf } from '../geo/names.js';

const FEW = 8;
const MOST_CHARTS = 9;
const TABLE_COLUMNS = 8;

const isPlace = ({ names, size }) =>
	size > 3 && names.slice(0, 20).filter(countryNameOf).length > Math.min(20, size) * 0.6;

function chartFor(field) {
	const { name, type, size } = field;
	if (type === 'date') return { type: 'area', field: name };
	if (type === 'number') return { type: 'histogram', field: name };
	if (type === 'tree') return { type: 'treemap', field: name };
	if (type === 'text' || size < 2) return null;
	if (isPlace(field)) return { type: 'map', field: name };
	if (type === 'category' && size <= FEW) return { type: 'donut', field: name };
	return { type: 'bars', field: name };
}

/** One chart for each field that a chart can show, and a table. */
function chooseCharts(store) {
	const fields = [...store.fields.values()];
	const charts = fields.map(chartFor).filter(Boolean).slice(0, MOST_CHARTS);
	const inOrder = ['area', 'donut', 'map', 'treemap', 'histogram', 'bars'].flatMap((type) =>
		charts.filter((chart) => chart.type === type)
	);
	return [
		...inOrder,
		{ type: 'table', columns: fields.slice(0, TABLE_COLUMNS).map(({ name }) => name) }
	];
}

/** The first category with few values. */
const chooseColor = (store) =>
	[...store.fields.values()].find(({ type, size }) => type === 'category' && size > 1 && size <= 6)
		?.name ?? null;

/** Chooses the charts for a config that has none, and the color field unless the config sets it. */
export const choose = ({ color }, store) => ({
	charts: chooseCharts(store),
	color: color === undefined ? chooseColor(store) : color
});
