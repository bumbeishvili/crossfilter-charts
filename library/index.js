/**
 * crossfilter-charts: charts that filter each other, for up to millions of rows.
 *
 *   const board = await crossfilterCharts('#app', {
 *     data: 'sales.csv',
 *     charts: [{ type: 'donut', field: 'region' }, { type: 'histogram', field: 'price' }, { type: 'table' }]
 *   });
 */
import { Board } from './board/board.js';

/** Makes a board of linked charts in an element. A wrong config throws an error that says how to put it right. */
export const crossfilterCharts = (container, config) => new Board(container, config).start();
export default crossfilterCharts;

/** Your own chart types, and links to charts of other libraries. */
export { addChartType, linkTo } from './custom.js';
export { Chart } from './charts/chart.js';
export { RangeChart } from './charts/range-chart.js';
/** The shapes of the countries, and where a country is by its name or code: for maps of your own. */
export { allCountries, placeOf } from './geo/places.js';

export { checkConfig } from './check.js';
export { loadStore } from './data/load.js';
export { packStore } from './data/pack.js';
export { Store } from './data/store.js';
export { THEMES, applyTheme, themeOf } from './themes.js';
export { CHART_TYPES } from './types.js';
export { ICONS } from './icons.js';

export { Area, Lines, Stream } from './charts/area.js';
export { Bars } from './charts/bars.js';
export { Box } from './charts/box.js';
export { Donut } from './charts/donut.js';
export { Figure } from './charts/number.js';
export { Heatmap } from './charts/heatmap.js';
export { Histogram } from './charts/histogram.js';
export { Mosaic } from './charts/mosaic.js';
export { Pack } from './charts/pack.js';
export { Radial } from './charts/radial.js';
export { Ridgeline } from './charts/ridgeline.js';
export { Sankey } from './charts/sankey.js';
export { Scatter } from './charts/scatter.js';
export { Sunburst } from './charts/sunburst.js';
export { Table } from './board/table.js';
export { Treemap } from './charts/treemap.js';
export { WorldMap } from './charts/map.js';
