# Licence of the demo data

`foods.cfc`, `foods-name.cfc` and `foods-code.cfc` hold data from [Open Food Facts](https://openfoodfacts.org), © Open Food Facts contributors.

The database is made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Any rights in individual contents of the database are licensed under the [Database Contents License 1.0](https://opendatacommons.org/licenses/dbcl/1-0/).

These files are an adapted version of that database, and are offered under the same Open Database License. They were made by `scripts/pack-foods.js` from the export of all products:

- only products with a Nutri-Score, 854,837 of them, and 16 of the columns
- values that cannot be true, such as 2,000 g of sugar in 100 g, are left empty
- the many forms of names for the same group, label or country are not merged beyond what the export does

The code of the library is not covered by this licence.
