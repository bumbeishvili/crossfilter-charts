<script>
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ThemeSwitch from '$lib/ThemeSwitch.svelte';
	import '../app.css';

	let { children } = $props();

	const PAGES = [
		['/', 'Charts'],
		['/docs', 'Docs']
	];
</script>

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
	</nav>
	<div class="sm:ml-auto"><ThemeSwitch /></div>
</header>

<main class="mx-auto max-w-[1500px]">{@render children()}</main>

<footer class="mx-auto max-w-[1500px] px-4 pt-6 pb-10 text-sm text-muted sm:px-6">
	The food data comes from
	<a class="underline" href="https://openfoodfacts.org">Open Food Facts</a>, under the
	<a class="underline" href="https://opendatacommons.org/licenses/odbl/1-0/">
		Open Database License
	</a>. Volunteers enter it by hand, so some values are wrong. The earthquakes come from the
	<a class="underline" href="https://earthquake.usgs.gov/fdsnws/event/1/">
		U.S. Geological Survey
	</a>.
</footer>
