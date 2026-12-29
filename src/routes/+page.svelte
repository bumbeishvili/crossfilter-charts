<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { loadStore } from 'crossfilter-charts';
	import Code from '$lib/Code.svelte';
	import { calm, nextFrame, watchVisitor } from '$lib/calm.js';
	import CopyButton from '$lib/CopyButton.svelte';
	import Stage from '$lib/Stage.svelte';
	import {
		EARTHQUAKES,
		EARTHQUAKE_COUNT,
		FOODS,
		FOODS_SAMPLE,
		FOOD_COUNT,
		HEIGHTS,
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

	const INSTALL = `npm install ${data.repository}`;
	const AI_PROMPT = `Build it with crossfilter-charts.
Read ${data.site}/llms.txt first.`;
	const SPANS = {
		4: 'lg:col-span-4',
		6: 'lg:col-span-6',
		8: 'lg:col-span-8',
		12: 'lg:col-span-12'
	};
	/** The number of places with charts of the foods: the bar at the top, the gallery and the custom charts. */
	const PLACE_COUNT = 1 + gallery.length + own.length;
	/** The time that the last charts of all foods need to draw, before they replace the charts of the sample. */
	const DRAWING_MS = 1500;
	/** The fields that the charts sort, for a median or for the table. Sorting is slow, so it is a separate step. */
	const SORTED = ['kcal', 'sugar', 'added'];

	const formatCount = (count) => count.toLocaleString('en');
	const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

	/** The stores of the foods: first the sample, then for a moment both, then all foods. */
	let stores = $state.raw([]);
	/** The number of places with charts, and the number of those that also have charts of all foods behind them. */
	let filled = $state(0);
	let doubled = $state(0);
	let earthquakes = $state.raw([]);
	let problem = $state('');
	/** The boards with the bar at the top: of the sample, then of all foods. Each one has the filters of its charts. */
	const bars = [];

	const isSample = $derived(stores[0] && stores[0].count < FOOD_COUNT);

	onMount(() => {
		showCharts();
		return watchVisitor();
	});

	async function showCharts() {
		try {
			await showSample();
			await showEarthquakes();
			await showAllFoods();
		} catch (error) {
			problem = error.message;
			throw error;
		}
	}

	/** Creates the charts of the sample, one per frame, so that the visitor can scroll at the same time. */
	async function showSample() {
		const [sample] = await Promise.all([
			loadStore(asset(FOODS_SAMPLE), { fields: foodFields }),
			// Each section has a separate board. Without this, it would load its chart after the page is drawn.
			import('crossfilter-charts/charts')
		]);
		stores = [sample];
		for (filled = 1; filled <= gallery.length; filled++) await nextFrame();
		await addOwnTypes();
		for (; filled < PLACE_COUNT; filled++) await nextFrame();
	}

	/**
	 * Replaces the sample with all foods, and keeps the filters. Each step can take a tenth of a second. It waits
	 * until the visitor doesn't scroll, type or move the pointer. The new charts are behind the charts of the sample.
	 */
	async function showAllFoods() {
		const [sample] = stores;
		const all = await loadStore(asset(FOODS), { fields: foodFields, pause: calm });
		for (const name of SORTED) {
			all.order(name);
			await calm();
		}
		stores = [sample, all];
		for (doubled = 1; doubled < PLACE_COUNT; doubled++) await calm();
		await wait(DRAWING_MS);
		await calm();
		const [bar, barOfAll] = bars;
		if (!barOfAll) return; // the visitor has left the page
		copyFilters(bar, barOfAll);
		stores = [all];
		// The browser console can try the board: board.filter('grade', ['A']).
		window.board = barOfAll;
	}

	async function showEarthquakes() {
		earthquakes = [await loadStore(asset(EARTHQUAKES), { pause: calm })];
	}

	/** Sets the filters that changed since the second board was created. */
	function copyFilters(from, to) {
		const filters = from.filters();
		const old = to.filters();
		Object.keys({ ...old, ...filters })
			.filter((name) => JSON.stringify(old[name]) !== JSON.stringify(filters[name]))
			.map((name) => to.filter(name, filters[name] ?? null));
	}

	/** The stores of a place, from 0 for the bar to PLACE_COUNT - 1. */
	const storesOf = (place) => stores.slice(0, (place < filled) + (place < doubled));

	const barConfig = (store) => ({
		...shared,
		data: store,
		charts: [],
		hasSpeed: true,
		filters: bars[0]?.filters()
	});
	const configFor = (chart) => (store) => ({
		...shared,
		data: store,
		charts: [chart],
		hasBar: false
	});
	const dotMapConfig = (store) => ({ data: store, rows: dotMap.rows, charts: [dotMap.chart] });
</script>

<svelte:head>
	<title>crossfilter-charts: JavaScript charts that filter each other</title>
	<meta
		name="description"
		content="A JavaScript library with {TYPE_COUNT} linked chart types. Click or drag on a chart to filter all the others. It works with more than a million rows in the browser."
	/>
	<!-- The sample loads together with the code, so that the charts appear sooner. -->
	<link rel="preload" as="fetch" crossorigin="anonymous" href={asset(FOODS_SAMPLE)} />
</svelte:head>

<section
	class="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-4 pt-6 pb-4 text-sm text-muted sm:px-6"
>
	<div class="min-w-0">
		<h1 class="text-2xl font-bold tracking-tight text-ink">Charts that filter each other</h1>
		<p class="mt-1">
			A JavaScript library with {TYPE_COUNT} chart types. Click or drag on a chart to filter all the others.
		</p>
		<p>
			{#if isSample}
				This page shows a sample of {formatCount(stores[0].count)} foods. All {formatCount(
					FOOD_COUNT
				)} are loading.
			{:else}
				This page shows {formatCount(FOOD_COUNT)} foods from Open Food Facts.
			{/if}
		</p>
	</div>
	<div class="flex max-w-full min-w-0 flex-wrap items-center gap-2 text-ink">
		<Code class="max-w-full" code={INSTALL} />
		<CopyButton text={AI_PROMPT} label="Copy a prompt for AI tools" class="bg-raised px-3.5 py-3" />
	</div>
</section>

{#if problem}
	<p class="px-4 pb-4 sm:px-6" role="alert">{problem}</p>
{/if}

<div class="sticky top-0 z-40">
	<Stage
		stores={storesOf(0)}
		configOf={barConfig}
		onready={(bar) => bars.push(bar)}
		frame="h-[78px] border-b sm:h-[53px]"
	/>
</div>
<div class="grid gap-x-5 gap-y-10 px-4 pt-6 sm:px-6 lg:grid-cols-12">
	{#each gallery as { chart, span }, i (chart.type)}
		{@const { title, use } = data.texts[chart.type]}
		<!-- The titles, charts and code of sections next to each other line up. -->
		<section
			id={chart.type}
			class="row-span-3 grid min-w-0 scroll-mt-20 grid-cols-1 grid-rows-subgrid gap-y-3 {SPANS[
				span
			]}"
		>
			{@render heading(title, use)}
			<Stage stores={storesOf(1 + i)} configOf={configFor(chart)} heights={HEIGHTS[chart.type]} />
			<Code class="self-start" code={asCode(chart)} />
		</section>
	{/each}
	<section
		id={dotMap.chart.type}
		class="grid min-w-0 scroll-mt-20 grid-cols-1 gap-x-5 gap-y-4 lg:col-span-12 lg:grid-cols-[1fr_2fr]"
	>
		<div class="flex min-w-0 flex-col gap-3">
			{@render heading(data.texts.dotmap.title, data.texts.dotmap.use)}
			<p class="max-w-[90ch] text-sm text-muted">
				The foods have no coordinates, so this map shows {formatCount(EARTHQUAKE_COUNT)} earthquakes.
				They are from 1973 to 2025, with a magnitude of 5 or more. Filters on this map do not change the
				other charts.
			</p>
			<Code code={asCode(dotMap.chart)} />
		</div>
		<Stage stores={earthquakes} configOf={dotMapConfig} heights={HEIGHTS[dotMap.chart.type]} />
	</section>
	<div class="lg:col-span-12">
		<h2 id="own" class="scroll-mt-20 text-3xl font-bold tracking-tight">Custom charts</h2>
		<p class="mt-2 max-w-[70ch] text-muted">
			With <code>addChartType</code>, you can draw your own chart or use a chart from another
			library. It filters the other charts, and they filter it. The library does not include these {own.length}
			examples, but you can copy their code here.
		</p>
	</div>
	{#each own as { title, use, chart, code }, i (chart.type)}
		<section id={chart.type} class="grid min-w-0 scroll-mt-20 grid-cols-1 gap-4 lg:col-span-12">
			{@render heading(title, use)}
			<div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
				<Code {code} isFilling />
				<Stage
					stores={storesOf(1 + gallery.length + i)}
					configOf={configFor(chart)}
					heights={HEIGHTS[chart.type]}
				/>
			</div>
		</section>
	{/each}
</div>

{#snippet heading(title, use)}
	<div>
		<h2 class="text-xl font-bold tracking-tight">{title}</h2>
		<p class="mt-0.5 max-w-[90ch] text-sm text-muted">{use}</p>
	</div>
{/snippet}
