crossfilter-charts is a JavaScript library for dashboards where every chart filters the others. You describe the page in one config object. The library loads the data, draws the charts and updates all of them when a filter changes. It handles datasets of a million rows or more, works without a framework and needs no CSS file.

## Quick start

Save this as an HTML file and serve it next to your data:

```html
<!doctype html>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width" />
<body style="margin: 0">
	<div id="app"></div>
	<script type="module">
		import { crossfilterCharts } from '{{site}}/crossfilter-charts.js';

		await crossfilterCharts('#app', {
			title: 'Sales',
			rows: 'orders',
			data: 'orders.csv',
			color: 'region',
			charts: [
				{ type: 'area', field: 'date' },
				{ type: 'donut', field: 'region' },
				{ type: 'histogram', field: 'price' },
				{ type: 'bars', field: 'product' },
				{ type: 'table' }
			]
		});
	</script>
</body>
```

If you use a bundler, install the package from GitHub:

```sh
npm install github:bumbeishvili/crossfilter-charts
```

```js
import { crossfilterCharts } from 'crossfilter-charts';
```

The page only downloads the code that your config needs. The first file holds what every board uses, and each chart type loads its own part. If you import the library in a bundler, it splits the code the same way.

`crossfilterCharts(element, config)` accepts an element or a CSS selector and returns a promise that resolves to the board. In React, Vue or Svelte, call it when the component mounts, and call `board.destroy()` when it unmounts.

## Config

{{board}}

If you don't know the data yet, leave out `charts`. The board then chooses charts based on the fields it finds.

## Data

`data` can be any of these:

