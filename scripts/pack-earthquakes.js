/**
 * Creates the demo data of the dot map, static/data/earthquakes*.cfc, from the catalog of the U.S. Geological Survey.
 * One download has up to 20,000 earthquakes, so you need several files, for example one for every four years:
 *
 *   curl -o 1973.csv 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=csv&minmagnitude=5&eventtype=earthquake&orderby=time-asc&starttime=1973-01-01&endtime=1977-01-01'
 *   node scripts/pack-earthquakes.js 1973.csv 1977.csv …
 *
 * The data is in the public domain: see static/data/LICENSE.md.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as d3 from 'd3';
import { storeOfColumns } from '../library/data/load.js';
import { packStore } from '../library/data/pack.js';

/** The three classes that seismologists use: shallow, intermediate and deep, each with its largest depth in km. */
const DEPTHS = [
	['Under 70 km', 70],
	['70–300 km', 300],
	['Over 300 km', Infinity]
];

const numberOf = (text, digits) => (text === '' ? null : +(+text).toFixed(digits));

const rows = d3.sort(
	process.argv.slice(2).flatMap((path) => d3.csvParse(readFileSync(path, 'utf8'))),
	({ time }) => time
);
const earthquakes = [...d3.group(rows, ({ id }) => id).values()].map(([row]) => {
	const depth = numberOf(row.depth, 0);
	return {
		place: row.place || null,
		time: new Date(Math.floor(new Date(row.time) / 3_600_000) * 3_600_000),
		magnitude: numberOf(row.mag, 1),
		depth,
		depth_class: depth === null ? null : DEPTHS.find(([, most]) => depth < most)[0],
		latitude: numberOf(row.latitude, 2),
		longitude: numberOf(row.longitude, 2)
	};
});

const fields = {
	place: { type: 'text', label: 'Place' },
	time: { type: 'date', label: 'Date' },
	magnitude: { type: 'number', label: 'Magnitude' },
	depth: { type: 'number', label: 'Exact depth', suffix: ' km' },
	depth_class: { type: 'category', label: 'Depth', order: DEPTHS.map(([name]) => name) },
	latitude: { type: 'number', label: 'Latitude', suffix: '°' },
	longitude: { type: 'number', label: 'Longitude', suffix: '°' }
};
const columns = Object.fromEntries(
	Object.keys(fields).map((name) => [name, earthquakes.map((row) => row[name])])
);
const store = await storeOfColumns(columns, fields);
const files = await packStore(store, { name: 'earthquakes', later: ['place'] });
files.map(({ name, bytes }) => writeFileSync(`static/data/${name}`, bytes));

console.log(store.count, 'earthquakes');
console.log(
	files.map(({ name, bytes }) => `${name} ${(bytes.length / 1e3).toFixed(0)} KB`).join('\n')
);
[...store.fields.values()].map(({ name, size }) => console.log(name, size));
