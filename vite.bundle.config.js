import { defineConfig } from 'vite';

/** The library with all it needs in one file, for pages without a bundler: static/crossfilter-charts.js. */
export default defineConfig({
	publicDir: false,
	build: {
		outDir: 'static',
		emptyOutDir: false,
		target: 'es2022',
		lib: { entry: 'library/index.js', formats: ['es'], fileName: () => 'crossfilter-charts.js' }
	}
});
