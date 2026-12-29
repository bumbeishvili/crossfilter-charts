<script>
	// A code block with a copy button.
	// With `isFilling`, it is as tall as the element next to it on wide screens.
	import CopyButton from './CopyButton.svelte';

	let { code, isFilling = false, class: className = '' } = $props();

	const isLong = $derived(code.includes('\n'));
</script>

<div
	class="relative flex min-w-0 rounded-(--cfc-small-radius) bg-raised {isFilling
		? 'lg:h-0 lg:min-h-full'
		: ''} {className}"
>
	<pre
		class="max-h-104 min-w-0 flex-1 overflow-auto [tab-size:2] px-3.5 py-2.5 font-mono text-[0.8125rem] [font-variant-ligatures:none] leading-relaxed {isFilling
			? 'lg:max-h-none'
			: ''}"><code>{code}</code></pre>
	<CopyButton
		text={code}
		aria-label="Copy the code"
		class="self-center bg-panel px-2.5 py-1 {isLong ? 'absolute right-1.5 bottom-1.5' : 'mr-1.5'}"
	/>
</div>
