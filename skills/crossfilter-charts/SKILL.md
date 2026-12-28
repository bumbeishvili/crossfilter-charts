---
name: crossfilter-charts
description: Build a page of charts that filter each other from a CSV, JSON or rows, for up to millions of rows, with one plain config. Use for dashboards, data exploration and any set of linked charts, and to add an own chart or one of another library to the same filtering.
---

# crossfilter-charts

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
		import { crossfilterCharts } from 'https://crossfilter-charts.infoicy.com/crossfilter-charts.js';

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

| Setting | Type | What it does |
| --- | --- | --- |
| `data` | data | Rows as objects, columns as arrays, or the address of a CSV, TSV, JSON or packed file. |
| `fields` | object | Overrides the types that are worked out from the data: { price: "number" }. False leaves a column out. |
| `charts` | array | The charts, in order. Without it the board picks some. |
| `color` | field | The category that colours all charts. |
| `title` | string | The heading of the page. |
| `subtitle` | string | A line under the heading. |
| `rows` | string | What one row is, in the plural: "foods". |
| `theme` | theme | One of clean, midnight, paper, candy, swiss, or an object: { base: "paper", accent: "#00f" }. |
| `themes` | boolean | Shows a switch for the themes. |
| `filters` | object | Filters to start with: { grade: ["A"], kcal: [100, 300] }. |
| `hasBar` | boolean | False hides the bar with the count and the filters, for charts that stand inside your own page. |
| `hasSpeed` | boolean | Shows how long the last filter took. |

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

| Setting | For | What it does |
| --- | --- | --- |
| `type` | all | The type, if the one worked out from the data is wrong. One of `number`, `date`, `category`, `list`, `text`, `tree`. |
| `label` | all | The name that readers see. |
| `from` | all | The column to read, if the field has another name. |
| `order` | category | The values in their order: `["low", "mid", "high"]`. Charts then keep it, and colours follow it. |
| `labels` | category, list | Other names for values: `{ de: "Germany" }`. |
| `colors` | category, tree | Fixed colours by value, or a list in the order of the values. |
| `icons` | tree, category | Icons by value, for the headings of a treemap. |
| `separator` | list | What stands between the items of a text. By default it is found, or a comma. |
| `levels` | tree | The columns from the outside in: `["continent", "country", "city"]`. |
| `bins` | number | About how many steps, or the edges of the steps themselves. |
| `scale` | number | By default log for numbers that spread over many sizes. One of `linear`, `log`. |
| `domain` | number | The lowest and the highest value of the axis. Values outside go to its ends. |
| `prefix` | number | Stands before the number: `"$"`. |
| `suffix` | number | Stands after the number: `" kg"`. |
| `format` | number | A d3-format: `",.2f"`. |
| `step` | date | The length of a step. By default it fits the time that the data covers. One of `hour`, `6 hours`, `day`, `week`, `month`, `quarter`, `year`. |
| `link` | text | Makes the text a link in the table: `"https://example.com/{id}"` takes the field `id` of the row, `"{value}"` the text itself. |

Two kinds of fields are there without being asked for:

- Parts of a date: `date.hour`, `date.weekday`, `date.month`, `date.year`. They are categories with an order.
- Levels of a tree: `place.1` is the outermost level.

A time without a zone is shown as it is written. A time with a zone is shown in UTC.

## Charts

Each chart is an object with a `type`, the fields it shows, and its settings:

```js
{ type: 'histogram', field: 'price' }
```

### Number: `number`

One headline figure that follows the filters: a count, a sum, an average or a median.

```js
{ type: 'number', field: 'kcal', show: 'median' }
```

- `field`: a number, optional. The number to measure. Not needed for a count.
- `show`: What is measured. One of `count`, `sum`, `average`, `median`, `min`, `max`. By default `'count'`.
- Shared: `color`.

### Donut: `donut`

Shares of a whole for a category with up to about eight values.

```js
{ type: 'donut', field: 'grade' }
```

- `field`: a category. One slice for each of its values.
- `limit`: More values than this become "Other". By default `8`.
- `hasLegend`: Shows the list of values. By default `true`.
- Shared: `sum`.

### Bars: `bars`

A ranking of the values of a category or a list, also with thousands of values. A long list gets a search box.

```js
{ type: 'bars', field: 'brand' }
```

- `field`: a category or a list. One row for each of its values.
- `limit`: The most rows. By default as many as fit.
- `search`: Shows the search box. By default from 30 values.
- Shared: `color`, `sum`, `average`.

### Histogram: `histogram`

