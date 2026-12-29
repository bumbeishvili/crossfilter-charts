import { readdirSync, unlinkSync } from 'node:fs';
import { defineConfig } from 'vite';

const FOLDER = 'crossfilter-charts';
const OTHERS = ['charts', 'map']; // can be imported as `crossfilter-charts/charts.js` and `…/map.js`

/**
 * The library for pages without a bundler: `static/crossfilter-charts.js`, and a folder next to it. The folder
 * has the parts that the library loads when a config needs them.
 */
export default defineConfig({
	publicDir: false,
	base: './',
	plugins: [
		{
			// D3 makes some functions by calling another one: `var cardinal = (function custom(tension) {…})(0)`.
			// Rollup keeps such a call even if no code uses the result, unless it is marked as pure.
			name: 'drop-unused-d3',
			transform: (code, id) =>
				/\/d3-[a-z]+\/dist\//.test(id)
					? { code: code.replace(/^(var \w+ = )(?=\(function )/gm, '$1/*#__PURE__*/'), map: null }
					: null
		},
		{
			// The name of a part changes with its content. The parts of an older build would stay.
			name: 'remove-old-parts',
			writeBundle({ dir }, bundle) {
				readdirSync(`${dir}/${FOLDER}`)
					.filter((name) => !bundle[`${FOLDER}/${name}`])
					.map((name) => unlinkSync(`${dir}/${FOLDER}/${name}`));
			}
		},
		{
			name: 'other-entries',
			buildStart() {
				// These files come after the main one, so they import what they share from it. Without
				// `implicitlyLoadedAfterOneOf`, Rollup would split the main file into more downloads.
				OTHERS.map((name) =>
					this.emitFile({
						type: 'chunk',
						id: `library/${name}.js`,
						fileName: `${FOLDER}/${name}.js`,
						implicitlyLoadedAfterOneOf: ['library/index.js'],
						preserveSignature: 'strict'
					})
				);
			}
		}
	],
	build: {
		outDir: 'static',
		emptyOutDir: false,
		target: 'es2022',
		rollupOptions: {
			input: 'library/index.js',
			preserveEntrySignatures: 'allow-extension',
			output: {
				entryFileNames: `${FOLDER}.js`,
				chunkFileNames: `${FOLDER}/[name]-[hash].js`
			}
		}
	}
});
