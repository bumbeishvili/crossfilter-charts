<script>
	// A piece of code with a button that copies it.
	let { code, class: className = '' } = $props();

	const SHOWN_MS = 1500;
	let isCopied = $state(false);
	const isLong = $derived(code.includes('\n'));

	async function copy() {
		await navigator.clipboard.writeText(code);
		isCopied = true;
		setTimeout(() => (isCopied = false), SHOWN_MS);
	}
</script>

<div class="relative flex min-w-0 items-center rounded-(--cfc-small-radius) bg-raised {className}">
	<pre
		class="max-h-104 min-w-0 flex-1 overflow-auto [tab-size:2] px-3.5 py-2.5 font-mono text-[0.8125rem] [font-variant-ligatures:none] leading-relaxed"><code
			>{code}</code
		></pre>
	<button
		class="shrink-0 rounded-(--cfc-small-radius) bg-panel px-2.5 py-1 text-xs font-semibold hover:text-accent {isLong
			? 'absolute right-1.5 bottom-1.5'
			: 'mr-1.5'}"
		aria-label="Copy the code"
		onclick={copy}
	>
		{isCopied ? 'Copied' : 'Copy'}
	</button>
</div>
