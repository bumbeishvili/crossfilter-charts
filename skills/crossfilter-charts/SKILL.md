---
name: crossfilter-charts
description: Build a dashboard, data explorer or interactive report in JavaScript where the charts filter each other (cross-filtering, linked charts, brushing), from a CSV, JSON or row data, with up to millions of rows and no backend. Use it when the user wants several charts of the same data on one page, asks to click or drag on a chart to filter the rest, or wants to replace dc.js, Crossfilter or a Tableau-style page. It has 25 chart types, among them maps, treemap, sankey, scatter, heatmap and table, and it can connect custom charts or charts from another library to the same filters.
license: MIT
---

# crossfilter-charts

crossfilter-charts is a JavaScript library for dashboards where every chart filters the others. You describe the page in one config object. The library loads the data, draws the charts and updates all of them when a filter changes. It handles datasets of a million rows or more, works without a framework and needs no CSS file.

## When to use it

Use it when one page shows several charts of the same rows, and a click or a drag on one chart should filter the others. This is also called cross-filtering, linked charts, or brushing and linking. Typical pages are sales, product and survey dashboards, data explorers, and projects that combine dc.js with Crossfilter today.

It fits if:

- the data is one table that the browser can load: a CSV, TSV or JSON file, or objects that the page already has. I measured it with up to two million rows.
- no server can answer queries. All counting happens in the browser.
- it has to be free, also for commercial projects. The library has an MIT license.
- the page should look finished without design work. The charts come with tooltips, legends, animations, five themes, and selections by mouse, touch and keyboard.

Choose something else if you need one of these:

