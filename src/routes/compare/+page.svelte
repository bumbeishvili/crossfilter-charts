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

	let number = $state(1);

	const numbers = $derived([...d3.union(data.runs.map((run) => run.number))]);
	const pathOf = (prompt) => `/comparison/${prompt}-${number}.html`;

	function factsOf(prompt) {
		const run = data.runs.find((run) => run.prompt === prompt && run.number === number);
		return [
			['Time', `${Math.round(run.seconds / 60)} min`],
			['Cost', `$${run.dollars.toFixed(2)}`],
			['Code', `${run.lines.toLocaleString('en')} lines`],
			['Charts', `${run.charts} of ${run.kinds} kinds`]
		];
	}
</script>

<svelte:head>
	<title>A test with Claude: crossfilter-charts</title>
	<meta
		name="description"
		content="Claude made the same dashboard with and without crossfilter-charts, three times each. Try the pages side by side."
	/>
</svelte:head>

<div class="px-4 pt-6 sm:px-6">
	<div class="grid gap-x-5 gap-y-5 lg:grid-cols-2">
		<div class="max-w-[75ch]">
			<h1 class="text-2xl font-bold tracking-tight">Claude with and without the library</h1>
			<p class="mt-2 text-sm text-muted">
				Claude got the same task and the same data six times. In three of the runs, the prompt had
				two more lines, about this library.
			</p>
			<p class="mt-2 text-sm text-muted">
				All six pages work. With the library, Claude needed about half the time and half the money.
				The pages without it have more charts, but fewer kinds. The pages with the library need this
				website, because they load the library from it.
			</p>
		</div>
		<div>
			<h2 class="mb-2 text-sm font-semibold lg:mt-2">The task</h2>
			<p class="rounded-(--cfc-small-radius) bg-raised px-3.5 py-2.5 text-sm">{data.task}</p>
		</div>
	</div>

	<div class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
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
		<p class="text-sm text-muted">Click or drag on the charts of both pages.</p>
	</div>

	<!-- The parts of both sides line up. -->
	<div class="mt-4 grid grid-cols-1 gap-x-5 gap-y-10 lg:grid-cols-2">
		{#each SIDES as { prompt, title } (prompt)}
			{@const path = pathOf(prompt)}
			<section class="row-span-4 grid min-w-0 grid-cols-1 grid-rows-subgrid gap-y-3">
				<h2 class="text-xl font-bold tracking-tight">{title}</h2>
				<div>
					{#if prompt === 'library'}
						<p class="mb-2 text-sm text-muted">The prompt was the task and these two lines:</p>
						<Code code={data.lines} />
					{:else}
						<p class="text-sm text-muted">The prompt was only the task.</p>
					{/if}
				</div>
				<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 text-sm">
					<dl class="flex flex-wrap gap-x-6 gap-y-2">
						{#each factsOf(prompt) as [name, value] (name)}
							<div>
								<dt class="text-muted">{name}</dt>
								<dd class="font-semibold">{value}</dd>
							</div>
						{/each}
					</dl>
					<div class="flex gap-4">
						<a class="underline underline-offset-4 hover:text-accent" href={asset(path)}>
							Open the full page
						</a>
						<a
							class="underline underline-offset-4 hover:text-accent"
							href="{data.code}/blob/main/static{path}"
						>
							See the code
						</a>
					</div>
				</div>
				{#key path}
					<Preview src={asset(path)} title="{title}, run {number}" />
				{/key}
			</section>
		{/each}
	</div>

	<h2 class="mt-10 mb-2 text-xl font-bold tracking-tight">How the test was made</h2>
	<div class="grid max-w-[75ch] gap-2 text-sm text-muted">
		<p>
			The test was on 30 December 2026, with Claude Opus 5.6 in Claude Code. Each run was a new
			Claude in a folder with only the data. It had no notes or settings from us. All six runs were
			at the same time, on one computer.
		</p>
		<p>
			The pages are here as Claude made them. On each page, we clicked "E", "Ultra-processed" and
			"Milk". The counts in the other charts were the same as in the data file.
		</p>
		<p>
			The cost is the price that Claude Code reports. Three runs are few, so another test can give
			other numbers. We made the library and this test.
		</p>
	</div>
</div>
