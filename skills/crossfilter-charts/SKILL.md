---
name: crossfilter-charts
description: Build a dashboard, data explorer or interactive report in JavaScript where the charts filter each other (cross-filtering, linked charts, brushing). It reads CSV, JSON or rows, works with millions of rows and needs no backend. Use it when the user wants several charts of the same data on one page, asks to click or drag on a chart to filter the rest, or wants to replace dc.js, Crossfilter or a Tableau-style page. It has 25 chart types, such as maps, treemap, sankey, scatter, heatmap and table. Custom charts and charts from other libraries can use the same filters.
license: MIT
---

# crossfilter-charts

crossfilter-charts is a JavaScript library for dashboards where every chart filters the others. You list the charts in one config object. The library loads the data and draws the charts. When a filter changes, it updates all of them. It works with a million rows or more. It needs no framework and no CSS file.

## When to use it

Use it when one page shows several charts of the same rows. A click or a drag on one chart then filters the others. Other names for this are cross-filtering, linked charts, and brushing and linking. The library can also replace dc.js and Crossfilter on a page that uses both.

It fits these cases:

- The data is one table that the browser can load. It can be a CSV, TSV or JSON file, or objects in your page. I tested it with up to two million rows.
- You have no server that can answer queries. The library counts the rows in the browser.
- You want a finished look without design work. The charts come with tooltips, legends, animations and five themes. They work with a mouse, a finger and a keyboard.
- The library must be free, also in a commercial project. It has an MIT license.

Choose something else in these cases:

