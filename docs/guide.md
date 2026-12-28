Charts that filter each other, for up to millions of rows. One plain config makes the page: no framework, no CSS file, no code for each chart. A press or a drag on one chart filters all the others.

## Start

One HTML file is enough:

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

With a bundler, install it from GitHub and import it by its name:

```sh
npm install github:bumbeishvili/crossfilter-charts
```

```js
import { crossfilterCharts } from 'crossfilter-charts';
```

`crossfilterCharts(element, config)` takes an element or a CSS selector, and returns a promise of the board. In React, Vue or Svelte, call it when the component is mounted, and call `board.destroy()` when it goes.

## Config

{{board}}

Leave out `charts` and the board picks charts that fit the data. That is a good way to see a new file for the first time.

## Data

`data` is one of these:

- the address of a CSV, TSV or JSON file, or of a packed file (see "Large data")
- a list of rows: `[{ region: 'North', price: 12 }, …]`
- columns: `{ region: ['North', …], price: [12, …] }`
- a store from `loadStore(data, { fields })`, which several boards can share

The type of each column is worked out from its values:

| Type       | What it is                                                                  |
| ---------- | --------------------------------------------------------------------------- |
| `number`   | Every value is a number.                                                    |
| `date`     | Every value looks like `2024-05-31` or `2024-05-31T18:00`, or is a `Date`.  |
| `category` | Texts that repeat.                                                          |
| `list`     | Several values in one cell: arrays, or texts divided by `\|` or `;`.        |
| `text`     | Texts that hardly repeat, such as names. Only the table and tips show them. |
| `tree`     | Several columns from the outside in. You have to name them.                 |

`fields` corrects a type or adds to it. A type alone can be written as a text, and `false` leaves a column out:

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

Two kinds of fields are there without being asked for:

- Parts of a date: `date.hour`, `date.weekday`, `date.month`, `date.year`. They are categories with an order.
- Levels of a tree: `place.1` is the outermost level.

A time without a zone is shown as it is written. A time with a zone is shown in UTC.

## Charts

Each chart is an object with a `type`, the fields it shows, and its settings:

```js
{ type: 'histogram', field: 'price' }
```

{{charts}}

These settings are shared by the types that name them:

{{shared}}

Every chart also takes these:

{{card}}

Icons: {{icons}}.

## Themes

`theme` is a name ({{themes}}), or an object that changes one:

```js
theme: { base: 'clean', accent: '#7c3aed', radius: 4, font: "'Inter', sans-serif" }
```

{{theme}}

`board.theme(theme)` changes it later. The themes name web fonts but do not load them: without the font on your page, a system font takes its place.

## From code

```js
const board = await crossfilterCharts('#app', config);
board.filter('region', ['North']).filter('price', [10, 50]);
```

| Call                                     | What it does                                                                                                                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `board.filter(name, value)`              | Sets a filter: a list of values, or `[from, to]` for numbers and dates, where `null` leaves a side open. Numbers and dates snap to the steps of the field. `null` clears it. |
| `board.filterRows(name, test)`           | Filters rows by your own test: `(get) => get('price') > 10`. The name shows among the filters. `null` as the test clears it. Returns a promise.                              |
| `board.filters()`                        | The filters now, in a form that `config.filters` takes. Good for the address bar.                                                                                            |
| `board.clear()`                          | Clears all filters.                                                                                                                                                          |
| `board.rows(limit)`                      | A promise of the rows that pass the filters, as objects.                                                                                                                     |
| `board.csv(limit)`                       | A promise of the same rows as CSV.                                                                                                                                           |
| `board.onChange(listener)`               | Calls the listener after each change of a filter. Returns what stops it.                                                                                                     |
| `board.link(fields, listener, settings)` | Links a chart outside the board, see "Your own charts".                                                                                                                      |
| `board.theme(theme)`                     | Changes the theme.                                                                                                                                                           |
| `board.report()`                         | What the board shows, in plain data: counts, filters, fields, and the title, size and number of marks of each chart.                                                         |
| `board.destroy()`                        | Takes the board off the page.                                                                                                                                                |

Several boards can share one store. Their charts then filter each other, wherever they stand on the page:

```js
const store = await loadStore('orders.csv');
crossfilterCharts('#top', {
	data: store,
	charts: [{ type: 'area', field: 'date' }],
	hasBar: false
});
crossfilterCharts('#side', { data: store, charts: [{ type: 'donut', field: 'region' }] });
```

## Your own charts

`addChartType` adds a type that configs then use by its name. The library counts, filters, checks the config and makes the card. Your function draws, by hand or with any other library:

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

What the second argument takes:

