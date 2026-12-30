# Contributing

```sh
npm install
npm run dev         # the site, on http://localhost:3002
npm test
npm run docs        # after a change to a chart type, a setting, a theme or a text in docs/
npm run size        # the size of the code for each chart type
npm run build:site  # static/crossfilter-charts.js and the site
```

The library is in `library/`, and the site in `src/`. The comment at the top of `library/types.js` explains how to add a chart type. The docs come from `docs/guide.md` and `docs/texts.js`.

`npm test` fails if the generated docs are old. It also fails if a chart type is larger than its limit in `test/size.test.js`.

Don't add a script named `build`, `prepare` or `install` to `package.json`. With such a script, each project that uses the library also installs 390 MB of development packages.

`node scripts/previews/record.js` records the animations of the README. It needs [Playwright](https://playwright.dev) and [img2webp](https://developers.google.com/speed/webp/docs/img2webp).

The page `/compare` shows a test with Claude. The scripts of the test are in `scripts/compare/`. Do not change the pages in `static/comparison/`, because they are the results.

## Counting

The library doesn't use [Crossfilter](https://github.com/crossfilter/crossfilter), but it counts in the same way. Each row stores which filters it fails. When a filter changes, the charts add or remove only the rows whose result changed. The code is in `library/data/store.js`.

In a test with a million rows and six charts, a step of a drag took 20 ms. Crossfilter took 55 ms with typed arrays, and 163 ms with its standard functions. The tests compare the counts of both.
