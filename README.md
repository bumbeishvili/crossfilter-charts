# crossfilter-charts

A JavaScript library for dashboards. When someone clicks or drags on one chart, all the others show the rows that match.

<a href="https://crossfilter-charts.infoicy.com">
<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/overview-still.webp" />
	<img src="docs/previews/overview.webp" alt="Four linked charts of 1,282,505 foods: an area chart, a donut, a treemap and a world map. Each drag or click on one chart changes the other three." width="100%" />
</picture>
</a>

- [Demo](https://crossfilter-charts.infoicy.com): every chart type, with data about 1,282,505 foods. [GitHub Pages](https://bumbeishvili.github.io/crossfilter-charts/) has a copy.
- [Docs](https://crossfilter-charts.infoicy.com/docs): all settings, with examples.
- [llms.txt](https://crossfilter-charts.infoicy.com/llms.txt): the docs as one text file for AI tools.

## Start

```sh
npm install github:bumbeishvili/crossfilter-charts
```

Install it from GitHub, as above. The npm package with the same name is a different, older project.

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

The library loads the file and detects numbers, dates and categories. Then it draws the charts. It runs in the browser and needs no framework and no CSS file. The docs also show [a page without a build tool](https://crossfilter-charts.infoicy.com/docs#quick-start).

The charts work with a mouse, a finger and a keyboard. There are five themes, and you can change their colors and fonts. If the config has a mistake, the page shows an error that suggests a fix.

## When to use it

Use it when one page shows several charts of the same rows. The browser has to load all the rows. I tested it with up to two million.

Choose another tool for a single chart or for live data. The rows are in the browser, so don't use it for data that readers must not see. The docs [name a tool for each case](https://crossfilter-charts.infoicy.com/docs#when-to-use-it).

## Charts

The library has 25 chart types. In each recording, a click or a drag on one chart filters the others.

### Dates

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/dates-still.webp" />
	<img src="docs/previews/dates.webp" alt="A button turns on the log scale of an area chart. A drag across the chart selects dates, and the calendar and the hours of the day change. Then an hour and a month are clicked." width="100%" />
</picture>

- **Area** shows how totals change over time. Drag to select dates, and drag the selection to move it.
- **Calendar** shows a square for each day. Click a day, a month or a year.
- **Radial** shows values that repeat, such as hours or months. Click one or more segments.

### Shares and totals

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/shares-still.webp" />
	<img src="docs/previews/shares.webp" alt="Clicks on a donut, a column, a group of seats and a color below a number. The number is a median, and it changes with each click." width="100%" />
</picture>

- **Donut** shows how a category splits into parts. Click one or more slices.
- **Number** shows a count, a sum, an average, a median, a minimum or a maximum. Click a color in its bar.
- **Parliament** shows shares as seats in a half circle, like an election result. Click a group of seats.
- **Stacked columns** compare the values of a category, split by color. Click one or more columns.

### Distributions

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/numbers-still.webp" />
	<img src="docs/previews/numbers.webp" alt="A drag across a histogram selects a range of sugar. A drag across a scatter plot selects an area. Then a ridge and a row of a box plot are clicked." width="100%" />
</picture>

- **Histogram** shows how many rows have each value of a number. Drag to select a range, or click a bar.
- **Scatter** compares two numbers, with a dot for each row. Drag to select an area.
- **Ridgeline** shows the distribution of a number in each category. Drag to select a range, or click a name.
- **Box plot** shows the median and the range of a number in each category. Drag to select a range, or click a name.

### Hierarchies

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/hierarchies-still.webp" />
	<img src="docs/previews/hierarchies.webp" alt="Clicks on a bubble, a group in a treemap and a segment of a sunburst." width="100%" />
</picture>

- **Treemap** shows a hierarchy as boxes inside boxes. Click a box, or the title of a group.
- **Sunburst** shows a hierarchy as rings, with the main groups on the inside. Click a segment in any ring.
- **Bubbles** show the most common values of a category or a list. Click one or more bubbles.

### Countries and rankings

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/map-still.webp" />
	<img src="docs/previews/map.webp" alt="A click on a country shows its brands. A search finds a brand, and a click on the brand shows its countries." width="100%" />
</picture>

- **World map** shows a bubble for each country. Click one or more countries. Zoom with the buttons or with two fingers.
- **Bars** rank the values of a category or a list. Search for a value, and click one or more of them.

### Places

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/earthquakes-still.webp" />
	<img src="docs/previews/earthquakes.webp" alt="A drag across a map of earthquakes selects a region. Then a range of depth and a range of magnitude are selected in parallel coordinates." width="100%" />
</picture>

- **Dot map** shows a dot for each row. Drag to select a region. Zoom in to see more of the rows.
- **Parallel coordinates** compare several numbers, with a line for each row. Drag along an axis to select a range.

### Combinations

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/relations-still.webp" />
	<img src="docs/previews/relations.webp" alt="Clicks on a band between a kind of food and a grade, on a label in a network and on a tile of a mosaic. Then a drag across a heatmap." width="100%" />
</picture>

- **Flow** shows how many rows two categories share. Click a band to select the values at both ends.
- **Network** shows which values of a list appear together. Click a circle, or click a line to select both of its values.
- **Mosaic** compares shares in groups of different sizes. Click a tile to select both of its values.
- **Heatmap** shows which combinations of two fields are common. Click a cell, or drag across several.

### Trends and rows

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/details-still.webp" />
	<img src="docs/previews/details.webp" alt="Drags across a stream and a line chart select ranges. The table lists the foods that are left. Then it is sorted and filtered." width="100%" />
</picture>

- **Stream** shows how the mix of a category changes over time or along a number. Drag to select a range.
- **Lines** show a line for each value of a category. Drag to select a range.
- **Table** lists the rows that are left. Click a heading to sort, or a value to filter. A button saves the rows as CSV.

### Your own charts

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/custom-still.webp" />
	<img src="docs/previews/custom.webp" alt="Clicks on a cell of a Voronoi treemap, a country on a globe, an allergen in a chord diagram and a point of a radar chart." width="100%" />
</picture>

With `addChartType`, you can draw a chart yourself, with D3 or another library. The library counts and filters the rows for it. The demo has five examples with their code. `board.link` connects a chart that is already on your page.

## Use it with an AI tool

Paste this into your request:

```
Build it with crossfilter-charts. Read https://crossfilter-charts.infoicy.com/llms.txt first.
```

Or install the skill. Your AI tool then has the docs in every session of the project:

```sh
npx skills add bumbeishvili/crossfilter-charts --skill crossfilter-charts
```

## Speed and size

With a million rows and seven charts, each step of a drag takes 21 ms. With two million rows, it takes 37 ms. A filter that changes most of the rows takes longer. The numbers are the median of 20 steps. I measured them on 28 December 2026, on an M1 Pro in headless Chromium.

A CSV file with a million rows has 48 MB. It took 2.9 seconds to load and draw from a local server. [A packed file](https://crossfilter-charts.infoicy.com/docs#large-datasets) opens faster.

A page downloads only the chart types that it shows. Most chart types need 50 to 63 KB of compressed code. The world map needs 77 KB, and the dot map 85 KB. All types together are 157 KB.

## Development

```bash
npm install
npm run dev         # the site, on http://localhost:3002
npm test
npm run docs        # after a change to a chart type, a setting, a theme or a text in docs/
npm run size        # lists how much code each chart type needs
npm run build:site  # builds static/crossfilter-charts.js and the site
```

`npm test` fails if the generated docs are old, or if a chart type is larger than its limit.

Don't add a script named `build`, `prepare` or `install`. With one of them, every project that uses the library also gets its development packages. They have about 390 MB.

| Path               | Contents                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `library/`         | The library. It uses D3, d3-sankey and lucide.                                                                              |
| `library/types.js` | The list of chart types, and the steps to add one.                                                                          |
| `library/data/`    | Loading, counting and filtering. `store.js` explains how the counting works.                                                |
| `docs/`            | The text of the docs: `guide.md`, and `texts.js` for the chart types and settings. `previews/` has the recordings above.    |
| `scripts/`         | `make-docs.js` writes the docs, the JSON schema and the types. The other scripts make the demo data, the map and the icons. |
| `src/`             | The website, made with SvelteKit. `lib/gallery.js` lists its charts, and `lib/own/` has the custom charts.                  |
| `test/`            | The tests. They compare the counts with [Crossfilter](https://github.com/crossfilter/crossfilter) and with a simple loop.   |

`node scripts/previews/record.js` makes the recordings again. It needs [Playwright](https://playwright.dev) and [img2webp](https://developers.google.com/speed/webp/docs/img2webp), which `npm install` does not install.

### Decisions

- The library does its own counting, because Crossfilter was slower. With a million rows and six charts, one step took 20 ms here. Crossfilter took 55 ms with typed arrays, and 163 ms with its standard functions.
- The color field has several colors, such as green to red for grades. Other fields with an order get shades of one color. Otherwise the same color would mean two things on one page.
- In a chart of pairs, a click selects the rows with both values, such as milk and gluten. In a list of values, clicks select the rows with any of them.
- The demo shows each chart type once, with the same foods in every chart. The dot map shows earthquakes, because the foods have no coordinates.
- The demo leaves out foods without a Nutri-Score. It also leaves out impossible values, such as 2,000 g of sugar in 100 g.

## License

The library has an [MIT license](LICENSE). You can use it for free, also in commercial projects.

The demo data has other licenses. The foods come from [Open Food Facts](https://openfoodfacts.org), under the Open Database License. The earthquakes come from the [U.S. Geological Survey](https://earthquake.usgs.gov/fdsnws/event/1/) and are in the public domain. [`static/data/LICENSE.md`](static/data/LICENSE.md) has the details.
