<script>
	import { asset, resolve } from '$app/paths';
	import { page } from '$app/state';
	import ThemeSwitch from '$lib/ThemeSwitch.svelte';
	import '../app.css';

	let { data, children } = $props();

	const PAGES = [
		['/', 'Charts'],
		['/docs', 'Docs'],
		['/compare', 'AI test']
	];

	const GITHUB_MARK =
		'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12';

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

<header class="mx-auto flex max-w-[1500px] items-start gap-4 px-4 pt-4 sm:px-6">
	<div class="flex min-h-10 flex-1 flex-wrap items-center gap-x-6 gap-y-2">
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
			<a
				class="rounded-(--cfc-pill) px-3 py-1 text-sm hover:bg-raised"
				href={asset('/llms.txt')}
				title="The docs as one text file, for AI tools"
			>
				llms.txt
			</a>
		</nav>
		<div class="sm:ml-auto"><ThemeSwitch /></div>
	</div>
	<a
		class="flex-none rounded-full hover:text-accent"
		href={data.code}
		aria-label="The code on GitHub"
		title="The code on GitHub"
	>
		<svg class="size-10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d={GITHUB_MARK} />
		</svg>
	</a>
</header>

<main class="mx-auto max-w-[1500px]">{@render children()}</main>

<footer class="mx-auto max-w-[1500px] px-4 pt-6 pb-10 text-sm text-muted sm:px-6">
	The library is free, under the
	<a class="underline" href="{data.code}/blob/main/LICENSE">{data.license} license</a>. The food
	data is from
	<a class="underline" href="https://openfoodfacts.org">Open Food Facts</a>, under the
	<a class="underline" href="https://opendatacommons.org/licenses/odbl/1-0/">
		Open Database License
	</a>. Volunteers enter it, so some values are wrong. The earthquake data is from the
	<a class="underline" href="https://earthquake.usgs.gov/fdsnws/event/1/">
		U.S. Geological Survey
	</a>.
</footer>
