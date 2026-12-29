<script>
	import { asset, resolve } from '$app/paths';
	import { page } from '$app/state';
	import ThemeSwitch from '$lib/ThemeSwitch.svelte';
	import '../app.css';

	let { data, children } = $props();

	const PAGES = [
		['/', 'Charts'],
		['/docs', 'Docs']
	];

	/** What the site is about, in the form that search engines read. */
	const FACTS = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'SoftwareSourceCode',
		name: 'crossfilter-charts',
		description: data.description,
		url: data.site,
		codeRepository: data.code,
		programmingLanguage: 'JavaScript',
		license: `${data.code}/blob/main/LICENSE`
	});
</script>

<svelte:head>
	<!-- GitHub Pages has a copy of the site. This is the main address. -->
	<link rel="canonical" href="{data.site}{page.route.id}" />
	<meta property="og:title" content="crossfilter-charts" />
	<meta property="og:description" content={data.description} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="{data.site}{page.route.id}" />
	<meta property="og:image" content="{data.site}/preview.png" />
	<meta name="twitter:card" content="summary_large_image" />
	<link rel="alternate" type="text/markdown" href="{data.site}/llms.txt" title="Docs as text" />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- the text comes from package.json -->
	{@html `<script type="application/ld+json">${FACTS}</` + 'script>'}
</svelte:head>

<header
	class="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-2 px-4 pt-4 sm:px-6"
>
	<a href={resolve('/')} class="text-lg font-bold tracking-tight">crossfilter-charts</a>
	<nav class="flex gap-1" aria-label="Pages">
		{#each PAGES as [path, title] (path)}
			<a
				class="rounded-(--cfc-pill) px-3 py-1 text-sm hover:bg-raised aria-[current]:font-semibold aria-[current]:underline aria-[current]:underline-offset-4"
				aria-current={page.route.id === path ? 'page' : undefined}
				href={resolve(path)}
			>
				{title}
			</a>
		{/each}
		<a class="rounded-(--cfc-pill) px-3 py-1 text-sm hover:bg-raised" href={data.code}>GitHub</a>
		<a
			class="rounded-(--cfc-pill) px-3 py-1 text-sm hover:bg-raised"
			href={asset('/llms.txt')}
			title="The docs as one text file, for AI tools"
		>
			llms.txt
		</a>
	</nav>
	<div class="sm:ml-auto"><ThemeSwitch /></div>
</header>

<main class="mx-auto max-w-[1500px]">{@render children()}</main>

<footer class="mx-auto max-w-[1500px] px-4 pt-6 pb-10 text-sm text-muted sm:px-6">
	The library is free to use, under the
	<a class="underline" href="{data.code}/blob/main/LICENSE">{data.license} license</a>. The food
	data comes from
	<a class="underline" href="https://openfoodfacts.org">Open Food Facts</a>, under the
	<a class="underline" href="https://opendatacommons.org/licenses/odbl/1-0/">
		Open Database License
	</a>. Volunteers enter it by hand, so some values are wrong. The earthquakes come from the
	<a class="underline" href="https://earthquake.usgs.gov/fdsnws/event/1/">
		U.S. Geological Survey
	</a>.
</footer>
