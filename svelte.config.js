import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://kit.svelte.dev/docs/integrations#preprocessors
	// for more information about preprocessors
	kit: {
		adapter: adapter(),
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
