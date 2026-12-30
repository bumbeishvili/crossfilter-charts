<script>
	// Shows a whole web page in a frame that visitors can use.
	// On a wide screen, the page is laid out for a computer, and the frame makes it smaller. On a phone, it is laid out
	// for the phone.
	let { src, title } = $props();

	const COMPUTER_WIDTH = 1180;
	const PHONE_WIDTH = 480;

	let width = $state(0);
	const scale = $derived(width > PHONE_WIDTH ? width / COMPUTER_WIDTH : 1);
	const size = $derived(`${100 / scale}%`);
</script>

<div
	class="h-[82svh] min-w-0 overflow-hidden rounded-(--cfc-radius) border border-line bg-white"
	bind:clientWidth={width}
>
	{#if width}
		<iframe
			class="max-w-none origin-top-left"
			style:width={size}
			style:height={size}
			style:transform="scale({scale})"
			loading="lazy"
			{src}
			{title}
		></iframe>
	{/if}
</div>
