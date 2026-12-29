import adapterAuto from '@sveltejs/adapter-auto';
import adapterStatic from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * The folder that the site is in, such as `/crossfilter-charts` on GitHub Pages. If it is set, the build is a folder
 * of plain files, `build/`. Vercel serves the site from the root of its own domain and doesn't need it.
 */
const { BASE_PATH = '' } = process.env;

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://kit.svelte.dev/docs/integrations#preprocessors
	// for more information about preprocessors
	kit: {
		adapter: BASE_PATH ? adapterStatic() : adapterAuto(),
		paths: { base: BASE_PATH },
		// The site uses the library by its public names, as other projects do.
		alias: {
			'crossfilter-charts/charts': 'library/charts.js',
			'crossfilter-charts/map': 'library/map.js',
			'crossfilter-charts': 'library/index.js'
		}
	},
	preprocess: vitePreprocess()
};

export default config;
