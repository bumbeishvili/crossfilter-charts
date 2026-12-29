# crossfilter-charts

A JavaScript library for dashboards where every chart filters the others. You list the charts in one config object. When someone clicks or drags on a chart, all the others update.

<a href="https://crossfilter-charts.infoicy.com">
<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/overview-still.webp" />
	<img src="docs/previews/overview.webp" alt="A board of 1,282,505 foods with an area chart, a donut, a treemap and a world map. A drag across the dates and clicks on a country, a kind of food and a slice each filter all four charts." width="100%" />
</picture>
</a>

- [Demo](https://crossfilter-charts.infoicy.com) with every chart type and 1,282,505 products, also on [GitHub Pages](https://bumbeishvili.github.io/crossfilter-charts/)
- [Docs](https://crossfilter-charts.infoicy.com/docs)
- [llms.txt](https://crossfilter-charts.infoicy.com/llms.txt), the same docs as one text file for AI tools

```sh
npm install github:bumbeishvili/crossfilter-charts
```

The npm package named `crossfilter-charts` is a different, older project.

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

## When to use it

Use it when one page shows several charts of the same rows, and a click or a drag on one chart should filter the others. It replaces a combination of dc.js and Crossfilter, and it needs no server. [The docs](https://crossfilter-charts.infoicy.com/docs#when-to-use-it) also list the cases where another tool is the better choice.

## Charts

Each recording shows a board with two to four linked charts. A click or a drag on one of them filters the others. [The docs](https://crossfilter-charts.infoicy.com/docs) list the fields and settings of every type.

### Dates

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/dates-still.webp" />
	<img src="docs/previews/dates.webp" alt="A button turns on the log scale of an area chart, and dragging across it selects dates. The calendar and the hours of the day follow, and then an hour and a month are clicked." width="100%" />
</picture>

- **Area**: Totals over time or across a number range, stacked by color. Drag to select a range, then drag the selection to move it.
- **Calendar**: One square for each day, so that unusual days and weekly patterns stand out. Click a day, a month or a year.
- **Radial**: Values that repeat in a cycle, such as hours, weekdays or months. Click one or more segments.

### Shares and totals

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/shares-still.webp" />
	<img src="docs/previews/shares.webp" alt="Clicks on a donut, stacked columns, a parliament chart and the colors of a number. The median in the number chart changes with each click." width="100%" />
</picture>

- **Donut**: How a category splits into parts, with the largest or selected share in the middle. Click one or more slices.
- **Number**: A count, sum, average, median, minimum or maximum of the rows that are left. Click a color in its bar.
- **Parliament**: Shares as seats in a half circle, the way election results are often shown. Click a group of seats.
- **Stacked columns**: The values of a category or list side by side, stacked by color. Click one or more columns.

### Distributions

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/numbers-still.webp" />
	<img src="docs/previews/numbers.webp" alt="A range of sugar is selected in a histogram, then an area in a scatter plot, a ridge and a row of a box plot." width="100%" />
</picture>

- **Histogram**: The distribution of a number. Drag to select a range, or click a single bar.
- **Scatter**: Two numbers against each other, with one dot per row. Drag to select an area.
- **Ridgeline**: The distribution of a number in each category. Drag to select a range, or click a name.
- **Box plot**: The median and range of a number in each category. Drag to select a range, or click a name.

### Hierarchies

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/hierarchies-still.webp" />
	<img src="docs/previews/hierarchies.webp" alt="Clicks on a bubble, a group in a treemap and a segment of a sunburst." width="100%" />
</picture>

- **Treemap**: A hierarchy with many values, up to three levels at a time. Click a box, or the title of a group.
- **Sunburst**: The shares of a hierarchy as rings, with the main groups on the inside. Click a segment at any level.
- **Bubbles**: The most common values of a category or list. Click one or more bubbles.

### Countries and rankings

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/map-still.webp" />
	<img src="docs/previews/map.webp" alt="A click on a country shows its brands. A search finds a brand, and a click on it shows its countries." width="100%" />
</picture>

- **World map**: The rows of each country as a bubble. Click one or more countries, and zoom with the buttons or two fingers.
- **Bars**: A ranking of the values of a category or list. Search in thousands of values, and click one or more of them.

### Places

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/earthquakes-still.webp" />
	<img src="docs/previews/earthquakes.webp" alt="A region is selected on a map of earthquakes, and then a range of depth and a range of magnitude in parallel coordinates." width="100%" />
</picture>

- **Dot map**: One dot per row on a map. Drag to select a region, and zoom in to see more of the rows.
- **Parallel coordinates**: One line per row, which crosses an axis for each field. Drag along one or more axes to select ranges.

### Combinations

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/relations-still.webp" />
	<img src="docs/previews/relations.webp" alt="Clicks on a band between a kind of food and a grade, a label in a network and a tile of a mosaic, and a drag across a heatmap." width="100%" />
</picture>

- **Flow**: How two categories relate, with bands between their values. Click a band to select both of its ends.
- **Network**: Which values of a list appear together. Click a circle, or a line to select both of its values.
- **Mosaic**: Shares across groups of different sizes. Click a tile to select both of its values.
- **Heatmap**: Which combinations of two fields are most common. Click a cell, or drag across several.

### Trends and rows

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/details-still.webp" />
	<img src="docs/previews/details.webp" alt="Ranges are selected in a stream and a line chart. The table lists the foods that are left, and is then sorted and filtered." width="100%" />
</picture>

- **Stream**: How the mix of a category changes over time or across a number range. Drag to select a range.
- **Lines**: One line for each value of a category. Drag to select a range.
- **Table**: The rows that are left. Click a heading to sort, click a value to filter by it, and save the rows as CSV.

### Your own charts

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/custom-still.webp" />
	<img src="docs/previews/custom.webp" alt="Clicks on a cell of a Voronoi treemap, a country on a globe, an allergen in a chord diagram and a point of a radar chart." width="100%" />
</picture>

`addChartType` adds a chart type that filters like the others, drawn with D3 or any other library. The demo includes the code of these four: a chord diagram, a Voronoi treemap, a globe, and a radar made with Chart.js.

## Use it with an AI tool

Paste this into your request:

```
Build it with crossfilter-charts. Read https://crossfilter-charts.infoicy.com/llms.txt first.
```

To make it available in every session of a project, install the skill:

```sh
npx skills add bumbeishvili/crossfilter-charts --skill crossfilter-charts
```

If you work on the library itself, read `AGENTS.md` and [Development](#development).

## Features

- 25 chart types: number, donut, parliament, bars, stacked columns, histogram, area, stream, lines, ridgeline, box plot, heatmap, calendar, radial, treemap, sunburst, bubbles, network, world map, dot map, flow, mosaic, scatter, parallel coordinates and table.
- A page only downloads the chart types it shows.
- Custom charts with `addChartType`. The demo has five: a waffle, a globe, a chord diagram, a Voronoi treemap and a Chart.js radar.
- `board.link` connects a chart that already exists elsewhere on the page.
- Field types are detected from the data: number, date, category, list and text. You can also define trees, and calculate fields with a function: `revenue: { from: (row) => row.price * row.quantity }`.
- Five themes, which you can customize with an object. The default is light.
- Changes are animated, except for people who prefer reduced motion.
- Config errors say what is wrong and suggest the closest valid name.

## Performance

I measured how long one step takes when you drag a range, on a board with seven charts, in headless Chromium on an M1 Pro (28 December 2026, median of 20 steps). A step only counts the rows that it adds or removes, so a filter that changes most of the rows takes longer.

| Rows      | Counting | Counting and drawing |
| --------- | -------- | -------------------- |
| 1,000,000 | 15 ms    | 21 ms                |
| 2,000,000 | 32 ms    | 37 ms                |

The code for a page with one chart type is 49 to 60 KB (gzip), 76 KB with the world map and 83 KB with the dot map. All chart types together are 152 KB. `npm run size` lists them, and a test fails if one grows past its limit.

A CSV file with a million rows (48 MB) took 2.9 seconds to load and draw from a local server.

`library/data/store.js` explains how the counting works. The tests in `test/store.test.js` compare its results with [Crossfilter](https://github.com/crossfilter/crossfilter) and with a simple row-by-row count.

## Development

```bash
npm install
npm run dev      # http://localhost:3002
npm test
npm run docs     # run this after changing a chart type, a setting, a theme or the guide
npm run size     # lists how much code each chart type downloads
npm run build:site  # builds static/crossfilter-charts.js and the site
```

`npm test` fails if the generated docs are out of date.

`node scripts/previews/record.js` records the animated previews of this README. It needs [Playwright](https://playwright.dev), which is not a dependency of this project, and [img2webp](https://developers.google.com/speed/webp/docs/img2webp). `scripts/previews/scenes.js` lists the charts and steps of each one.

Don't add a script named `build`, `prepare` or `install`. npm would then install all development packages, about 390 MB, in every project that installs the library from GitHub.

| Path               | Contents                                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `library/`         | The library. It depends on D3, d3-sankey and lucide.                                                                                                                                                                                                                     |
| `library/types.js` | The list of chart types, and how to add one. Each chart file describes its own fields and settings.                                                                                                                                                                      |
| `src/`             | The website, built with SvelteKit. `src/lib/gallery.js` lists the charts on the front page, and `src/lib/own/` contains the custom chart examples.                                                                                                                       |
| `docs/`            | The source of the docs: `guide.md`, and `texts.js` with a text for every chart type and setting. `scripts/make-docs.js` fills in the tables. `previews/` has the recordings of this README.                                                                              |
| `scripts/`         | `make-docs.js` generates the docs, the JSON schema and the TypeScript types, `pack-foods.js` and `pack-earthquakes.js` prepare the demo data, `pack-sample.js` the 20,002 foods that the front page shows first, `make-world.js` the map, and `make-icons.js` the icons. |

## Design decisions

- The library has its own counting engine. With a million rows and six charts, it took 20 ms where Crossfilter took 55 ms with typed arrays and 163 ms with its standard reduce functions.
- The front page shows each chart type once, and all charts use the same dataset. Only the dot map has its own, earthquakes, because the foods have no coordinates.
- The board's color field uses the full palette. Other ordered fields use shades of the accent color, because reusing the palette would suggest a link that is not there.
- A pair of values inside one list, such as milk and gluten, filters for rows with both. A list of picked values matches rows with any of them.
- The demo data leaves out products without a Nutri-Score, and values that can't be right, such as 2,000 g of sugar per 100 g.

## License

The library has an [MIT license](LICENSE). It is free to use, also in commercial projects.

The demo data has its own licenses. The food data comes from [Open Food Facts](https://openfoodfacts.org) and is available under the Open Database License. The earthquakes come from the [U.S. Geological Survey](https://earthquake.usgs.gov/fdsnws/event/1/) and are in the public domain. See `static/data/LICENSE.md`.
