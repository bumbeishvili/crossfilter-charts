<script>
	// A button that copies a text. Its look comes from `class`.
	let { text, label = 'Copy', class: className = '', ...rest } = $props();

	const SHOWN_MS = 1500;
	let isCopied = $state(false);

	async function copy() {
		await navigator.clipboard.writeText(text);
		isCopied = true;
		setTimeout(() => (isCopied = false), SHOWN_MS);
	}
</script>

<button
	class="shrink-0 rounded-(--cfc-small-radius) text-xs font-semibold hover:text-accent {className}"
	onclick={copy}
	{...rest}
>
	{isCopied ? 'Copied' : label}
</button>
