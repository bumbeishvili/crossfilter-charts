<script>
	let { data } = $props();
</script>

<svelte:head>
	<title>Docs: crossfilter-charts</title>
	<meta
		name="description"
		content="How to set up linked charts with crossfilter-charts: config, data, chart types, themes, JavaScript API and custom charts."
	/>
</svelte:head>

<div class="grid gap-x-12 px-4 pt-8 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
	<nav aria-label="On this page" class="lg:sticky lg:top-6 lg:self-start">
		<ul class="flex flex-wrap gap-x-4 gap-y-1 text-sm lg:grid">
			{#each data.headings as { id, text } (id)}
				<li><a class="block py-1 text-muted hover:text-accent" href="#{id}">{text}</a></li>
			{/each}
		</ul>
	</nav>
	<!-- The guide comes from our own file, docs/guide.md. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	<article class="guide max-w-4xl min-w-0 pb-10 max-lg:mt-8">{@html data.html}</article>
</div>

<style>
	.guide :global {
		line-height: 1.6;

		h1 {
			margin-bottom: 0.75rem;
			font-size: 2.25rem;
			font-weight: 700;
			letter-spacing: -0.025em;
			line-height: 1.15;
		}
		h2 {
			margin: 3.25rem 0 0.75rem;
			font-size: 1.6rem;
			font-weight: 700;
			letter-spacing: -0.02em;
			scroll-margin-top: 1rem;
		}
		h3 {
			margin: 2.25rem 0 0.4rem;
			font-size: 1.1rem;
			font-weight: 700;
			scroll-margin-top: 1rem;
		}
		p,
		ul,
		ol,
		pre,
		.wide {
			margin: 0.75rem 0;
		}
		p,
		li {
			max-width: 75ch;
		}
		ul,
		ol {
			padding-left: 1.25rem;
		}
		ul {
			list-style: disc;
		}
		ol {
			list-style: decimal;
		}
		li {
			margin: 0.3rem 0;
		}
		code {
			padding: 0.1em 0.35em;
			font-family: var(--font-mono);
			font-variant-ligatures: none;
			font-size: 0.85em;
			background: var(--color-raised);
			border-radius: 4px;
		}
		pre {
			padding: 0.9rem 1rem;
			overflow-x: auto;
			font-size: 0.95rem;
			line-height: 1.55;
			tab-size: 2;
			background: var(--color-raised);
			border-radius: var(--cfc-small-radius, 8px);
		}
		pre code {
			padding: 0;
			background: none;
		}
		.wide {
			overflow-x: auto;
		}
		table {
			width: 100%;
			font-size: 0.92rem;
			border-collapse: collapse;
		}
		th {
			font-weight: 650;
			text-align: left;
		}
		th,
		td {
			padding: 0.5rem 1rem 0.5rem 0;
			vertical-align: top;
			border-bottom: 1px solid var(--color-line);
		}
		td:first-child {
			white-space: nowrap;
		}
		a {
			text-decoration: underline;
			text-underline-offset: 3px;
		}
	}
</style>
