<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { loadStore } from 'crossfilter-charts';
	import Board from '$lib/Board.svelte';
	import Code from '$lib/Code.svelte';
	import { FOODS, addOwnTypes, asCode, foodFields, gallery, own, shared } from '$lib/gallery.js';

	const EXAMPLE = `import { crossfilterCharts } from 'crossfilter-charts';

crossfilterCharts('#app', {
  data: 'foods.csv',
  charts: [
    { type: 'donut', field: 'grade' },
    { type: 'histogram', field: 'sugar' },
    { type: 'table' }
  ]
});`;
	const SPANS = {
		4: 'lg:col-span-4',
		6: 'lg:col-span-6',
		8: 'lg:col-span-8',
		12: 'lg:col-span-12'
	};

	let { data } = $props();

	let store = $state.raw(null);
	let loaded = $state(0);
	let problem = $state('');

	onMount(async () => {
		try {
			[store] = await Promise.all([
				loadStore(asset(FOODS), { fields: foodFields, onProgress: (share) => (loaded = share) }),
				addOwnTypes(),
				// Each section has a board of its own, which would load its chart after the page is drawn.
				import('crossfilter-charts/charts')
			]);
		} catch (error) {
			problem = error.message;
			throw error;
		}
	});

	const barConfig = $derived({ ...shared, data: store, charts: [], hasSpeed: true });
	const configFor = (chart) => ({ ...shared, data: store, charts: [chart], hasBar: false });
	/** The browser console can try the board: board.filter('grade', ['A']). */
	const expose = (board) => (window.board = board);
</script>

<svelte:head>
	<title>crossfilter-charts: linked charts for JavaScript dashboards</title>
	<meta
		name="description"
		content="A JavaScript library with {gallery.length} linked chart types. Click or drag on one chart to filter all the others, with datasets of a million rows or more."
	/>
</svelte:head>

<section
	class="grid items-center gap-x-12 gap-y-6 px-4 pt-10 pb-8 sm:px-6 lg:grid-cols-[1fr_33rem]"
>
	<div>
		<h1 class="max-w-[18ch] text-4xl font-bold tracking-tight text-balance sm:text-5xl">
			Charts that filter each other
		</h1>
		<p class="mt-4 max-w-[52ch] text-lg text-muted">
			A JavaScript library with {gallery.length} chart types, set up with one config object. Click or
			drag on any chart below to filter the others. The demo uses 854,837 products from Open Food Facts.
		</p>
	</div>
	<Code code={EXAMPLE} />
</section>

{#if problem}
	<p class="px-4 py-10 sm:px-6" role="alert">{problem}</p>
{:else if !store}
	<div class="px-4 py-16 sm:px-6" role="status">
		<p>Loading 854,837 foods…</p>
		<div class="mt-3 h-1.5 w-72 max-w-full overflow-hidden rounded-full bg-raised">
			<div class="h-full bg-accent" style:width="{loaded * 100}%"></div>
		</div>
	</div>
{:else}
	<div class="sticky top-0 z-40"><Board config={barConfig} onready={expose} /></div>
	<div class="grid gap-x-5 gap-y-10 px-4 pt-8 sm:px-6 lg:grid-cols-12">
		{#each gallery as { chart, span } (chart.type)}
			{@const { title, use } = data.texts[chart.type]}
			<section
				id={chart.type}
				class="grid min-w-0 scroll-mt-20 grid-cols-1 grid-rows-[auto_1fr] gap-4 {SPANS[span]}"
			>
				<div class="flex min-w-0 flex-col gap-3">
					{@render heading(title, use)}
					<Code class="mt-auto" code={asCode(chart)} />
				</div>
				<Board config={configFor(chart)} />
			</section>
		{/each}
		<div class="lg:col-span-12">
			<h2 id="own" class="scroll-mt-20 text-3xl font-bold tracking-tight">Custom charts</h2>
			<p class="mt-2 max-w-[70ch] text-muted">
				With <code>addChartType</code> you can draw a chart yourself or use one from another
				library, and it filters together with the built-in charts. The {own.length} examples below are
				not part of the library. Their full code is next to them.
			</p>
		</div>
		{#each own as { title, use, chart, code } (chart.type)}
			<section id={chart.type} class="grid min-w-0 scroll-mt-20 grid-cols-1 gap-4 lg:col-span-12">
				{@render heading(title, use)}
				<div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
					<Code {code} isFilling />
					<Board config={configFor(chart)} />
				</div>
			</section>
		{/each}
	</div>
{/if}

{#snippet heading(title, use)}
	<div>
		<h2 class="text-xl font-bold tracking-tight">{title}</h2>
		<p class="mt-0.5 max-w-[90ch] text-sm text-muted">{use}</p>
	</div>
{/snippet}
