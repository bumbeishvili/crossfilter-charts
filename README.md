# crossfilter-charts

Charts that filter each other, for up to millions of rows, from one plain config. A press or a drag on one chart filters all the others.

- Live: https://crossfilter-charts.infoicy.com (every chart type once, on 854,837 foods)
- Docs: https://crossfilter-charts.infoicy.com/docs
- For AI tools: https://crossfilter-charts.infoicy.com/llms.txt, or the skill in `skills/crossfilter-charts/`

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

## What is in it

- 19 chart types: number, donut, bars, histogram, area, stream, lines, ridgeline, box plot, heatmap, radial, treemap, sunburst, bubbles, world map, flow, mosaic, scatter and table.
- A filter moves the marks to their new places, new ones fade in and old ones fade out. Visitors who asked for no motion see the end at once.
- The world map zooms with its buttons, a pinch, a double click, or Ctrl or ⌘ and the wheel.
- Six types of fields: number, date, category, list, text and tree. They are worked out from the data.
- Five themes, and any look of your own from a plain object.
- Your own chart types with `addChartType`, drawn by hand or by another library. The front page has three: a waffle, a globe and a radar. Charts elsewhere on the page join with `board.link`. `board.filterRows` filters by any test.
- Mistakes in a config are named, with what was probably meant.

## Speed

Measured on 28 December 2026 in headless Chromium on an M1 Pro, with an automatic board of seven charts. The time is for counting again after a filter moved, median of 20:

| Rows      | Counting | With drawing |
| --------- | -------- | ------------ |
| 1,000,000 | 15 ms    | 21 ms        |
| 2,000,000 | 32 ms    | 37 ms        |

A CSV of a million rows (48 MB) was on the page 2.9 s after the start, read from the same computer. `library/data/store.js` explains how it counts. `test/store.test.js` compares the counts with [Crossfilter](https://github.com/crossfilter/crossfilter) and with slow counting.

## Folders

| Folder             | What it holds                                                                                                                                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `library/`         | The library. It needs D3, d3-sankey, topojson-client and lucide, and no framework.                                                              |
| `library/types.js` | The list of chart types. The checks, the docs, the schema and the types are made from it, so a new type needs one entry there.                  |
| `src/`             | The site, in SvelteKit. `src/lib/gallery.js` says what the front page shows, `src/lib/own/` holds the three charts that are not in the library. |
| `docs/guide.md`    | The guide, with gaps that `scripts/make-docs.js` fills.                                                                                         |
| `scripts/`         | `make-docs.js`; `pack-foods.js`, which made the demo data; `make-world.js`, which made the map.                                                 |

## Work on it

```bash
npm install
npm run dev      # http://localhost:3002
npm test
npm run docs     # after a change in the lists of charts, settings or themes, or in the guide
npm run build    # makes static/crossfilter-charts.js, then the site
```

`npm test` fails when the docs are older than the lists they come from.

## Decisions

- Its own counting engine instead of the Crossfilter library: with a million rows and six charts it needed 20 ms where Crossfilter needed 55 ms with typed arrays, and 163 ms with its usual reduce functions.
- The front page shows each chart type once, all on one set of data. The docs have no charts.
- The board's colour field has the strong colours. Other fields with an order get shades of the accent colour, so that one colour never means two things.
- The demo leaves out foods without a Nutri-Score, and values that cannot be true.

## Licences

The demo data is from [Open Food Facts](https://openfoodfacts.org), under the Open Database License: see `static/data/LICENSE.md`. The library has no licence yet.