How a number is spread, or how much there is in each step of a date or an ordered category.

```js
{ type: 'histogram', field: 'sugar' }
```

- `field`: a number, a date or a category with an order. What goes along the chart.
- Shared: `color`, `sum`, `average`.

### Area: `area`

How much there is over time or along a number, with the parts of each colour.

```js
{ type: 'area', field: 'added' }
```

- `field`: a number, a date or a category with an order. What goes along the chart, usually a date.
- `share`: Shows shares: every step is 100%. By default `false`.
- Shared: `color`, `sum`, `average`.

### Stream: `stream`

How the mix of a category changes over time or along a number, when the shape matters more than exact values.

```js
{ type: 'stream', field: 'kcal', color: 'kind' }
```

- `field`: a number, a date or a category with an order. What goes along the chart, usually a date.
- Shared: `color`, `sum`. It needs a `color`, here or on the board.

### Lines: `lines`

Compares the values of a category over time or along a number, each from the same base line.

```js
{ type: 'lines', field: 'sugar', color: 'grade', share: true }
```

- `field`: a number, a date or a category with an order. What goes along the chart, usually a date.
- `share`: Shows what share of each step a line has. By default `false`.
- Shared: `color`, `sum`. It needs a `color`, here or on the board.

### Ridgeline: `ridgeline`

Compares the shape of a spread between the values of a category.

```js
{ type: 'ridgeline', x: 'kcal', y: 'kind.1' }
```

- `x`: a number, a date or a category with an order. The number that is spread.
- `y`: a category or a list. One hill for each of its values.
- `limit`: The most hills. By default `10`.

### Box plot: `box`

Compares the middle and the spread of a number between the values of a category.

```js
{ type: 'box', x: 'sugar', y: 'grade' }
```

- `x`: a number. What the boxes measure.
- `y`: a category or a list. One box for each of its values.
- `limit`: The most boxes. By default `10`.

### Heatmap: `heatmap`

Where two fields meet most often, or where the average of a third is high.

```js
{ type: 'heatmap', x: 'fat', y: 'sugar' }
```

- `x`: a number, a date, a category or a list. The columns.
- `y`: a number, a date, a category or a list. The rows.
- `limit`: The most columns and rows for a field without an order. By default `14`.
- Shared: `sum`, `average`.

### Radial: `radial`

Values that go round: hours of the day, weekdays, months.

```js
{ type: 'radial', field: 'added.month' }
```

- `field`: a category with an order. A category with an order, such as `added.hour`.
- Shared: `color`, `sum`.

### Treemap: `treemap`

A tree with many values, up to three levels at once.

```js
{ type: 'treemap', field: 'kind' }
```

- `field`: a tree or a category. The tree, or a category for one level.
- `levels`: How many levels are drawn. By default `3`.
- `limit`: The most boxes in a box. The others become "Other". By default `12`.
- Shared: `color`, `sum`.

### Sunburst: `sunburst`

The shares of a tree, from the middle outwards.

```js
{ type: 'sunburst', field: 'kind' }
```

- `field`: a tree or a category. One ring for each of its levels.
- `levels`: How many rings are drawn. By default `2`.
- `limit`: The most arcs inside one arc. By default `10`.
- Shared: `sum`.

### Bubbles: `pack`

A lively view of the most common values of a category or a list. For exact comparison use bars.

```js
{ type: 'pack', field: 'labels' }
```

- `field`: a category or a list. One circle for each of its values.
- `limit`: The most circles. By default `40`.
- Shared: `color`, `sum`.

### World map: `map`

Countries, by their English names or two-letter codes.

```js
{ type: 'map', field: 'countries' }
```

- `field`: a category or a list. The country, or a list of countries.
- `show`: Bubbles for amounts, or filled countries. Use fill for averages. One of `bubbles`, `fill`. By default `'bubbles'`.
- `hasZoom`: Shows the buttons that zoom, and lets the map be pinched and dragged. By default `true`.
- Shared: `color`, `sum`, `average`.

### Flow: `sankey`

How the values of one category go together with those of another.

```js
{ type: 'sankey', from: 'kind.1', to: 'grade' }
```

- `from`: a category. The left side.
- `to`: a category. The right side.
- `limit`: The most values on a side. The others become "Other". By default `9`.
- Shared: `sum`.

### Mosaic: `mosaic`

Shares inside groups of different size.

```js
{ type: 'mosaic', x: 'kind.1', y: 'grade' }
```