| Name                                                          | What it is                                                                                                                                                 |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `draw(context)`                                               | Draws. It runs again after each change of a filter, of the size and of the theme.                                                                          |
| `destroy({ state })`                                          | Runs when the chart is taken away.                                                                                                                         |
| `fields`                                                      | What the config has to name: `{ field: { accepts: ['category'], isOptional: false } }`. A type accepts any of {{kinds}}. The first two fields are counted. |
| `options`                                                     | Settings of its own: `{ radius: { type: 'number', default: 4 } }`.                                                                                         |
| `shared`                                                      | Which of `color`, `sum` and `average` it takes: `['color']`.                                                                                               |
| `title`, `icon`, `width`, `height`, `use`, `about`, `heading` | The name, the icon, the width of 12 columns, what it is for, the text behind the info button, and the heading: `'{field}'`.                                |
| `Chart`                                                       | Instead of `draw`: a class that extends `Chart` or `RangeChart`, which this library exports.                                                               |

What `draw` gets:

| Name                                               | What it is                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `element`                                          | An empty element that is yours. It stays between two draws.                                                                                                                                                                                                                                                                 |
| `items`                                            | One for each value: `{ name, value, count, share, color, isOn, parts }`. `isOn` is false when the filter leaves it out. Numbers and dates also have `from` and `to`. With two fields there is one for each pair, with `names`. In a tree they have a `level` and a `parent`. `parts` divides the value by the colour field. |
| `pick(item)`                                       | Filters by the item, or takes that back. `pick(null)` clears the filter.                                                                                                                                                                                                                                                    |
| `filter(name, value)`                              | Sets any filter, as `board.filter` does. A slider can call it on every move.                                                                                                                                                                                                                                                |
| `state`                                            | An empty object that stays between two draws: the place for the chart object of another library.                                                                                                                                                                                                                            |
| `tip(event, item)`                                 | Shows the tip. With `null` it hides it.                                                                                                                                                                                                                                                                                     |
| `isMoving`                                         | Whether to show a change as a movement. It is false while a drag goes on, because a movement would lag behind, and for visitors who asked for no motion.                                                                                                                                                                    |
| `width`, `height`, `theme`, `settings`             | The room, the colours and fonts, and the chart's own settings.                                                                                                                                                                                                                                                              |
| `total`, `passing`, `format(value)`, `rows(limit)` | The sum of the items, how many rows pass the filters, how to write a value, and a promise of those rows.                                                                                                                                                                                                                    |

For a map of your own, `allCountries()` gives the shapes of the countries, and `placeOf('France')` gives `{ point, shape }`. Both are exports of this library.

Another library keeps its chart object in `state`:

```js
draw({ element, items, pick, state }) {
	state.chart ??= new OtherChart(element, { onClick: (index) => state.pick(index) });
	state.pick = (index) => pick(items[index]);
	state.chart.update(items.map(({ value }) => value));
}
```

A chart that already stands somewhere else on the page joins with `board.link`. The listener gets what `draw` gets, without `element` and `tip`:

```js
const link = board.link('region', ({ items }) => myChart.setData(items));
myChart.on('click', (index) => link.filter('region', ['North']));
```

`link.pick`, `link.filter` and `link.stop` can be called at any time. A third argument takes `color`, `sum`, `average` and `limit`. With two fields, pass a list: `board.link(['region', 'product'], …)`.

## Large data

A CSV with a million rows works, but takes seconds to download and read. A packed file opens much faster, because the counting starts on its numbers as they are:

```js
import { writeFileSync } from 'node:fs';
import { loadStore, packStore } from 'crossfilter-charts';

const store = await loadStore(rows, { fields });
const files = await packStore(store, { name: 'orders', later: ['name'] });
files.map(({ name, bytes }) => writeFileSync(`static/${name}`, bytes));
```

Then `data: '/orders.cfc'`. The texts named in `later` go into files of their own, which load after the charts are there.

- Up to 31 fields can have a filter at the same time.
- Charts out of view do not count, so a long page is as fast as a short one.
- A scatter draws an even sample, 20,000 dots by default.

## When something is wrong

A mistake in the config throws an error and shows it on the page. It names the place and what was probably meant:

```
charts[0].field is "prise", which is not a field. Did you mean "price"?
```

`checkConfig(config, store)` gives the same sentences as a list, without a page.

## For AI tools

1. Look at the first rows of the data before choosing charts. Without a look at them, leave out `charts`, and read `board.report().fields` for the names and types.
2. Name what a row is with `rows`, and give fields labels and units: `price: { label: 'Price', prefix: '$' }`.
3. Choose `color` first: a category with 2 to 6 values that matters to the reader. All charts divide their marks by it.
4. Take 4 to 9 charts, each with another question, and end with a table. Do not show one field twice.
5. Choose the type by the field: a date → `area`; a number → `histogram`; a category with up to 8 values → `donut`; with more → `bars`; countries → `map`; a tree → `treemap`; two numbers → `scatter`; two categories → `sankey` or `mosaic`; a number for each category → `box`.
6. Run it, and read the error if there is one. Then check `board.report()`: no chart should have 0 marks.

The same guide as one text file: {{site}}/llms.txt. The JSON schema of a config: {{site}}/schema.json. The TypeScript types come with the package.
