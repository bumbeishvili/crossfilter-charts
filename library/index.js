/**
 * crossfilter-charts: charts that filter each other, for datasets with up to millions of rows.
 *
 *   const board = await crossfilterCharts('#app', {
 *     data: 'sales.csv',
 *     charts: [{ type: 'donut', field: 'region' }, { type: 'histogram', field: 'price' }, { type: 'table' }]
 *   });
 *
 * A page downloads the code that its config uses. Each chart type has a separate file. Dates, CSV files, packed
 * files, icons and custom charts have one too. `crossfilter-charts/charts` has the classes of all charts, and
 * `crossfilter-charts/map` has the country shapes.
 */
import { Board } from './board/board.js';

/** Creates a board of linked charts in an element. An invalid config throws an error that says how to fix it. */
export const crossfilterCharts = (container, config) => new Board(container, config).start();
export default crossfilterCharts;

/** Custom chart types, and connections to charts from other libraries. */
export { addChartType, linkTo } from './custom.js';
export { Chart } from './charts/chart.js';

export { checkConfig } from './check.js';
export { loadStore } from './data/load.js';
export { Store } from './data/store.js';
export { THEMES, applyTheme, themeOf } from './themes.js';

/** Packs a store into small files that open quickly. */
export const packStore = async (store, options) =>
	(await import('./data/pack.js')).packStore(store, options);
