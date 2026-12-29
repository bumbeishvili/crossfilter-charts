/**
 * Lists how much code a page downloads for each chart type, compressed with gzip. Every number includes the main file.
 *
 *   npm run size
 */
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import * as d3 from 'd3';
import { build } from 'vite';

const MAIN = 'crossfilter-charts.js';

/** Builds the library without saving it. Returns the bytes for each type: { donut: 49900, … , all }. */
export async function sizes() {
	const { output } = await build({
		configFile: 'vite.bundle.config.js',
		logLevel: 'error',
		build: { write: false }
	});
	const files = new Map(output.map((file) => [file.fileName, file]));
	const withImports = (name) => [name, ...files.get(name).imports.flatMap(withImports)];
	const bytesOf = (names) =>
		d3.sum(
			new Set([MAIN, ...names].flatMap(withImports)),
			(name) => gzipSync(files.get(name).code).length
		);

	const started = output.filter(({ facadeModuleId }) => facadeModuleId);
	const fileOfType = await Promise.all(
		started.map(async ({ fileName, facadeModuleId }) => {
			const { types = {} } = await import(pathToFileURL(facadeModuleId).href);
			return Object.keys(types).map((type) => [type, fileName]);
		})
	);
	const pairs = fileOfType.flat();
	return {
		...Object.fromEntries(pairs.map(([type, name]) => [type, bytesOf([name])])),
		all: bytesOf(pairs.map(([, name]) => name))
	};
}

if (import.meta.filename === process.argv[1])
	Object.entries(await sizes())
		.sort(([, a], [, b]) => a - b)
		.map(([type, bytes]) => console.log(type.padEnd(12), `${(bytes / 1000).toFixed(1)} KB`));
