<script>
	import { onMount, untrack } from 'svelte';
	import { crossfilterCharts } from 'crossfilter-charts';
	import { look } from './look.svelte.js';

	// A board from a config, in the theme of the site. `onready` gets the board, to steer it from code.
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
