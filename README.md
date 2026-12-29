# crossfilter-charts

A JavaScript library for dashboards where every chart filters the others. You list the charts in one config object. When someone clicks or drags on a chart, all the others update.

- [Demo](https://crossfilter-charts.infoicy.com) with every chart type and 1,282,505 products, also on [GitHub Pages](https://bumbeishvili.github.io/crossfilter-charts/)
- [Docs](https://crossfilter-charts.infoicy.com/docs)
- [llms.txt](https://crossfilter-charts.infoicy.com/llms.txt), the same docs for AI tools, and a skill in `skills/crossfilter-charts/`

```js
import { crossfilterCharts } from 'crossfilter-charts';

crossfilterCharts('#app', {
	data: 'orders.csv',
	charts: [
		{ type: 'donut', field: 'region' },
		{ type: 'histogram', field: 'price' },
		{ type: 'table' }
	]
});
```

## Features

- 25 chart types: number, donut, parliament, bars, stacked columns, histogram, area, stream, lines, ridgeline, box plot, heatmap, calendar, radial, treemap, sunburst, bubbles, network, world map, dot map, flow, mosaic, scatter, parallel coordinates and table.
- A page only downloads the chart types it shows.
- Custom charts with `addChartType`. The demo has five: a waffle, a globe, a chord diagram, a Voronoi treemap and a Chart.js radar.
- `board.link` connects a chart that already exists elsewhere on the page.
- Field types are detected from the data: number, date, category, list and text. You can also define trees.
- Five themes, which you can customize with an object.
- Changes are animated, except for people who prefer reduced motion.
- Config errors say what is wrong and suggest the closest valid name.

## Performance

I measured how long one step takes when you drag a range, on a board with seven charts, in headless Chromium on an M1 Pro (28 December 2026, median of 20 steps). A step only counts the rows that it adds or removes, so a filter that changes most of the rows takes longer.

| Rows      | Counting | Counting and drawing |
| --------- | -------- | -------------------- |
| 1,000,000 | 15 ms    | 21 ms                |
| 2,000,000 | 32 ms    | 37 ms                |

The code for a page with one chart type is 48 to 60 KB (gzip), 75 KB with the world map and 83 KB with the dot map. All chart types together are 151 KB. `npm run size` lists them, and a test fails if one grows past its limit.

A CSV file with a million rows (48 MB) took 2.9 seconds to load and draw from a local server.

`library/data/store.js` explains how the counting works. The tests in `test/store.test.js` compare its results with [Crossfilter](https://github.com/crossfilter/crossfilter) and with a simple row-by-row count.

## Development

```bash
npm install
npm run dev      # http://localhost:3002
npm test
npm run docs     # run this after changing a chart type, a setting, a theme or the guide
npm run size     # lists how much code each chart type downloads
npm run build    # builds static/crossfilter-charts.js and the site
```

`npm test` fails if the generated docs are out of date.

| Path               | Contents                                                                                                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `library/`         | The library. It depends on D3, d3-sankey and lucide.                                                                                                                                                  |
| `library/types.js` | The list of chart types, and how to add one. Each chart file describes its own fields and settings.                                                                                                   |
| `src/`             | The website, built with SvelteKit. `src/lib/gallery.js` lists the charts on the front page, and `src/lib/own/` contains the custom chart examples.                                                    |
| `docs/`            | The source of the docs: `guide.md`, and `texts.js` with a text for every chart type and setting. `scripts/make-docs.js` fills in the tables.                                                          |
| `scripts/`         | `make-docs.js` generates the docs, the JSON schema and the TypeScript types, `pack-foods.js` and `pack-earthquakes.js` prepare the demo data, `make-world.js` the map, and `make-icons.js` the icons. |

## Design decisions

- The library has its own counting engine. With a million rows and six charts, it took 20 ms where Crossfilter took 55 ms with typed arrays and 163 ms with its standard reduce functions.
- The front page shows each chart type once, and all charts use the same dataset. Only the dot map has its own, earthquakes, because the foods have no coordinates.
- The board's color field uses the full palette. Other ordered fields use shades of the accent color, because reusing the palette would suggest a link that is not there.
- A pair of values inside one list, such as milk and gluten, filters for rows with both. A list of picked values matches rows with any of them.
- The demo data leaves out products without a Nutri-Score, and values that can't be right, such as 2,000 g of sugar per 100 g.

## License

The food data comes from [Open Food Facts](https://openfoodfacts.org) and is available under the Open Database License. The earthquakes come from the [U.S. Geological Survey](https://earthquake.usgs.gov/fdsnws/event/1/) and are in the public domain. See `static/data/LICENSE.md`. The library itself has no license yet.
