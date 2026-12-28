<script>
	import { onMount, untrack } from 'svelte';
	import { crossfilterCharts } from 'crossfilter-charts';
	import { look } from './look.svelte.js';

	// Creates a board from a config, with the theme of the site. `onready` receives the board.
	let { config, onready = () => {} } = $props();

	let box;
	let board = $state.raw(null);

	onMount(() => {
		const theme = $state.snapshot(look.theme);
		const started = crossfilterCharts(box, { ...config, theme }).then((made) => {
			board = made;
			onready(made);
			return made;
		});
		return () => started.then((made) => made.destroy());
	});

	$effect(() => {
		const theme = $state.snapshot(look.theme);
		untrack(() => board)?.theme(theme);
	});
</script>

<div class="grid min-w-0 grid-cols-1" bind:this={box}></div>
