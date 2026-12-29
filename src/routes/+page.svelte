<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { loadStore } from 'crossfilter-charts';
	import Board from '$lib/Board.svelte';
	import Code from '$lib/Code.svelte';
	import {
		EARTHQUAKES,
		EARTHQUAKE_COUNT,
		FOODS,
		FOOD_COUNT,
		TYPE_COUNT,
		addOwnTypes,
		asCode,
		dotMap,
		foodFields,
		gallery,
		own,
		shared
	} from '$lib/gallery.js';

	let { data } = $props();

	const EXAMPLE = `import { crossfilterCharts } from 'crossfilter-charts';

crossfilterCharts('#app', {
  data: 'foods.csv',
  charts: [
    { type: 'donut', field: 'grade' },
    { type: 'histogram', field: 'sugar' },
    { type: 'table' }
  ]
});`;
	const AI_PROMPT = `Build it with crossfilter-charts.
Read ${data.site}/llms.txt first.`;
	const SPANS = {
		4: 'lg:col-span-4',
		6: 'lg:col-span-6',
		8: 'lg:col-span-8',
		12: 'lg:col-span-12'
	};

	const formatCount = (count) => count.toLocaleString('en');

	let store = $state.raw(null);
	let earthquakes = $state.raw(null);
	let loaded = $state(0);
	let problem = $state('');

	onMount(async () => {
		try {
			[store, earthquakes] = await Promise.all([
				loadStore(asset(FOODS), { fields: foodFields, onProgress: (share) => (loaded = share) }),
				loadStore(asset(EARTHQUAKES)),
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
	const dotMapConfig = $derived({
		data: earthquakes,
		rows: dotMap.rows,
		charts: [dotMap.chart]
	});
	/** The browser console can try the board: board.filter('grade', ['A']). */
	const expose = (board) => (window.board = board);
</script>

<svelte:head>
	<title>crossfilter-charts: linked charts for JavaScript dashboards</title>
	<meta
		name="description"
		content="A JavaScript library with {TYPE_COUNT} linked chart types. Click or drag on one chart to filter all the others, with datasets of a million rows or more."
	/>
</svelte:head>

<section
	class="grid items-center gap-x-12 gap-y-6 px-4 pt-10 pb-8 sm:px-6 lg:grid-cols-[1fr_33rem]"
>
	<div class="min-w-0">
		<h1 class="max-w-[18ch] text-4xl font-bold tracking-tight text-balance sm:text-5xl">
			Charts that filter each other
		</h1>
		<p class="mt-4 max-w-[52ch] text-lg text-muted">
			A JavaScript library with {TYPE_COUNT} chart types, set up with one config object. Click or drag
			on any chart below to filter the others. The demo uses {formatCount(FOOD_COUNT)} products from Open
			Food Facts.
		</p>
		<p class="mt-5 mb-1.5 text-sm font-semibold">Paste this into your AI tool</p>
		<Code class="max-w-xl" code={AI_PROMPT} />
	</div>
	<Code code={EXAMPLE} />
</section>

{#if problem}
	<p class="px-4 py-10 sm:px-6" role="alert">{problem}</p>
{:else if !store}
	<div class="px-4 py-16 sm:px-6" role="status">
		<p>Loading {formatCount(FOOD_COUNT)} foods…</p>
		<div class="mt-3 h-1.5 w-72 max-w-full overflow-hidden rounded-full bg-raised">
			<div class="h-full bg-accent" style:width="{loaded * 100}%"></div>
		</div>
		<!-- Search engines and AI tools read the page before the data loads. -->
		<h2 class="mt-10 text-xl font-bold tracking-tight">{TYPE_COUNT} chart types</h2>
		<ul class="mt-3 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
			{#each Object.values(data.texts) as { title, use } (title)}
				<li><b class="font-semibold">{title}</b> <span class="block text-muted">{use}</span></li>
			{/each}
		</ul>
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
		<section
			id={dotMap.chart.type}
			class="grid min-w-0 scroll-mt-20 grid-cols-1 gap-x-5 gap-y-4 lg:col-span-12 lg:grid-cols-[1fr_2fr]"
		>
			<div class="flex min-w-0 flex-col gap-3">
				{@render heading(data.texts.dotmap.title, data.texts.dotmap.use)}
				<p class="max-w-[90ch] text-sm text-muted">
					The foods have no coordinates, so this chart has its own dataset and filters:
					{formatCount(EARTHQUAKE_COUNT)} earthquakes of magnitude 5 or more, from 1973 to 2025.
				</p>
				<Code code={asCode(dotMap.chart)} />
			</div>
			<Board config={dotMapConfig} />
		</section>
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