- `x`: a category. One column for each of its values.
- `y`: a category. What divides the columns.
- `limit`: The most columns. The others become "Other". By default `10`.
- Shared: `sum`.

### Scatter: `scatter`

How two numbers go together, row by row. Many rows are shown by an even sample.

```js
{ type: 'scatter', x: 'fat', y: 'kcal' }
```

- `x`: a number. The number along the bottom.
- `y`: a number. The number along the side.
- `limit`: The most dots. By default `20000`.
- `name`: The field that names a dot in its tip. By default the first text field.
- Shared: `color`.

### Table: `table`

The rows themselves. It scrolls through millions, sorts, filters by a press on a value, and saves as CSV.

```js
{ type: 'table', columns: ['name', 'grade', 'brand', 'kcal', 'countries'], sort: '-added' }
```

- `columns`: The fields to show, in order. By default all.
- `sort`: The field to sort by. A minus in front puts the largest first: "-price".

These settings are shared by the types that name them:

| Setting | Type | What it does |
| --- | --- | --- |
| `color` | field | The category that divides the marks into colours. The board has one for all charts; null turns it off for one chart. |
| `sum` | field | Adds up this number field instead of counting rows. |
| `average` | field | Shows the average of this number field instead of counting rows. |

Every chart also takes these:

| Setting | Type | What it does |
| --- | --- | --- |
| `title` | string | The heading. By default the label of the field. |
| `about` | string | The text behind the info button. By default it is written for you. |
| `icon` | icon | The icon beside the heading. |
| `width` | number | How many of the 12 columns the card takes. By default cards fill each row. |
| `height` | number | The least height of the chart in pixels. |

Icons: `activity`, `alert`, `apple`, `area`, `bars`, `beef`, `boxes`, `briefcase`, `building`, `calendar`, `candy`, `car`, `cart`, `check`, `clock`, `columns`, `cookie`, `croissant`, `donut`, `drink`, `drop`, `factory`, `film`, `fish`, `flame`, `flow`, `gauge`, `globe`, `grid`, `hash`, `heart`, `home`, `info`, `layout`, `leaf`, `line`, `list`, `map`, `milk`, `minus`, `money`, `mountain`, `music`, `package`, `palette`, `percent`, `pin`, `pizza`, `plane`, `plus`, `popcorn`, `range`, `salad`, `save`, `scatter`, `search`, `sparkles`, `star`, `sun`, `swap`, `table`, `tag`, `thermometer`, `trophy`, `truck`, `user`, `users`, `utensils`, `waves`, `wheat`, `wine`, `x`, `zap`.

## Themes

`theme` is a name (`clean`, `midnight`, `paper`, `candy`, `swiss`), or an object that changes one:

```js
theme: { base: 'clean', accent: '#7c3aed', radius: 4, font: "'Inter', sans-serif" }
```

| Key | What it is |
| --- | --- |
| `base` | The theme to start from. The rest changes it. |
| `page` | The background of the page. |
| `panel` | The background of a card. |
| `raised` | The background of buttons, and of empty bars. |
| `line` | Thin lines. |
| `ink` | The text. |
| `muted` | Text that matters less. |
| `accent` | Marks without a colour field, buttons, and the frame of a card that filters. |
| `onAccent` | Text on the accent colour. |
| `accentSoft` | Behind icons and filters. By default a pale accent. |
| `palette` | A list of colours for values without an order. |
| `scale` | A list of colours for values with an order, from the first to the last. |
| `other` | The colour of "Other". |
| `missing` | The colour of rows without a value. By default that of "Other". |
| `land` | The countries of the map. |
| `font` | A CSS font family. Load the font on your page. |
| `headingFont` | The font of the headings. |
| `headingWeight` | How bold the headings are: 400 to 900. |
| `radius` | How round the corners are, in pixels. |
| `border` | How thick the frame of a card is, in pixels. |
| `topRule` | How thick the line on top of a card is, in pixels. |
| `frame` | The colour of the frame. |
| `shadow` | A CSS shadow for the cards. |
| `isDark` | True for a dark theme. |
| `label` | The name in the switch. |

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
| `fields`                                                      | What the config has to name: `{ field: { accepts: ['category'], isOptional: false } }`. A type accepts any of `number` (number), `date` (date), `ordered` (category with an order), `category` (category), `list` (list), `tree` (tree), `text` (text). The first two fields are counted. |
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

The same guide as one text file: https://crossfilter-charts.infoicy.com/llms.txt. The JSON schema of a config: https://crossfilter-charts.infoicy.com/schema.json. The TypeScript types come with the package.