| You need                                                                  | Better choice                                                                                      |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| One chart that filters nothing                                            | A library for single charts, such as Chart.js or Observable Plot                                   |
| More rows than a browser can load, or rows that some readers must not see | A tool that queries a database, such as Mosaic or Apache Superset                                  |
| New rows while the page is open                                           | A library for live data. You can't add rows to a board, so you would have to create it again       |
| A map with streets or cities                                              | MapLibre. You can connect it to the filters with `board.link`: see [Custom charts](#custom-charts) |

## Quick start

Save this as an HTML file next to your data. Open it through a web server:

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

The page downloads only the code that your config needs. Each chart type is in a file of its own. A bundler splits the code in the same way.

`crossfilterCharts(element, config)` takes an element or a CSS selector. It returns a promise of the board, the object that controls the charts. In React, Vue or Svelte, call it when the component mounts. Call `board.destroy()` when the component unmounts.

## Config

| Setting | Type | Description |
| --- | --- | --- |
| `data` | data | An array of row objects, an object of column arrays, or the URL of a CSV, TSV, JSON or packed file. |
| `fields` | object | Changes the detected field types: { price: "number" }. A field with false is left out. |
| `charts` | array | The charts, in order. Without it, the board chooses charts for your data. |
| `color` | field | The category that sets the colors of all charts. |
| `title` | string | The page title. |
| `subtitle` | string | A line of text below the title. Most pages do not need it. |
| `rows` | string | What the rows are, in the plural: "orders". |
| `theme` | theme | The default is the light theme "clean". You can set one of clean, midnight, paper, candy, swiss, or an object that changes one: { base: "paper", accent: "#00f" }. |
| `themes` | boolean | Shows buttons for the themes. |
| `filters` | object | The filters at the start: { grade: ["A"], kcal: [100, 300] }. |
| `hasBar` | boolean | Shows the bar with the number of rows and the active filters. Set it to false for charts inside an existing page. |
| `hasSpeed` | boolean | Shows how long the last filter took. |

If you don't know the data yet, leave out `charts`. The board then chooses charts for the fields that it finds.

## Data

`data` can be any of these:

- the URL of a CSV, TSV or JSON file
- the URL of a [packed file](#large-datasets)
- an array of row objects: `[{ region: 'North', price: 12 }, …]`
- an object of column arrays: `{ region: ['North', …], price: [12, …] }`
- a store from `loadStore(data, { fields })`, which several boards can share

The library looks at a sample of each column to detect its type:

| Type       | When the library uses it                                                                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `number`   | All values are numbers.                                                                                              |
| `date`     | All values are `Date` objects, or look like `2024-05-31` or `2024-05-31T18:00`.                                      |
| `category` | The column has text that repeats.                                                                                    |
| `list`     | Cells have several values, as an array or as text with `\|` or `;` between them.                                     |
| `text`     | Most values are different, such as names. Only tables and tooltips show them.                                        |
| `tree`     | Several columns form a hierarchy, such as country and city. The library never detects a tree: define it in `fields`. |

Use `fields` to change a type, or to add details such as labels and units. A string sets only the type. `false` leaves the column out:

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
| `type` | all | The field type. Set it if the detected type is wrong. One of `number`, `date`, `category`, `list`, `text`, `tree`. |
| `label` | all | The name that readers see. |
| `from` | all | The column with the data, if its name is different. Or a function that calculates the value: `(row) => row.price * row.quantity`. |
| `order` | category | The values in order: `["low", "mid", "high"]`. Charts sort and color them in this order. |
| `labels` | category, list | The names that readers see for the values: `{ de: "Germany" }`. |
| `colors` | category, tree | The color of each value, as an object or as a list in the order of the values. |
| `icons` | tree, category | The icon of each value. Bars, donuts and treemaps show it. |
| `separator` | list | The character between the items. The library detects `\|` and `;`. Otherwise it uses a comma. |
| `levels` | tree | The columns of the hierarchy, from the top level down: `["continent", "country", "city"]`. |
| `bins` | number | The approximate number of bins, or a list of their edges. |
| `scale` | number | The scale of the bins. By default, a number gets a log scale if its largest values are far above the median. One of `linear`, `log`. |
| `domain` | number | The minimum and the maximum of the axis. The first and the last bin also count the values outside. |
| `prefix` | number | Text before the number, such as `"$"`. |
| `suffix` | number | Text after the number, such as `" kg"`. |
| `format` | number | A d3-format specifier, such as `",.2f"`. |
| `step` | date | The length of each step of time. By default, it depends on the first and the last date. One of `hour`, `6 hours`, `day`, `week`, `month`, `quarter`, `year`. |
| `link` | text | Makes the text in the table a link. `"https://example.com/{id}"` gets the `id` field of the row, and `"{value}"` gets the text. |

A field can also be calculated from other columns. Set `from` to a function:

```js
fields: {
	revenue: { from: (row) => row.price * row.quantity, prefix: '$' },
	delivery_days: { from: (row) => (row.delivered - row.ordered) / 86_400_000 },
	is_large: { from: (row) => row.quantity >= 100 }
}
```

In `row`, numbers are numbers and dates are `Date` objects, also with a CSV file. Empty cells are `undefined`. If the result is empty, `NaN` or infinite, the row has no value. A function can also read the calculated fields that come before its own.

Some fields give you extra fields:

- A date has `date.hour`, `date.weekday`, `date.month` and `date.year`. These are ordered categories. `date.day` is the same date in steps of one day.
- A tree has one field for each level. `place.1` is the top level.
- A number has `price.fine`, which is the same number in 10,000 steps. A dot map filters by `latitude.fine` and `longitude.fine`, so readers can select a small area.

Charts show a time without a time zone as it is written. They convert a time with a time zone to UTC.

The axis of a number ends where 99.5% of the values are. Without this limit, a few very large values would flatten the chart. The last bin also counts the larger values. Its label has a plus sign, such as "22+". Set `domain` or `bins` to show the full range.

## Charts

A chart is an object with a `type`, the fields to show and any settings:

```js
{ type: 'histogram', field: 'price' }
```

### Number: `number`

Shows one number for the filtered rows: a count, sum, average, median, minimum or maximum.

```js
{ type: 'number', field: 'kcal', show: 'median' }
```

- `field` (a number, optional): The field to measure. Without it, the chart counts rows.
- `show`: The number to show. One of `count`, `sum`, `average`, `median`, `min`, `max`. Default: `'count'`.
- Shared settings: `color`.

### Donut: `donut`

Shows how a category splits into parts. Use it for up to eight values.

```js
{ type: 'donut', field: 'grade' }
```

- `field` (a category): Each value becomes a slice.
- `limit`: The most slices to show. "Other" has the remaining values. Default: `8`.
- `hasLegend`: Shows the names and values next to the chart. Default: `true`.
- Shared settings: `sum`.

### Parliament: `parliament`

Shows the shares of a category as seats in a half circle, like an election result.

```js
{ type: 'parliament', field: 'grade' }
```

- `field` (a category): Each value becomes a group of seats.
- `seats`: The number of seats. Every seat is the same share of the rows. Default: `200`.
- `limit`: The most groups to show. "Other" has the remaining values. Default: `8`.
- `hasLegend`: Shows the names and values next to the chart. Default: `true`.
- Shared settings: `sum`.

### Bars: `bars`

Ranks the values of a category or list. With more than 10 values, readers get a search box. It works with thousands of values.

```js
{ type: 'bars', field: 'brand' }
```

- `field` (a category or a list): Each value becomes a row.
- `limit`: The most rows to show. By default, the chart shows all of up to 10 values. With more values, it shows as many as fit.
- `search`: Shows a search box. By default, it appears if the field has more than 10 values.
- Shared settings: `color`, `sum`, `average`.

### Stacked columns: `columns`

Compares the values of a category or list as columns, split by color. If there are many values or long names, use bars.

```js
{ type: 'columns', field: 'allergens', color: 'grade' }
```

- `field` (a category or a list): Each value becomes a column.
- `share`: Makes every column 100% high, so that readers can compare shares. Default: `false`.
- `isGrouped`: Places the colors next to each other. By default, they are on top of each other. Default: `false`.
- `limit`: The most columns to show. A narrow chart shows fewer. Default: `12`.
- Shared settings: `color`, `sum`, `average`.

### Histogram: `histogram`

Shows how many rows have each value of a number, a date or an ordered category.

```js
{ type: 'histogram', field: 'sugar' }
```

- `field` (a number, a date or an ordered category): The x axis.
- Shared settings: `color`, `sum`, `average`.

### Area: `area`

Shows how totals change over time or along a number, split by color.

```js
{ type: 'area', field: 'added' }
```

- `field` (a number, a date or an ordered category): The x axis, usually a date.
- `share`: Makes every point 100% high, so that the colors show shares. Default: `false`.
- `log`: Starts with a log scale, which makes low points visible next to high ones. The "Log scale" button turns it on and off. Default: `false`.
- Shared settings: `color`, `sum`, `average`.

### Stream: `stream`

Shows how the mix of a category changes over time or along a number. Readers see the shape well, but not the exact values.

```js
{ type: 'stream', field: 'kcal', color: 'kind' }
```

- `field` (a number, a date or an ordered category): The x axis, usually a date.
- Shared settings: `color`, `sum`. This chart needs `color`, on the chart or on the board.

### Lines: `lines`

Compares the values of a category over time or along a number, with a line for each value.

```js
{ type: 'lines', field: 'sugar', color: 'grade', share: true }
```

- `field` (a number, a date or an ordered category): The x axis, usually a date.
- `share`: Shows each value as a share of the total at that point. Default: `false`.
- Shared settings: `color`, `sum`. This chart needs `color`, on the chart or on the board.

### Ridgeline: `ridgeline`

Compares the distribution of a number between categories, with a small hill for each one.

```js
{ type: 'ridgeline', x: 'kcal', y: 'kind.1' }
```

- `x` (a number, a date or an ordered category): The x axis.
- `y` (a category or a list): Each value becomes a ridge, which is one of the hills.
- `limit`: The most ridges to show. Default: `10`.

### Box plot: `box`

Compares the median and the range of a number between categories. A box covers the middle 50% of the rows. The thin lines at its sides cover 90%.

```js
{ type: 'box', x: 'sugar', y: 'grade' }
```

- `x` (a number): The number to compare.
- `y` (a category or a list): Each value becomes a box.
- `limit`: The most boxes to show. Default: `10`.

### Heatmap: `heatmap`

Shows which combinations of two fields have the most rows. It can also show the average of a third field.

```js
{ type: 'heatmap', x: 'fat', y: 'sugar' }
```

- `x` (a number, a date, a category or a list): The columns.
- `y` (a number, a date, a category or a list): The rows.
- `limit`: The most columns and the most rows to show for a field without an order. Default: `14`.
- Shared settings: `sum`, `average`.

### Calendar: `calendar`

Shows a square for each day. Use it to find unusual days and to compare weekdays.

```js
{ type: 'calendar', field: 'added' }
```

- `field` (a date): The date.
- `years`: The number of years to show. The last one is the last year in the data. Default: `3`.
- Shared settings: `sum`, `average`.

### Radial: `radial`

Shows values that repeat in a cycle, such as hours, weekdays or months.

```js
{ type: 'radial', field: 'added.month' }
```

- `field` (an ordered category): For example, `added.hour`.
- Shared settings: `color`, `sum`.

### Treemap: `treemap`

Shows a hierarchy as boxes inside boxes, with up to three levels.

```js
{ type: 'treemap', field: 'kind' }
```

- `field` (a tree or a category): A tree. A category works too, and has one level.
- `levels`: The number of levels to show. Default: `3`.
- `limit`: The most boxes inside each box. "Other" has the remaining values. Default: `12`.
- Shared settings: `color`, `sum`.

### Sunburst: `sunburst`

Shows a hierarchy as rings, with the main groups on the inside.

```js
{ type: 'sunburst', field: 'kind' }
```

- `field` (a tree or a category): Each level becomes a ring.
- `levels`: The number of rings to show. Default: `2`.
- `limit`: The most segments around each segment. "Other" has the remaining values. Default: `10`.
- Shared settings: `sum`.

### Bubbles: `pack`

Shows the most common values of a category or list as bubbles. If readers need exact values, use bars.

```js
{ type: 'pack', field: 'labels' }
```

- `field` (a category or a list): Each value becomes a bubble.
- `limit`: The most bubbles to show. Default: `40`.
- Shared settings: `color`, `sum`.

### Network: `network`

Shows which values of a list appear together, as circles with lines between them.

```js
{ type: 'network', field: 'labels' }
```

- `field` (a list): Each value of the list becomes a circle.
- `links`: The number of lines for each value. They go to the values that it appears with most often. Default: `3`.
- `limit`: The most circles to show. Default: `30`.
- Shared settings: `color`.

### World map: `map`

Shows countries on a map. It knows their English names and two-letter codes.

```js
{ type: 'map', field: 'countries' }
```

- `field` (a category or a list): The country names or codes.
- `show`: Use bubbles for amounts, and fill for averages. One of `bubbles`, `fill`. Default: `'bubbles'`.
- `hasZoom`: Shows zoom buttons, and lets readers zoom with two fingers and drag the map. Default: `true`.
- Shared settings: `color`, `sum`, `average`.

### Dot map: `dotmap`

Shows places on a map, with a dot for each row. A large dataset shows an even sample of its rows. Zoom in to see more of them.

```js
{ type: 'dotmap', latitude: 'latitude', longitude: 'longitude' }
```

- `latitude` (a number): The degrees north, from -90 to 90.
- `longitude` (a number): The degrees east, from -180 to 180.
- `limit`: The most dots to show. Default: `20000`.
- `name`: The field for the title of the tooltip. By default, the first text field.
- Shared settings: `color`.

### Flow: `sankey`

Shows how many rows two categories share, as bands between their values.

```js
{ type: 'sankey', from: 'kind.1', to: 'grade' }
```

- `from` (a category): The left side.
- `to` (a category): The right side.
- `limit`: The most values on each side. "Other" has the remaining values. Default: `9`.
- Shared settings: `sum`.

### Mosaic: `mosaic`

Compares shares in groups of different sizes. A wider column has more rows.

```js
{ type: 'mosaic', x: 'kind.1', y: 'grade' }
```

- `x` (a category): Each value becomes a column.
- `y` (a category): The category that splits each column.
- `limit`: The most columns to show. "Other" has the remaining values. Default: `10`.
- Shared settings: `sum`.

### Scatter: `scatter`

Compares two numbers, with a dot for each row. A large dataset shows an even sample of its rows.

```js
{ type: 'scatter', x: 'fat', y: 'kcal' }
```

- `x` (a number): The x axis.
- `y` (a number): The y axis.
- `limit`: The most dots to show. Default: `20000`.
- `name`: The field for the title of the tooltip. By default, the first text field.
- Shared settings: `color`.

### Parallel coordinates: `parallel`

Compares several numbers. Each number has an axis, and each row is a line across all of them. A large dataset shows an even sample of its rows.

```js
{ type: 'parallel', fields: ['kcal', 'fat', 'sugar', 'protein'] }
```

- `fields`: The axes, from left to right: numbers, dates or ordered categories. By default, the first six numbers.
- `limit`: The most lines to show. Default: `1500`.
- `name`: The field for the title of the tooltip. By default, the first text field.
- Shared settings: `color`.

### Table: `table`

Lists the filtered rows. Readers can sort by a column, click a value to filter by it, and save the rows as CSV.

```js
{ type: 'table', columns: ['name', 'grade', 'brand', 'kcal', 'countries'], sort: '-added' }
```

- `columns`: The columns to show, in order. By default, all fields.
- `sort`: The field to sort by. A minus sign sorts from high to low, as in "-price".

Several chart types share these settings. Each type above lists the ones that it supports:

| Setting | Type | Description |
| --- | --- | --- |
| `color` | field | The category that sets the colors. Set it on the board for all charts. On one chart, null turns the colors off. |
| `sum` | field | Adds up this number field. By default, the chart counts rows. |
| `average` | field | Shows the average of this number field. By default, the chart counts rows. |

These settings work on every chart:

| Setting | Type | Description |
| --- | --- | --- |
| `title` | string | The title of the card. By default, it comes from the labels of the fields. |
| `about` | string | The text behind the info button. Every chart type has a default. |
| `icon` | icon | The icon next to the title. |
| `width` | number | The width of the card in columns, out of 12. By default, cards stretch to fill each row. |
| `height` | number | The minimum height of the chart, in pixels. |

Available icons: `activity`, `alert`, `apple`, `area`, `bars`, `beef`, `boxes`, `briefcase`, `building`, `calendar`, `candy`, `car`, `cart`, `check`, `clock`, `columns`, `cookie`, `croissant`, `donut`, `drink`, `drop`, `factory`, `film`, `fish`, `flame`, `flow`, `gauge`, `globe`, `grid`, `hash`, `heart`, `home`, `info`, `layout`, `leaf`, `line`, `list`, `map`, `milk`, `minus`, `money`, `mountain`, `music`, `package`, `palette`, `percent`, `pin`, `pizza`, `plane`, `plus`, `popcorn`, `range`, `salad`, `save`, `scatter`, `search`, `sparkles`, `star`, `sun`, `swap`, `table`, `tag`, `thermometer`, `trophy`, `truck`, `user`, `users`, `utensils`, `waves`, `wheat`, `wine`, `x`, `zap`.

## Themes

A board is light by default, so most pages don't need `theme`. These themes are built in:

| Theme | Look |
| --- | --- |
| `clean` | White, with green buttons. This is the default. Use it unless someone asked for another look. |
| `midnight` | Dark gray, with the colors of `clean`. Use it if someone asked for a dark page, or if your page is always dark. |
| `paper` | The colors of paper, with a serif font. |
| `candy` | Yellow and pink, with thick outlines. |
| `swiss` | Black, white and red, with square corners. |

Keep one theme for all readers. The library ignores the dark mode of a device. If your page follows `prefers-color-scheme`, some readers see a look that you didn't check. If your page has a background, use the color of the board, such as `#ffffff` for `clean`.

To use another theme, set `theme` to its name. To change a theme, set `theme` to an object:

```js
theme: { base: 'clean', accent: '#7c3aed', radius: 4, font: "'Inter', sans-serif" }
```

| Key | Description |
| --- | --- |
| `base` | The theme to start from. The other keys change it. |
| `page` | The background of the page. |
| `panel` | The background of the cards. |
| `raised` | The background of buttons and empty bars. |
| `line` | The color of thin lines. |
| `ink` | The text color. |
| `muted` | The color of secondary text. |
| `accent` | The color of buttons, of charts without a color field, and of the border of a card with a filter. |
| `onAccent` | The color of text on top of the accent color. |
| `accentSoft` | The background of icons and filter labels. By default, a light shade of the accent. |
| `palette` | The colors for values without an order, as a list. |
| `scale` | The colors for values with an order, as a list from first to last. |
| `other` | The color of the "Other" group. |
| `missing` | The color of rows without a value. By default, the color of "Other". |
| `land` | The color of countries on the map. |
| `font` | A CSS font family. Your page has to load the font. |
| `headingFont` | The font for titles. |
| `headingWeight` | The font weight of titles, from 400 to 900. |
| `radius` | The radius of the corners in pixels. |
| `border` | The width of the border of a card in pixels. |
| `topRule` | The width of the line at the top of a card in pixels. |
| `frame` | The color of the border of a card. |
| `shadow` | The CSS box shadow of a card. |
| `isDark` | Set it to true for a dark theme. |
| `label` | The name on the button of the theme. |

`board.theme(theme)` changes the theme later. The library doesn't load web fonts. If your page doesn't load them, the browser uses a system font.

## JavaScript API

```js
const board = await crossfilterCharts('#app', config);
board.filter('region', ['North']).filter('price', [10, 50]);
```

| Method                                   | Description                                                                                                                                                          |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `board.filter(name, value)`              | Filters a field. The list below shows the values. `null` clears the filter.                                                                                          |
| `board.filterRows(name, test)`           | Filters rows with your own function, such as `(get) => get('price') > 10`. `name` is the label of the filter. `null` as the test clears it. Returns a promise.       |
| `board.filters()`                        | Returns the active filters. `config.filters` accepts the same format, so you can store them in a URL.                                                                |
| `board.clear()`                          | Clears all filters.                                                                                                                                                  |
| `board.rows(limit)`                      | Returns a promise of the first filtered rows as objects, 100 by default. Pass `Infinity` for all of them.                                                            |
| `board.csv(limit)`                       | Returns a promise of the filtered rows as CSV, up to a million by default.                                                                                           |
| `board.onChange(listener)`               | Calls the listener when a filter changes. Returns a function that removes the listener.                                                                              |
| `board.link(fields, listener, settings)` | Connects a chart that is outside the board. See [Custom charts](#custom-charts).                                                                                     |
| `board.theme(theme)`                     | Changes the theme.                                                                                                                                                   |
| `board.report()`                         | Returns the state of the board as plain data. It has the row counts, the filters and the fields. For each chart, it has the title, the size and the number of marks. |
| `board.destroy()`                        | Removes the board from the page.                                                                                                                                     |

The value for `board.filter` depends on the type of the field:

- For a number or a date, pass `[from, to]`. Use `null` for an open end. The library rounds the range to the nearest bins.
- For a category, a list or a tree, pass a list of values. Rows with any of them match.
- For a list, you can also pass `{ all: ['milk', 'gluten'] }`. Only rows with all of these values match.

`board.filterRows` can filter text, which has no chart. This search box filters by name:

```js
search.oninput = () => {
	const text = search.value.toLowerCase();
	const hasText = (get) => (get('name') ?? '').toLowerCase().includes(text);
	board.filterRows('Name', text ? hasText : null);
};
```

Boards with the same store have the same filters, in any place on the page:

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

Use `addChartType` to add your own chart type. You write a function that draws the chart, with or without another chart library. The library counts and filters the rows. It also checks the config and makes the card.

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

| Key                  | Description                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `draw(context)`      | Draws the chart. It runs again when a filter, the size or the theme changes.                                                                                              |
| `destroy({ state })` | Runs when the chart is removed.                                                                                                                                           |
| `fields`             | The fields that a config has to name: `{ field: { accepts: ['category'], isOptional: false } }`. `accepts` takes any of `number` (number), `date` (date), `ordered` (ordered category), `category` (category), `list` (list), `tree` (tree), `text` (text). Only the first two fields are counted. |
| `hasPairs`           | `true` counts which values of a list appear together. `items` then has one entry for each pair of values.                                                                 |
| `options`            | The settings of the chart type: `{ radius: { type: 'number', default: 4 } }`.                                                                                             |
| `shared`             | The shared settings that it supports, from `color`, `sum` and `average`: `['color']`.                                                                                     |
| `title`, `icon`      | The name and the icon of the chart type.                                                                                                                                  |
| `width`, `height`    | The default width in columns, out of 12, and the default height in pixels.                                                                                                |
| `use`, `about`       | A description for developers, and the text behind the info button. In `about`, `{rows}` becomes the name of the rows, and `{field}` the label of the field.               |
| `heading`            | The default card title, such as `'{field}'`.                                                                                                                              |
| `Chart`              | A class that extends `Chart` or `RangeChart`. Use it in place of `draw`. Import both from `crossfilter-charts/charts`.                                                    |

`draw` receives an object with these properties:

| Property              | Description                                                                                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `element`             | An element for your chart. It is empty at first, and stays the same between draws.                                                                                    |
| `items`               | One item for each value. With two fields, one item for each pair of values. The list below shows the properties of an item.                                           |
| `fields`              | The names of the counted fields. Use them to call `filter(fields[0], ['North'])`.                                                                                     |
| `pick(item)`          | Filters by an item, or removes that filter if it is already set. `pick(null)` clears the filter of the chart.                                                         |
| `filter(name, value)` | Filters any field, like `board.filter`. It runs once per frame, so you can call it while a reader drags a slider.                                                     |
| `tip(event, item)`    | Shows the tooltip for an item, or for an object with a `name` and a `value`. It doesn't cover text in the element that has the listener. `tip(event, null)` hides it. |
| `state`               | An empty object that is kept between draws. Store the chart of another library in it.                                                                                 |
| `isMoving`            | Whether to animate this change. It is `false` during a drag, because an animation would be late. It is also `false` for readers who prefer reduced motion.            |
| `width`, `height`     | The available space in pixels.                                                                                                                                        |
| `theme`, `settings`   | The colors and fonts of the theme, and the values of your `options`.                                                                                                  |
| `total`, `passing`    | The sum of all items, and the number of rows that match every filter.                                                                                                 |
| `format(value)`       | Formats a value in the same way as the built-in charts.                                                                                                               |
| `rows(limit)`         | Returns a promise of the first filtered rows, 100 by default.                                                                                                         |

Each item has these properties:

- `name`, `value`, `count` and `color`.
- `share`: the item's part of the total, from 0 to 1.
- `isOn`: `false` if the chart's own filter excludes the item.
- `parts`: the value split by the color field.
- `from` and `to`, for numbers and dates.
- `names`, for pairs of values.
- `level` and `parent`, for trees.

To draw your own map, import two functions from `crossfilter-charts/map`. `allCountries()` returns the country shapes as GeoJSON. `placeOf('France')` returns `{ point, shape }`.

To use a chart from another library, create it once and keep it in `state`:

```js
draw({ element, items, pick, state }) {
	state.chart ??= new OtherChart(element, { onClick: (index) => state.pick(index) });
	state.pick = (index) => pick(items[index]);
	state.chart.update(items.map(({ value }) => value));
}
```

If the chart is already somewhere else on the page, connect it with `board.link`. The listener receives the same properties as `draw`, such as `items`, `pick` and `filter`. It doesn't receive the ones that only a card has, such as `element` and `tip`:

```js
const link = board.link('region', ({ items }) => myChart.setData(items));
myChart.on('click', (index) => link.filter('region', ['North']));
```

The link has the methods `pick`, `filter` and `stop`. The third argument is optional and accepts `color`, `sum`, `average` and `limit`. To count pairs of values, pass two fields: `board.link(['region', 'product'], …)`.

## Large datasets

A CSV file with a million rows takes a few seconds to download and read. A packed file opens much faster, because the browser doesn't have to parse text. Create one with Node.js:

```js
import { writeFileSync } from 'node:fs';
import { loadStore, packStore } from 'crossfilter-charts';

const store = await loadStore(rows, { fields });
const files = await packStore(store, { name: 'orders', later: ['name'] });
files.map(({ name, bytes }) => writeFileSync(`static/${name}`, bytes));
```

Then set `data` to `'/orders.cfc'`. The text fields in `later` get separate files, which load after the charts appear.

These limits apply:

- Up to 31 fields can have a filter at the same time.
- A chart that is out of view updates when the reader scrolls to it.
- A scatter chart draws an even sample of 20,000 rows by default.

## Errors

If the config has a mistake, `crossfilterCharts` throws an error. The page shows it. The message says where the mistake is and suggests a fix:

```
charts[0].field is "prise", which is not a field. Did you mean "price"?
```

To check a config without drawing it, call `await checkConfig(config, store)`. It returns the same messages as a list.

## Instructions for AI tools

1. Look at the first rows of the data before you choose charts. If you can't, leave out `charts` and read the names and types from `board.report().fields`.
2. Set `rows` to what one row is, in the plural. Give fields labels and units: `price: { label: 'Price', prefix: '$' }`.
3. If the data has no field for what the reader needs, such as revenue, [calculate one](#data).
4. Check if the first or the last date is in an incomplete week. That point looks like a drop. Set `step: 'month'`, or leave out the incomplete week.
5. Choose `color` before the charts, because every chart uses it. Pick a category with 2 to 6 values that matters to the reader.
6. Plan the page before you think about this library. Write down the fields that a reader looks for, the groups they belong to, and the charts and controls that show them. Then build that plan. The library changes how you make the charts, and the page still shows everything in your plan.
7. Give each field that a reader may look for a chart of its own. In a list of houses, the price, the area and the age each get a `histogram`. Leave out only fields such as ids and links. If the page gets long, make the cards smaller and keep the charts. End with a table.
8. Start with the charts of single fields, and put the numbers near the top. The charts that show how fields relate go below them, because they are large. A reader then finds each field without a long scroll. Put the charts of one group next to each other. `width: 3` and `height: 150` fit four histograms in a row. A card needs at least 3 of the 12 columns. Set the same `height` for all charts in a row, because the tallest one sets the height of the row.
9. Choose the chart type by field:
   - a date: `area`
   - a number: `histogram`
   - a category with up to 8 values: `donut` or `bars`
   - a category with more values: `bars`
   - a list: `bars`, or `network` to show which values appear together
   - countries: `map`
   - a latitude and a longitude: `dotmap`
   - a tree: `treemap`

   These charts show how fields relate. Add them below the charts of single fields:
   - two numbers: `scatter` or `heatmap`
   - three or more numbers: `parallel`
   - two categories: `sankey` or `mosaic`
   - a number for each category: `box`

10. If your plan has a part that the library doesn't have, make that part yourself and connect it. A search box for names calls [`board.filterRows`](#javascript-api). A chart of another kind is a [custom chart](#custom-charts).
11. Leave out `theme`. The board is then light for every reader, also on a device in dark mode. Set it if the user asked for another look, or if your page already has one.
12. Keep texts to a minimum, because the charts are the main thing. Set a short `title` and leave out `subtitle`. Add no text about how to click or drag. If the data needs a credit, put it in one line below the charts. Set `about` only if the default text is wrong for your data.
13. Run the page and fix each error that it shows. Then check `board.report()`. Every chart should have more than 0 marks.

This guide is also a text file at https://crossfilter-charts.infoicy.com/llms.txt. The JSON schema of the config is at https://crossfilter-charts.infoicy.com/schema.json. The package includes TypeScript types.
