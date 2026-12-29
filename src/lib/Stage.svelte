<script>
	// A board for each store, in the same place. Readers see the board of the first store. The next one is behind it,
	// already drawn. It becomes visible when the first store is removed.
	// Until the first board is ready, an empty frame keeps the place free. `heights` has its height in pixels, on a phone
	// and on a wider page. `frame` can set the height with a class instead.
	import Board from './Board.svelte';

	let {
		stores,
		configOf,
		onready = () => {},
		heights = [],
		frame = 'min-h-(--phone) sm:min-h-(--wide) rounded-(--cfc-radius) border'
	} = $props();

	let isReady = $state(false);
	const [phone, wide] = $derived(heights.map((height) => `${height}px`));

	function start(board) {
		isReady = true;
		onready(board);
	}
</script>

<div class="grid min-w-0 grid-cols-1 *:col-start-1 *:row-start-1">
	{#if !isReady}
		<div class="border-line bg-panel {frame}" style:--phone={phone} style:--wide={wide}></div>
	{/if}
	{#each stores as store, i (store)}
		{@const isHidden = i > 0 || !isReady}
		<div class="grid min-w-0" class:opacity-0={isHidden} inert={isHidden}>
			<Board config={configOf(store)} onready={start} />
		</div>
	{/each}
</div>
