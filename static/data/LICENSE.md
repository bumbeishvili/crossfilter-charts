# License of the demo data

The code of the library has an MIT license, see `LICENSE` in the repository. The data files in this folder have their own licenses.

## Foods

All files with `foods` in their name contain data from [Open Food Facts](https://openfoodfacts.org), © Open Food Facts contributors.

The database is made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Any rights in individual contents of the database are licensed under the [Database Contents License 1.0](https://opendatacommons.org/licenses/dbcl/1-0/).

These files are an adapted version of that database, under the same Open Database License. `scripts/pack-foods.js` made them from the export of all products:

- They have the 1,282,505 products with a Nutri-Score, and 16 of the columns.
- Impossible values are empty, such as 2,000 g of sugar in 100 g.
- The `foods-sample` files have 20,002 of these products. `scripts/pack-sample.js` chose them evenly.
- `foods.csv` in the folder `comparison` has 50,000 of these products. `scripts/compare/make-csv.js` chose them evenly.
- Some groups, labels and countries appear under several names, as in the export.

## Earthquakes

`earthquakes.cfc` and `earthquakes-place.cfc` contain 87,864 earthquakes of magnitude 5 or more, from 1973 to 2025. They come from the catalog of the [U.S. Geological Survey](https://earthquake.usgs.gov/fdsnws/event/1/), which is in the public domain. `scripts/pack-earthquakes.js` made the files.
