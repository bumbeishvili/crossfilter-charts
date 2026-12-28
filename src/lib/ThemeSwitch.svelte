<script>
	import { onMount } from 'svelte';
	import { THEMES, themeOf } from 'crossfilter-charts';
	import Code from './Code.svelte';
	import { asCode } from './gallery.js';
	import { look, restoreTheme, setTheme } from './look.svelte.js';

	// The themes, and a small form to make one's own. Everything on the page follows.
	const FONTS = [
		['Archivo', "'Archivo Variable', sans-serif"],
		['Sora', "'Sora Variable', sans-serif"],
		['Nunito', "'Nunito Variable', sans-serif"],
		['Newsreader', "'Newsreader Variable', serif"],
		['JetBrains Mono', "'JetBrains Mono Variable', monospace"]
	];
	const COLORS = [
		['accent', 'Accent'],
		['page', 'Page'],
		['panel', 'Cards'],
		['ink', 'Text']
	];

	let isOpen = $state(false);
	const isOwn = $derived(typeof look.theme === 'object');
	const current = $derived(themeOf($state.snapshot(look.theme)));

	onMount(restoreTheme);

	const change = (name, value) =>
		setTheme({
			...(isOwn ? $state.snapshot(look.theme) : { base: look.theme }),
			[name]: value
		});
</script>

<div class="relative flex flex-wrap items-center gap-1" role="group" aria-label="Theme">
	{#each Object.entries(THEMES) as [name, { label, page, accent, ink }] (name)}
		<button
			class="flex items-center gap-2 rounded-(--cfc-pill) px-2.5 py-1 text-sm hover:bg-raised aria-pressed:bg-raised aria-pressed:font-semibold"
			aria-pressed={!isOwn && look.theme === name}
			onclick={() => setTheme(name)}
		>
			<span class="flex h-3 w-5 overflow-hidden rounded-sm ring-1 ring-line">
				{#each [page, accent, ink] as color (color)}
					<span class="flex-1" style:background={color}></span>
				{/each}
			</span>{label}
		</button>
	{/each}
	<div class="sm:relative">
		<button
			class="rounded-(--cfc-pill) px-2.5 py-1 text-sm hover:bg-raised aria-pressed:bg-raised aria-pressed:font-semibold"
			aria-pressed={isOwn}
			aria-expanded={isOpen}
			onclick={() => (isOpen = !isOpen)}
		>
			Your own
		</button>
		{#if isOpen}
			<div
				class="absolute top-full right-0 z-50 mt-2 w-full rounded-(--cfc-small-radius) border border-line bg-panel p-4 text-sm shadow-xl sm:w-84"
			>
				<div class="grid grid-cols-4 gap-2">
					{#each COLORS as [name, label] (name)}
						<label class="grid gap-1">
							{label}
							<input
								type="color"
								class="h-9 w-full cursor-pointer"
								value={current[name]}
								oninput={(event) => change(name, event.target.value)}
							/>
						</label>
					{/each}
				</div>
				<label class="mt-3 grid gap-1">
					Corners
					<input
						type="range"
						min="0"
						max="28"
						class="accent-(--cfc-accent)"
						value={current.radius}
						oninput={(event) => change('radius', +event.target.value)}
					/>
				</label>
				<label class="mt-3 grid gap-1">
					Font
					<select
						class="rounded-(--cfc-small-radius) border border-line bg-panel px-2 py-1.5"
						onchange={(event) => change('font', event.target.value)}
					>
						{#each FONTS as [label, font] (label)}
							<option value={font} selected={current.font.startsWith(font.split(',')[0])}>
								{label}
							</option>
						{/each}
					</select>
				</label>
				<Code class="mt-3" code={`theme: ${asCode($state.snapshot(look.theme))}`} />
			</div>
		{/if}
	</div>
</div>
