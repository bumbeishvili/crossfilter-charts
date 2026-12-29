# Licence of the demo data

`foods.cfc`, `foods-name.cfc`, `foods-code.cfc` and the three `foods-sample` files hold data from [Open Food Facts](https://openfoodfacts.org), © Open Food Facts contributors.

The database is made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Any rights in individual contents of the database are licensed under the [Database Contents License 1.0](https://opendatacommons.org/licenses/dbcl/1-0/).

These files are an adapted version of that database, and are offered under the same Open Database License. They were made by `scripts/pack-foods.js` from the export of all products:

- only products with a Nutri-Score, 1,282,505 of them, and 16 of the columns
- values that cannot be true, such as 2,000 g of sugar in 100 g, are left empty
- the `foods-sample` files have 20,002 of these products, chosen evenly by `scripts/pack-sample.js`
- the many forms of names for the same group, label or country are not merged beyond what the export does

`earthquakes.cfc` and `earthquakes-place.cfc` hold 87,864 earthquakes of magnitude 5 or more, from 1973 to 2025. They come from the catalog of the [U.S. Geological Survey](https://earthquake.usgs.gov/fdsnws/event/1/), which is in the public domain, and were made by `scripts/pack-earthquakes.js`.

The code of the library is not covered by these licences. It has an MIT license, see `LICENSE` in the repository.
