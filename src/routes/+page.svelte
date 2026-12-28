<script>
	import { onMount } from 'svelte';
	import { CHART_TYPES, loadStore } from 'crossfilter-charts';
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

	let store = $state.raw(null);
	let loaded = $state(0);
	let problem = $state('');

	onMount(async () => {
		try {
			[store] = await Promise.all([
				loadStore(FOODS, { fields: foodFields, onProgress: (share) => (loaded = share) }),
				addOwnTypes()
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
	<title>crossfilter-charts: linked charts for a million rows</title>
	<meta
		name="description"
		content="{gallery.length} chart types that filter each other, from one plain config, for up to millions of rows."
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
			{gallery.length} chart types for up to millions of rows, from one plain config. Here is each of
			them once, on 854,837 real foods. Press or drag on any chart and the others follow.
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
			{@const { title, use } = CHART_TYPES[chart.type]}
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
			<h2 id="own" class="scroll-mt-20 text-3xl font-bold tracking-tight">Add your own charts</h2>
			<p class="mt-2 max-w-[70ch] text-muted">
				<code>addChartType</code> takes a function that draws. The library counts, filters, checks
				the config and makes the card. The function can draw by hand or hand the numbers to another
				library. These {own.length} are not part of crossfilter-charts, and they filter all the others.
			</p>
		</div>
		{#each own as { chart, code } (chart.type)}
			{@const { title, use } = CHART_TYPES[chart.type]}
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