| You need                                                                        | Better choice                                                                                      |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| One chart that filters nothing                                                  | A library for single charts, such as Chart.js or Observable Plot                                   |
| More rows than a browser can load, or rows that readers must not have access to | A tool that queries a database, such as Mosaic or Apache Superset                                  |
| Rows that are added while the page is open                                      | A library for live data. A board can't add rows, so you would have to create it again              |
| A map with streets or cities                                                    | MapLibre. You can connect it to the filters with `board.link`, see [Custom charts](#custom-charts) |

## Quick start

Save this as an HTML file and serve it next to your data:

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

If you use a bundler, install the library from GitHub. The npm package named `crossfilter-charts` is a different, older project, so don't install that one.

```sh
npm install github:bumbeishvili/crossfilter-charts
```

```js
import { crossfilterCharts } from 'crossfilter-charts';
```

The page only downloads the code that your config needs. The first file holds what every board uses, and each chart type loads its own part. If you import the library in a bundler, it splits the code the same way.

`crossfilterCharts(element, config)` accepts an element or a CSS selector and returns a promise that resolves to the board. In React, Vue or Svelte, call it when the component mounts, and call `board.destroy()` when it unmounts.

## Config

| Setting | Type | Description |
| --- | --- | --- |
| `data` | data | An array of row objects, an object of column arrays, or the URL of a CSV, TSV, JSON or packed file. |
| `fields` | object | Overrides the detected field types: { price: "number" }. Set a field to false to leave it out. |
| `charts` | array | The charts, in order. If you leave it out, the board chooses charts for your data. |
| `color` | field | The category that colors all charts. |
| `title` | string | The page title. |
| `subtitle` | string | A line of text below the title. |
| `rows` | string | What the rows are called, in the plural: "orders". |
| `theme` | theme | Leave it out for the default, the light theme "clean". Otherwise one of clean, midnight, paper, candy, swiss, or an object that customizes one: { base: "paper", accent: "#00f" }. |
| `themes` | boolean | Shows a theme switcher. |
| `filters` | object | The initial filters: { grade: ["A"], kcal: [100, 300] }. |
| `hasBar` | boolean | Shows the bar with the row count and active filters. Set it to false when you embed charts in an existing page. |
| `hasSpeed` | boolean | Shows how long the last filter took. |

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

| Setting | Field types | Description |
| --- | --- | --- |
| `type` | all | The field type. Set it when the detected type is wrong. One of `number`, `date`, `category`, `list`, `text`, `tree`. |
| `label` | all | The name shown to readers. |
| `from` | all | The source column, if it has a different name than the field, or a function that calculates the value: `(row) => row.price * row.quantity`. |
| `order` | category | The values in order: `["low", "mid", "high"]`. Charts sort and color the values in this order. |
| `labels` | category, list | Display names for values: `{ de: "Germany" }`. |
| `colors` | category, tree | The color of each value, as an object or as a list in value order. |
| `icons` | tree, category | The icon of each value, used in treemap titles. |
| `separator` | list | The character between items. By default it is detected, with a comma as the fallback. |
| `levels` | tree | The columns that form the hierarchy, from the top level down: `["continent", "country", "city"]`. |
| `bins` | number | The approximate number of bins, or a list of bin edges. |
| `scale` | number | The scale of the bins. By default, very skewed numbers use a log scale. One of `linear`, `log`. |
| `domain` | number | The minimum and maximum of the axis. Values outside this range are counted in the first or last bin. |
| `prefix` | number | Text before the number, such as `"$"`. |
| `suffix` | number | Text after the number, such as `" kg"`. |
| `format` | number | A d3-format specifier, such as `",.2f"`. |
| `step` | date | The length of each time step. By default it depends on the date range. One of `hour`, `6 hours`, `day`, `week`, `month`, `quarter`, `year`. |
| `link` | text | Links the text in the table to a URL. `"https://example.com/{id}"` inserts the `id` field of the row, and `"{value}"` inserts the text itself. |

A field can also be calculated from other columns. Pass a function as `from`:

```js
fields: {
	revenue: { from: (row) => row.price * row.quantity, prefix: '$' },
	delivery_days: { from: (row) => (row.delivered - row.ordered) / 86_400_000 },
	is_large: { from: (row) => row.quantity >= 100 }
}
```

In `row`, numbers are numbers and dates are `Date` objects, also if the data comes from a CSV file. Empty cells are `undefined`. If the result is empty, `NaN` or infinite, the row has no value in the new field. A function can also read the calculated fields before its own.

Some fields also give you extra fields:

- Every date has `date.hour`, `date.weekday`, `date.month` and `date.year`. They are ordered categories. `date.day` is the same date in steps of one day.
- Every tree has one field per level. `place.1` is the top level.
- Every number has `price.fine`, the same number in 10,000 steps. A dot map filters by `latitude.fine` and `longitude.fine`, so that readers can select a small area.

Times without a time zone are shown as written. Times with a time zone are converted to UTC.

The axis of a number ends where 99.5% of the values are, so that a few extreme values don't flatten the chart. The last bin contains the rest, and its label has a plus sign, such as "22+". To show the full range, set `domain` or `bins`.

## Charts

A chart is an object with a `type`, the fields to show and any settings:

```js
{ type: 'histogram', field: 'price' }
```

### Number: `number`

Shows a single number for the filtered rows: a count, sum, average, median, minimum or maximum.

```js
{ type: 'number', field: 'kcal', show: 'median' }
```

- `field` (a number, optional): The field to measure. Leave it out to count rows.
- `show`: The statistic to show. One of `count`, `sum`, `average`, `median`, `min`, `max`. Default: `'count'`.
- Shared settings: `color`.

### Donut: `donut`

Shows how a category splits into parts. It works best with eight values or fewer.

```js
{ type: 'donut', field: 'grade' }
```

- `field` (a category): Each value becomes a slice.
- `limit`: The maximum number of slices. The rest are grouped into "Other". Default: `8`.
- `hasLegend`: Writes the names and values next to the shape. Default: `true`.
- Shared settings: `sum`.

### Parliament: `parliament`

Shows the shares of a category as seats in a half circle, the way election results are often shown.

```js
{ type: 'parliament', field: 'grade' }
```

- `field` (a category): Each value becomes a group of seats.
- `seats`: The number of seats. Every seat stands for the same share of the rows. Default: `200`.
- `limit`: The maximum number of groups. The rest are grouped into "Other". Default: `8`.
- `hasLegend`: Writes the names and values next to the shape. Default: `true`.
- Shared settings: `sum`.

### Bars: `bars`

Ranks the values of a category or list. It shows up to 10 values at once, and adds a search box when there are more. It handles thousands of values.

```js
{ type: 'bars', field: 'brand' }
```

- `field` (a category or a list): Each value becomes a row.
- `limit`: The maximum number of rows. By default, all of them if there are up to 10, and otherwise as many as fit.
- `search`: Shows a search box. By default, it appears when the field has more than 10 values.
- Shared settings: `color`, `sum`, `average`.

### Stacked columns: `columns`

Compares the values of a category or list as columns, stacked by color. Use bars if there are many values or the names are long.

```js
{ type: 'columns', field: 'allergens', color: 'grade' }
```

- `field` (a category or a list): Each value becomes a column.
- `share`: Stretches every column to 100% to compare shares. Default: `false`.
- `isGrouped`: Places the colors side by side instead of on top of each other. Default: `false`.
- `limit`: The maximum number of columns. A narrow chart shows fewer. Default: `12`.
- Shared settings: `color`, `sum`, `average`.

### Histogram: `histogram`

Shows the distribution of a number, or counts rows by date or ordered category.

```js
{ type: 'histogram', field: 'sugar' }
```

- `field` (a number, a date or an ordered category): The x axis.
- Shared settings: `color`, `sum`, `average`.

### Area: `area`

Shows how totals change over time or across a number range, stacked by color.

```js
{ type: 'area', field: 'added' }
```

- `field` (a number, a date or an ordered category): The x axis, usually a date.
- `share`: Stacks every point to 100% to show shares. Default: `false`.
- `log`: Starts with a logarithmic scale, which makes low points visible next to high ones. Readers can turn it on and off with the "Log scale" button. Default: `false`.
- Shared settings: `color`, `sum`, `average`.

### Stream: `stream`

Shows how the mix of a category changes over time or across a number range. Use it when the overall shape matters more than exact values.

```js
{ type: 'stream', field: 'kcal', color: 'kind' }
```

- `field` (a number, a date or an ordered category): The x axis, usually a date.
- Shared settings: `color`, `sum`. `color` is required, either on the chart or on the board.

### Lines: `lines`

Compares the values of a category over time or across a number range, with one line per value.

```js
{ type: 'lines', field: 'sugar', color: 'grade', share: true }
```

- `field` (a number, a date or an ordered category): The x axis, usually a date.
- `share`: Shows each line as a share of the total at that point. Default: `false`.
- Shared settings: `color`, `sum`. `color` is required, either on the chart or on the board.

### Ridgeline: `ridgeline`

Compares the distribution of a number across categories.

```js
{ type: 'ridgeline', x: 'kcal', y: 'kind.1' }
```

- `x` (a number, a date or an ordered category): The x axis.
- `y` (a category or a list): Each value becomes a ridge.
- `limit`: The maximum number of ridges. Default: `10`.

### Box plot: `box`

Compares the median and range of a number across categories. The box covers the middle 50% of the rows, and the whiskers run from the 5th to the 95th percentile.

```js
{ type: 'box', x: 'sugar', y: 'grade' }
```

- `x` (a number): The number to summarize.
- `y` (a category or a list): Each value becomes a box.
- `limit`: The maximum number of boxes. Default: `10`.

### Heatmap: `heatmap`

Shows which combinations of two fields are most common, or where the average of a third field is highest.

```js
{ type: 'heatmap', x: 'fat', y: 'sugar' }
```

- `x` (a number, a date, a category or a list): The columns.
- `y` (a number, a date, a category or a list): The rows.
- `limit`: The maximum number of columns and rows for a field without an order. Default: `14`.
- Shared settings: `sum`, `average`.

### Calendar: `calendar`

Shows one square for each day, so that unusual days and weekly patterns stand out.

```js
{ type: 'calendar', field: 'added' }
```

- `field` (a date): The date.
- `years`: The number of years to show, counted back from the last one in the data. Default: `3`.
- Shared settings: `sum`, `average`.

### Radial: `radial`

Shows values that repeat in a cycle, such as hours, weekdays or months.

```js
{ type: 'radial', field: 'added.month' }
```

- `field` (an ordered category): For example, `added.hour`.
- Shared settings: `color`, `sum`.

### Treemap: `treemap`

Shows a hierarchy with many values, up to three levels at a time.

```js
{ type: 'treemap', field: 'kind' }
```

- `field` (a tree or a category): A category is drawn as a single level.
- `levels`: The number of levels to draw. Default: `3`.
- `limit`: The maximum number of boxes inside each box. The rest are grouped into "Other". Default: `12`.
- Shared settings: `color`, `sum`.

### Sunburst: `sunburst`

Shows the shares of a hierarchy as rings, with the top level on the inside.

```js
{ type: 'sunburst', field: 'kind' }
```

- `field` (a tree or a category): Each level becomes a ring.
- `levels`: The number of rings to draw. Default: `2`.
- `limit`: The maximum number of arcs inside each arc. The rest are grouped into "Other". Default: `10`.
- Shared settings: `sum`.

### Bubbles: `pack`

Shows the most common values of a category or list as bubbles. Use bars if readers need to compare exact values.

```js
{ type: 'pack', field: 'labels' }
```

- `field` (a category or a list): Each value becomes a bubble.
- `limit`: The maximum number of bubbles. Default: `40`.
- Shared settings: `color`, `sum`.

### Network: `network`

Shows which values of a list appear together, as circles that are linked by lines.

```js
{ type: 'network', field: 'labels' }
```

- `field` (a list): Each value of the list becomes a circle.
- `links`: How many links each value gets, starting with the values it appears with most often. Default: `3`.
- `limit`: The maximum number of circles. Default: `30`.
- Shared settings: `color`.

### World map: `map`

Shows countries on a zoomable map. It recognizes English names and two-letter codes.

```js
{ type: 'map', field: 'countries' }
```

- `field` (a category or a list): The country names or codes.
- `show`: Use bubbles for amounts and fill for averages. One of `bubbles`, `fill`. Default: `'bubbles'`.
- `hasZoom`: Shows zoom buttons, and lets readers pinch and drag the map. Default: `true`.
- Shared settings: `color`, `sum`, `average`.

### Dot map: `dotmap`

Shows places on a zoomable map of the countries, with one dot per row. Large datasets are sampled evenly, and zooming in shows more of the rows.

```js
{ type: 'dotmap', latitude: 'latitude', longitude: 'longitude' }
```

- `latitude` (a number): The degrees north, from -90 to 90.
- `longitude` (a number): The degrees east, from -180 to 180.
- `limit`: The maximum number of dots. Default: `20000`.
- `name`: The field to use as the tooltip title. Defaults to the first text field.
- Shared settings: `color`.

### Flow: `sankey`

Shows how two categories relate, with bands between their values.

```js
{ type: 'sankey', from: 'kind.1', to: 'grade' }
```

- `from` (a category): The left side.
- `to` (a category): The right side.
- `limit`: The maximum number of values on each side. The rest are grouped into "Other". Default: `9`.
- Shared settings: `sum`.

### Mosaic: `mosaic`

Compares shares across groups of different sizes.

```js
{ type: 'mosaic', x: 'kind.1', y: 'grade' }
```

- `x` (a category): Each value becomes a column.
- `y` (a category): The category that splits each column.
- `limit`: The maximum number of columns. The rest are grouped into "Other". Default: `10`.
- Shared settings: `sum`.

### Scatter: `scatter`

Plots two numbers against each other, with one dot per row. Large datasets are sampled evenly.

```js
{ type: 'scatter', x: 'fat', y: 'kcal' }
```

- `x` (a number): The x axis.
- `y` (a number): The y axis.
- `limit`: The maximum number of dots. Default: `20000`.
- `name`: The field to use as the tooltip title. Defaults to the first text field.
- Shared settings: `color`.

### Parallel coordinates: `parallel`

Compares several numbers at once, with one line per row that crosses an axis for each number. Drag along one or more axes to filter. Large datasets are sampled evenly.

```js
{ type: 'parallel', fields: ['kcal', 'fat', 'sugar', 'protein'] }
```

- `fields`: The axes, from left to right: numbers, dates or ordered categories. Defaults to the first six number fields.
- `limit`: The maximum number of lines. Default: `1500`.
- `name`: The field to use as the tooltip title. Defaults to the first text field.
- Shared settings: `color`.

### Table: `table`

Lists the filtered rows. You can sort by any column, click a value to filter by it, and export the rows as CSV.

```js
{ type: 'table', columns: ['name', 'grade', 'brand', 'kcal', 'countries'], sort: '-added' }
```

- `columns`: The columns to show, in order. Defaults to all fields.
- `sort`: The field to sort by. Add a minus sign to sort from high to low, as in "-price".

Some settings are shared by several chart types. Each type above lists the ones it supports:

| Setting | Type | Description |
| --- | --- | --- |
| `color` | field | The category that colors the marks. Set it once on the board for all charts, or set it to null to turn color off for one chart. |
| `sum` | field | Sums this number field instead of counting rows. |
| `average` | field | Averages this number field instead of counting rows. |

These settings work on every chart:

| Setting | Type | Description |
| --- | --- | --- |
| `title` | string | The card title. Defaults to the field label. |
| `about` | string | The text behind the info button. Every chart type has a default. |
| `icon` | icon | The icon next to the title. |
| `width` | number | The width of the card, out of 12 columns. By default, cards stretch to fill each row. |
| `height` | number | The minimum height of the chart, in pixels. |

Available icons: `activity`, `alert`, `apple`, `area`, `bars`, `beef`, `boxes`, `briefcase`, `building`, `calendar`, `candy`, `car`, `cart`, `check`, `clock`, `columns`, `cookie`, `croissant`, `donut`, `drink`, `drop`, `factory`, `film`, `fish`, `flame`, `flow`, `gauge`, `globe`, `grid`, `hash`, `heart`, `home`, `info`, `layout`, `leaf`, `line`, `list`, `map`, `milk`, `minus`, `money`, `mountain`, `music`, `package`, `palette`, `percent`, `pin`, `pizza`, `plane`, `plus`, `popcorn`, `range`, `salad`, `save`, `scatter`, `search`, `sparkles`, `star`, `sun`, `swap`, `table`, `tag`, `thermometer`, `trophy`, `truck`, `user`, `users`, `utensils`, `waves`, `wheat`, `wine`, `x`, `zap`.

## Themes

A board is light by default, so most pages don't need `theme`. These are the built-in themes:

| Theme | Look |
| --- | --- |
| `clean` | White, with a green accent. This is the default, and the right choice unless someone asked for another look. |
| `midnight` | Dark gray, with the colors of `clean`. Use it if someone asked for a dark page, or if the page around the board is always dark. |
| `paper` | Warm paper tones and a serif font. |
| `candy` | Yellow and pink, with thick outlines. |
| `swiss` | Black, white and red, with square corners. |

Keep one theme for all readers. The library doesn't react to a device in dark mode, and a page that switches themes with `prefers-color-scheme` shows some readers a look that its author never checked. If the page has its own background, give it the color of the board, such as `#ffffff` for `clean`.

To use another theme, set `theme` to its name, or customize one with an object:

```js
theme: { base: 'clean', accent: '#7c3aed', radius: 4, font: "'Inter', sans-serif" }
```

| Key | Description |
| --- | --- |
| `base` | The theme to start from. The other keys override it. |
| `page` | The page background. |
| `panel` | The card background. |
| `raised` | The background of buttons and empty bars. |
| `line` | The color of thin lines. |
| `ink` | The text color. |
| `muted` | The color of secondary text. |
| `accent` | The color of buttons, of marks without a color field, and of the border around a card with an active filter. |
| `onAccent` | The color of text on top of the accent color. |
| `accentSoft` | The background of icons and filter labels. Defaults to a light tint of the accent. |
| `palette` | The colors for unordered values, as a list. |
| `scale` | The colors for ordered values, as a list from first to last. |
| `other` | The color of the "Other" group. |
| `missing` | The color of rows without a value. Defaults to the color of "Other". |
| `land` | The color of countries on the map. |
| `font` | A CSS font family. Your page has to load the font. |
| `headingFont` | The font for titles. |
| `headingWeight` | The font weight of titles, from 400 to 900. |
| `radius` | The corner radius in pixels. |
| `border` | The width of the card border in pixels. |
| `topRule` | The width of the line at the top of a card in pixels. |
| `frame` | The color of the card border. |
| `shadow` | A CSS box shadow for cards. |
| `isDark` | Set to true for dark themes. |
| `label` | The name shown in the theme switcher. |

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
| `board.rows(limit)`                      | Returns a promise of the first filtered rows as objects, 100 by default. Pass `Infinity` for all of them.                                                             |
| `board.csv(limit)`                       | Returns a promise of the filtered rows as CSV, up to a million by default.                                                                                            |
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
| `fields`             | The fields a config has to provide: `{ field: { accepts: ['category'], isOptional: false } }`. `accepts` takes any of `number` (number), `date` (date), `ordered` (ordered category), `category` (category), `list` (list), `tree` (tree), `text` (text). Only the first two fields are counted. |
| `hasPairs`           | Set it to `true` to count which values of a list appear together. `items` then has one entry for each pair of values.                                                   |
| `options`            | The settings of the chart type: `{ radius: { type: 'number', default: 4 } }`.                                                                                           |
| `shared`             | The shared settings it supports, from `color`, `sum` and `average`: `['color']`.                                                                                        |
| `title`, `icon`      | The name and icon of the chart type.                                                                                                                                    |
| `width`, `height`    | The default width in columns, out of 12, and the default height in pixels.                                                                                              |
| `use`, `about`       | A description for developers, and the text that readers see behind the info button.                                                                                     |
| `heading`            | The default card title, such as `'{field}'`.                                                                                                                            |
| `Chart`              | A class that extends `Chart` or `RangeChart`, as an alternative to `draw`. Import both from `crossfilter-charts/charts`.                                                |

`draw` receives an object with these properties:

| Property              | Description                                                                                                                                                                             |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `element`             | An empty element for your chart. It is kept between draws.                                                                                                                              |
| `items`               | One item for each value, or for each pair of values if there are two fields. See the list of properties below.                                                                          |
| `fields`              | The names of the counted fields, for example to call `filter(fields[0], ['North'])`.                                                                                                    |
| `pick(item)`          | Filters by an item, or removes that filter if it is already set. `pick(null)` clears the chart's filter.                                                                                |
| `filter(name, value)` | Filters any field, like `board.filter`. Changes are applied once per frame, so you can call it while a slider is being dragged.                                                         |
| `tip(event, item)`    | Shows the tooltip for an item, or for an object of your own with a `name` and a `value`. It doesn't cover text inside the element that the listener is on. `tip(event, null)` hides it. |
| `state`               | An empty object that is kept between draws. Use it to store the chart instance of another library.                                                                                      |
| `isMoving`            | Whether to animate this change. It is `false` while the reader drags, because animations would lag behind, and for readers who prefer reduced motion.                                   |
| `width`, `height`     | The available space in pixels.                                                                                                                                                          |
| `theme`, `settings`   | The colors and fonts of the theme, and the values of your `options`.                                                                                                                    |
| `total`, `passing`    | The sum of all items, and the number of rows that match every filter.                                                                                                                   |
| `format(value)`       | Formats a value the way the built-in charts do.                                                                                                                                         |
| `rows(limit)`         | Returns a promise of the first filtered rows, 100 by default.                                                                                                                           |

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

If the chart already exists somewhere else on the page, connect it with `board.link`. The listener receives `items`, `fields`, `pick`, `filter`, `theme` and the other properties that `draw` receives, except for the ones that only matter inside a card, such as `element` and `tip`:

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
3. If the reader needs a value that isn't in the data, such as revenue, add a [calculated field](#data). If one date is the start or end of an incomplete week, that point looks like a drop, so set `step: 'month'` or leave out the incomplete week.
4. Choose `color` first. Pick a category with 2 to 6 values that matters to the reader, because every chart uses it.
5. Use 4 to 9 charts that each answer a different question, and end with a table. Don't show the same field twice.
6. Choose the chart type by field:
   - a date: `area`
   - a number: `histogram`
   - a category with up to 8 values: `donut`
   - a category with more values: `bars`
   - a list: `bars`, or `network` to show which values appear together
   - countries: `map`
   - a latitude and a longitude: `dotmap`
   - a tree: `treemap`
   - two numbers: `scatter`
   - three or more numbers: `parallel`
   - two categories: `sankey` or `mosaic`
   - a number for each category: `box`
7. Leave out `theme`, so that the board is light for every reader, also on a device in dark mode. Set it only if the user asked for another look, or if the page that you add the board to already has one.
8. Run the page and fix any error it shows. Then check `board.report()`. Every chart should have more than 0 marks.

This guide is also available as a text file at https://crossfilter-charts.infoicy.com/llms.txt. The JSON schema of the config is at https://crossfilter-charts.infoicy.com/schema.json. The package includes TypeScript types.
