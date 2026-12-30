<script>
	import * as d3 from 'd3';
	import { asset } from '$app/paths';
	import Code from '$lib/Code.svelte';
	import Preview from '$lib/Preview.svelte';

	let { data } = $props();

	const SIDES = [
		{ prompt: 'default', title: 'Without the library' },
		{ prompt: 'library', title: 'With the library' }
	];
	const LINK = 'underline underline-offset-4 hover:text-accent';

	let number = $state(1);

	const numbers = $derived([...d3.union(data.runs.map((run) => run.number))]);

	/** The result of a prompt in the selected run, with the path of its page. */
	const resultOf = (prompt) => ({
		...data.runs.find((run) => run.prompt === prompt && run.number === number),
		path: `/comparison/${prompt}-${number}.html`
	});
</script>

<svelte:head>
	<title>A test with Claude: crossfilter-charts</title>
	<meta
		name="description"
		content="Claude made the same dashboard with and without crossfilter-charts, three times each. Try the pages side by side."
	/>
</svelte:head>

<div class="px-4 pt-4 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
		<h1 class="text-2xl font-bold tracking-tight">Claude with and without the library</h1>
		<div class="flex gap-1" role="group" aria-label="Run">
			{#each numbers as value (value)}
				<button
					class="rounded-(--cfc-pill) px-3 py-1 text-sm hover:bg-raised aria-pressed:bg-raised aria-pressed:font-semibold"
					aria-pressed={value === number}
					onclick={() => (number = value)}
				>
					Run {value}
				</button>
			{/each}
		</div>
	</div>

	<div class="mt-4 grid grid-cols-1 gap-x-5 gap-y-10 lg:grid-cols-2">
		{#each SIDES as { prompt, title } (prompt)}
			{@const { path, seconds, dollars, lines, charts, kinds } = resultOf(prompt)}
			<section class="grid min-w-0 grid-cols-1 content-start gap-y-3">
				<div class="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
					<h2 class="text-xl font-bold tracking-tight">{title}</h2>
					<span>{Math.round(seconds / 60)} min</span>
					<span>${dollars.toFixed(2)}</span>
					<span>{charts} charts of {kinds} kinds</span>
					<a class={LINK} href="{data.code}/blob/main/static{path}">
						{lines.toLocaleString('en')} lines of code
					</a>
					<a class="{LINK} sm:ml-auto" href={asset(path)}>Full page</a>
				</div>
				{#key path}
					<Preview src={asset(path)} title="{title}, run {number}" />
				{/key}
			</section>
		{/each}
	</div>

	<div class="mt-8 grid grid-cols-1 gap-x-5 gap-y-6 text-sm lg:grid-cols-2">
		<section class="min-w-0">
			<h2 class="mb-2 font-semibold">The prompt</h2>
			<p class="rounded-(--cfc-small-radius) bg-raised px-3.5 py-2.5">{data.task}</p>
			<h2 class="mt-4 mb-2 font-semibold">Two more lines for the library</h2>
			<Code code={data.lines} />
		</section>
		<section>
			<h2 class="mb-2 font-semibold">The test</h2>
			<p class="max-w-[75ch] text-muted">
				Claude Opus 5.6 got each prompt three times, on 30 December 2026. It had only the data, and
				no notes from us. This is the last of several tests. In the earlier ones, the pages with the
				library had no protein chart, or had it far down the page. We changed our guide after each
				of those tests. We clicked on the same food group on all six pages, and the counts were
				right. Three runs are few, so another test can give other numbers. We made the library and
				this test.
			</p>
		</section>
	</div>
</div>