- the URL of a CSV, TSV or JSON file, or of a packed file (see [Large datasets](#large-datasets))
- an array of row objects: `[{ region: 'North', price: 12 }, …]`
- an object of column arrays: `{ region: ['North', …], price: [12, …] }`
- a store created with `loadStore(data, { fields })`, which several boards can share

The library detects the type of each column:

| Type       | When it is used                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| `number`   | Every value is a number.                                                                              |
| `date`     | Every value is a `Date` or looks like `2024-05-31` or `2024-05-31T18:00`.                             |
| `category` | The column contains text that repeats.                                                                |
| `list`     | Cells contain several values, either as arrays or as text separated by `\|` or `;`.                   |
| `text`     | The column contains mostly unique text, such as names. It appears only in tables and tooltips.        |
| `tree`     | Several columns form a hierarchy. Trees are never detected automatically, so define them in `fields`. |

Use `fields` to change a type or add details such as labels and units. A string sets only the type, and `false` leaves the column out:

```js
fields: {
	zip: 'category',
	price: { prefix: '$', label: 'Price' },
	size: { order: ['small', 'medium', 'large'] },
	place: { type: 'tree', levels: ['continent', 'country', 'city'] },
	internal_id: false
}
```

{{fields}}

Some fields also give you extra fields:

- Every date has `date.hour`, `date.weekday`, `date.month` and `date.year`. They are ordered categories. `date.day` is the same date in steps of one day.
- Every tree has one field per level. `place.1` is the top level.
- Every number has `price.fine`, the same number in 10,000 steps. A dot map filters by `latitude.fine` and `longitude.fine`, so that readers can select a small area.

Times without a time zone are shown as written. Times with a time zone are converted to UTC.

## Charts

A chart is an object with a `type`, the fields to show and any settings:

```js
{ type: 'histogram', field: 'price' }
```

{{charts}}

Some settings are shared by several chart types. Each type above lists the ones it supports:

{{shared}}

These settings work on every chart:

{{card}}

Available icons: {{icons}}.

## Themes

Set `theme` to one of the built-in themes ({{themes}}), or customize one with an object:

```js
theme: { base: 'clean', accent: '#7c3aed', radius: 4, font: "'Inter', sans-serif" }
```

{{theme}}

To change the theme later, call `board.theme(theme)`. The library doesn't load web fonts. If your page doesn't load the theme's font either, the browser uses a system font.

## JavaScript API

```js
const board = await crossfilterCharts('#app', config);
board.filter('region', ['North']).filter('price', [10, 50]);
```

| Method                                   | Description                                                                                                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `board.filter(name, value)`              | Filters a field. See the list of values below. `null` clears the filter.                                                                                              |
| `board.filterRows(name, test)`           | Filters rows with your own function, such as `(get) => get('price') > 10`. `name` is the label of the filter. Pass `null` as the test to clear it. Returns a promise. |
| `board.filters()`                        | Returns the active filters in the format that `config.filters` accepts, so you can store them in a URL.                                                               |
| `board.clear()`                          | Clears all filters.                                                                                                                                                   |
| `board.rows(limit)`                      | Returns a promise of the filtered rows as objects.                                                                                                                    |
| `board.csv(limit)`                       | Returns a promise of the filtered rows as CSV.                                                                                                                        |
| `board.onChange(listener)`               | Calls the listener whenever a filter changes. Returns a function that removes the listener.                                                                           |
| `board.link(fields, listener, settings)` | Connects a chart that is outside the board. See [Custom charts](#custom-charts).                                                                                      |
| `board.theme(theme)`                     | Changes the theme.                                                                                                                                                    |
| `board.report()`                         | Returns the state of the board as plain data: row counts, filters, fields, and the title, size and number of marks of each chart.                                     |
| `board.destroy()`                        | Removes the board from the page.                                                                                                                                      |

The value you pass to `board.filter` depends on the field:

- For numbers and dates, pass `[from, to]`. Use `null` for an open end. The range is rounded to the nearest bins.
- For categories, lists and trees, pass a list of values. Rows with any of them match.
- For lists, you can also pass `{ all: ['milk', 'gluten'] }`. Only rows with all of these values match.

Boards that share a store also share its filters, wherever they are on the page:

```js
const store = await loadStore('orders.csv');
crossfilterCharts('#top', {
	data: store,
	charts: [{ type: 'area', field: 'date' }],
	hasBar: false
});
crossfilterCharts('#side', { data: store, charts: [{ type: 'donut', field: 'region' }] });
```

## Custom charts

Use `addChartType` to add your own chart type. You write the function that draws it, with or without another chart library. crossfilter-charts takes care of the counting, the filtering, the config checks and the card around the chart.

```js
import { addChartType, crossfilterCharts } from 'crossfilter-charts';

addChartType('buttons', {
	fields: { field: { accepts: ['category'] } },
	draw({ element, items, pick }) {
		element.replaceChildren(
			...items.map((item) => {
				const button = document.createElement('button');
				button.textContent = `${item.name}: ${item.value}`;
				button.style.opacity = item.isOn ? 1 : 0.4;
				button.onclick = () => pick(item);
				return button;
			})
		);
	}
});

crossfilterCharts('#app', { data: 'orders.csv', charts: [{ type: 'buttons', field: 'region' }] });
```

The second argument accepts these keys:

| Key                  | Description                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `draw(context)`      | Draws the chart. It runs again when a filter, the size or the theme changes.                                                                                            |
| `destroy({ state })` | Runs when the chart is removed.                                                                                                                                         |
| `fields`             | The fields a config has to provide: `{ field: { accepts: ['category'], isOptional: false } }`. `accepts` takes any of {{kinds}}. Only the first two fields are counted. |
| `hasPairs`           | Set it to `true` to count which values of a list appear together. `items` then has one entry for each pair of values.                                                   |
| `options`            | The settings of the chart type: `{ radius: { type: 'number', default: 4 } }`.                                                                                           |
| `shared`             | The shared settings it supports, from `color`, `sum` and `average`: `['color']`.                                                                                        |
| `title`, `icon`      | The name and icon of the chart type.                                                                                                                                    |
| `width`, `height`    | The default width in columns, out of 12, and the default height in pixels.                                                                                              |
| `use`, `about`       | A description for developers, and the text that readers see behind the info button.                                                                                     |
| `heading`            | The default card title, such as `'{field}'`.                                                                                                                            |
| `Chart`              | A class that extends `Chart` or `RangeChart`, as an alternative to `draw`. Import both from `crossfilter-charts/charts`.                                                |

`draw` receives an object with these properties:

| Property              | Description                                                                                                                                           |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `element`             | An empty element for your chart. It is kept between draws.                                                                                            |
| `items`               | One item for each value, or for each pair of values if there are two fields. See the list of properties below.                                        |
| `pick(item)`          | Filters by an item, or removes that filter if it is already set. `pick(null)` clears the chart's filter.                                              |
| `filter(name, value)` | Filters any field, like `board.filter`. Changes are applied once per frame, so you can call it while a slider is being dragged.                       |
| `tip(event, item)`    | Shows the tooltip for an item. It doesn't cover text inside the element that the listener is on. `tip(event, null)` hides it.                         |
| `state`               | An empty object that is kept between draws. Use it to store the chart instance of another library.                                                    |
| `isMoving`            | Whether to animate this change. It is `false` while the reader drags, because animations would lag behind, and for readers who prefer reduced motion. |
| `width`, `height`     | The available space in pixels.                                                                                                                        |
| `theme`, `settings`   | The colors and fonts of the theme, and the values of your `options`.                                                                                  |
| `total`, `passing`    | The sum of all items, and the number of rows that match every filter.                                                                                 |
| `format(value)`       | Formats a value the way the built-in charts do.                                                                                                       |
| `rows(limit)`         | Returns a promise of the filtered rows.                                                                                                               |

Each item has these properties:

- `name`, `value`, `count` and `color`.
- `share`: the item's part of the total, from 0 to 1.
- `isOn`: `false` if the chart's own filter excludes the item.
- `parts`: the value split by the color field.
- `from` and `to`, for numbers and dates.
- `names`, for pairs of values.
- `level` and `parent`, for trees.

If you want to draw your own map, import two functions from `crossfilter-charts/map`: `allCountries()` returns the country shapes as GeoJSON, and `placeOf('France')` returns `{ point, shape }`.

To use a chart from another library, create it once and keep it in `state`:

```js
draw({ element, items, pick, state }) {
	state.chart ??= new OtherChart(element, { onClick: (index) => state.pick(index) });
	state.pick = (index) => pick(items[index]);
	state.chart.update(items.map(({ value }) => value));
}
```

If the chart already exists somewhere else on the page, connect it with `board.link`. The listener receives `items`, `pick`, `filter`, `theme` and the other properties that `draw` receives, except for the ones that only matter inside a card, such as `element` and `tip`:

```js
const link = board.link('region', ({ items }) => myChart.setData(items));
myChart.on('click', (index) => link.filter('region', ['North']));
```

The link has the methods `pick`, `filter` and `stop`. The optional third argument accepts `color`, `sum`, `average` and `limit`. To count pairs of values, pass two fields: `board.link(['region', 'product'], …)`.

## Large datasets

A CSV file with a million rows works, but it takes a few seconds to download and parse. A packed file opens much faster because the browser doesn't have to parse it. Create one with Node.js:

```js
import { writeFileSync } from 'node:fs';
import { loadStore, packStore } from 'crossfilter-charts';

const store = await loadStore(rows, { fields });
const files = await packStore(store, { name: 'orders', later: ['name'] });
files.map(({ name, bytes }) => writeFileSync(`static/${name}`, bytes));
```

Then set `data` to `'/orders.cfc'`. Text fields listed in `later` are saved in separate files, which load after the charts appear.

Some limits and defaults to know about:

- Up to 31 fields can be filtered at the same time.
- Charts that are scrolled out of view aren't updated until you scroll back to them.
- Scatter charts draw an even sample of 20,000 rows by default.

## Errors

If the config has a mistake, `crossfilterCharts` throws an error and shows it on the page. The message says where the problem is and suggests a fix:

```
charts[0].field is "prise", which is not a field. Did you mean "price"?
```

To check a config without drawing anything, call `await checkConfig(config, store)`. It returns the same messages as a list.

## Instructions for AI tools

1. Look at the first rows of the data before you choose charts. If you can't, leave out `charts` and read the names and types from `board.report().fields`.
2. Set `rows` to what one row represents, and give fields labels and units: `price: { label: 'Price', prefix: '$' }`.
3. Choose `color` first. Pick a category with 2 to 6 values that matters to the reader, because every chart uses it.
4. Use 4 to 9 charts that each answer a different question, and end with a table. Don't show the same field twice.
5. Choose the chart type by field:
   - a date: `area`
   - a number: `histogram`
   - a category with up to 8 values: `donut`
   - a category with more values: `bars`
   - countries: `map`
   - a tree: `treemap`
   - two numbers: `scatter`
   - two categories: `sankey` or `mosaic`
   - a number for each category: `box`
6. Run the page and fix any error it shows. Then check `board.report()`. Every chart should have more than 0 marks.

This guide is also available as a text file at {{site}}/llms.txt. The JSON schema of the config is at {{site}}/schema.json. The package includes TypeScript types.
