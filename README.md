# crossfilter-charts

A JavaScript library with 25 chart types that filter each other. Drag across a few months in one chart, and the others show those months.

<a href="https://crossfilter-charts.infoicy.com">
<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/overview-still.webp" />
	<img src="docs/previews/overview.webp" alt="Four linked charts of 1,282,505 foods: an area chart, a donut, a treemap and a world map. Each drag or click on one chart changes the other three." width="100%" />
</picture>
</a>

[Demo](https://crossfilter-charts.infoicy.com) · [Docs](https://crossfilter-charts.infoicy.com/docs)

## Install

```sh
npm install github:bumbeishvili/crossfilter-charts
```

The package named `crossfilter-charts` on npm is a different project.

```js
import { crossfilterCharts } from 'crossfilter-charts';

crossfilterCharts('#app', {
	data: 'orders.csv',
	charts: [
		{ type: 'area', field: 'date' },
		{ type: 'map', field: 'country' },
		{ type: 'bars', field: 'product' },
		{ type: 'table' }
	]
});
```

If you leave out `charts`, the library picks some that fit your data.

## Charts

### Area, calendar, radial

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/dates-still.webp" />
	<img src="docs/previews/dates.webp" alt="A button turns on the log scale of an area chart. A drag across the chart selects dates, and the calendar and the hours of the day change. Then an hour and a month are clicked." width="100%" />
</picture>

### Donut, number, parliament, stacked columns

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/shares-still.webp" />
	<img src="docs/previews/shares.webp" alt="Clicks on a donut, a column, a group of seats and a color below a number. The number is a median, and it changes with each click." width="100%" />
</picture>

### Histogram, scatter, ridgeline, box plot

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/numbers-still.webp" />
	<img src="docs/previews/numbers.webp" alt="A drag across a histogram selects a range of sugar. A drag across a scatter plot selects an area. Then a ridge and a row of a box plot are clicked." width="100%" />
</picture>

### Treemap, sunburst, bubbles

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/hierarchies-still.webp" />
	<img src="docs/previews/hierarchies.webp" alt="Clicks on a bubble, a group in a treemap and a segment of a sunburst." width="100%" />
</picture>

### World map, bars

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/map-still.webp" />
	<img src="docs/previews/map.webp" alt="A click on a country shows its brands. A search finds a brand, and a click on the brand shows its countries." width="100%" />
</picture>

### Dot map, parallel coordinates

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/earthquakes-still.webp" />
	<img src="docs/previews/earthquakes.webp" alt="A drag across a map of earthquakes selects a region. Then a range of depth and a range of magnitude are selected in parallel coordinates." width="100%" />
</picture>

### Flow, network, mosaic, heatmap

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/relations-still.webp" />
	<img src="docs/previews/relations.webp" alt="Clicks on a band between a kind of food and a grade, on a label in a network and on a tile of a mosaic. Then a drag across a heatmap." width="100%" />
</picture>

### Stream, lines, table

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/details-still.webp" />
	<img src="docs/previews/details.webp" alt="Drags across a stream and a line chart select ranges. The table lists the foods that are left. Then it is sorted and filtered." width="100%" />
</picture>

### Your own

<picture>
	<source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/custom-still.webp" />
	<img src="docs/previews/custom.webp" alt="Clicks on a cell of a Voronoi treemap, a country on a globe, an allergen in a chord diagram and a point of a radar chart." width="100%" />
</picture>

You can add a chart made with D3, Chart.js or plain HTML. The [demo](https://crossfilter-charts.infoicy.com/#own) has the code of these four.

## Speed

The demo filters 1,282,505 foods in the browser, without a server. With a million rows and seven charts, a step of a drag took 21 ms (M1 Pro).

The browser has to load all rows, and you can't add rows later. For live data, use another library.

## AI tools

Add this to your prompt:

```
Build it with crossfilter-charts. Read https://crossfilter-charts.infoicy.com/llms.txt first.
```

To install the docs as a skill, run `npx skills add bumbeishvili/crossfilter-charts --skill crossfilter-charts`.

## License

[MIT](LICENSE). The demo data is from Open Food Facts and the U.S. Geological Survey, and has [other licenses](static/data/LICENSE.md).

To change the library, start with [CONTRIBUTING.md](CONTRIBUTING.md).
