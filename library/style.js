const STYLE_ID = 'cfc-style';

/** The CSS of the charts and the board. It is part of the script, so there is no separate file to load. */
const CSS = `
[data-cfc-theme] { font-family: var(--cfc-font); color: var(--cfc-ink); }
.cfc-chart { position: relative; width: 100%; height: 100%; font-family: var(--cfc-font); }
.cfc-svg { position: absolute; inset: 0; display: block; overflow: visible; font-family: inherit; }
.cfc-svg text { font-variant-numeric: tabular-nums; }
.cfc-custom { position: absolute; inset: 0; }
.cfc-canvas { position: absolute; inset: 0; pointer-events: none; }
.cfc-halo { paint-order: stroke; stroke: var(--cfc-panel); stroke-width: 3px; stroke-linejoin: round; fill: var(--cfc-ink); }
.cfc-chart :focus:not(:focus-visible), .cfc-board :focus:not(:focus-visible) { outline: none; }
.cfc-chart :focus-visible, .cfc-board :focus-visible { outline: 2px solid var(--cfc-ink); outline-offset: 2px; }
.cfc-brush:focus-visible { outline: none; }
.cfc-brush:focus-visible .overlay { stroke: var(--cfc-ink); stroke-width: 1.5; }

.cfc-tip { position: absolute; z-index: 40; box-sizing: border-box; pointer-events: none; padding: 10px 12px; font-size: 13px; line-height: 1.45; color: var(--cfc-ink); background: var(--cfc-panel); border: 1px solid var(--cfc-frame); border-radius: var(--cfc-small-radius); box-shadow: 0 8px 24px rgb(0 0 0 / 0.16); }
.cfc-tip-head, .cfc-tip-row { display: flex; gap: 8px; align-items: baseline; }
.cfc-tip-head { justify-content: space-between; font-weight: 650; }
.cfc-tip-value, .cfc-tip-number { margin-left: auto; font-variant-numeric: tabular-nums; white-space: nowrap; }
.cfc-tip-title, .cfc-tip-name { min-width: 0; overflow-wrap: anywhere; }
.cfc-tip-note { color: var(--cfc-muted); }
.cfc-dot { flex: none; align-self: center; width: 9px; height: 9px; border-radius: 50%; }
.cfc-search { box-sizing: border-box; position: absolute; z-index: 1; top: 0; left: 0; width: 100%; height: 34px; padding: 0 12px; font: inherit; font-size: 13px; color: var(--cfc-ink); background: var(--cfc-raised); border: 1px solid transparent; border-radius: var(--cfc-small-radius); }
.cfc-search::placeholder { color: var(--cfc-muted); opacity: 1; }
.cfc-chart .cfc-zoom { position: absolute; z-index: 1; bottom: 0; left: 0; display: flex; overflow: hidden; color: var(--cfc-ink); background: var(--cfc-panel); border: 1px solid var(--cfc-frame); border-radius: var(--cfc-small-radius); }
.cfc-chart .cfc-zoom button { display: grid; place-items: center; min-width: 32px; height: 32px; margin: 0; padding: 0 8px; font: inherit; font-size: 12.5px; color: inherit; background: none; border: 0; cursor: pointer; }
.cfc-chart .cfc-zoom button + button { border-left: 1px solid var(--cfc-line); }
.cfc-chart .cfc-zoom button:hover:enabled { background: var(--cfc-raised); }
.cfc-chart .cfc-zoom button:disabled { color: var(--cfc-muted); opacity: 0.5; cursor: default; }
.cfc-chart .cfc-zoom button:focus-visible { outline-offset: -3px; }

.cfc-board { container-type: inline-size; box-sizing: border-box; min-height: 100%; background: var(--cfc-page); color: var(--cfc-ink); font-size: 15px; line-height: 1.5; -webkit-font-smoothing: antialiased; }
.cfc-board *, .cfc-board *::before { box-sizing: border-box; }
.cfc-board button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; }
.cfc-icon { flex: none; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.cfc-head { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between; padding: 22px 24px 6px; }
.cfc-title { margin: 0; font-family: var(--cfc-heading-font); font-size: 24px; font-weight: var(--cfc-heading-weight); line-height: 1.25; letter-spacing: -0.01em; }
.cfc-subtitle { margin: 2px 0 0; color: var(--cfc-muted); font-size: 14px; }
.cfc-themes { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: var(--cfc-raised); border-radius: var(--cfc-pill); }
.cfc-board .cfc-theme { display: flex; gap: 7px; align-items: center; padding: 5px 12px; font-size: 13px; border-radius: var(--cfc-pill); }
.cfc-board .cfc-theme[aria-pressed='true'] { background: var(--cfc-panel); font-weight: 650; box-shadow: 0 0 0 1px var(--cfc-frame); }
.cfc-swatch { display: flex; overflow: hidden; width: 20px; height: 12px; border-radius: 3px; }
.cfc-swatch i { flex: 1; }

.cfc-bar { position: sticky; top: 0; z-index: 30; display: flex; gap: 8px 14px; align-items: center; padding: 10px 24px; background: var(--cfc-page); border-bottom: 1px solid var(--cfc-line); }
.cfc-count { display: flex; gap: 7px; align-items: baseline; white-space: nowrap; }
.cfc-count b { font-size: 28px; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.cfc-count span { color: var(--cfc-muted); font-size: 14px; }
.cfc-legend { display: flex; gap: 2px; align-items: center; white-space: nowrap; }
.cfc-card-legend .cfc-legend { flex-wrap: wrap; margin: -6px 0 8px -4px; }
.cfc-card-legend .cfc-legend-name { display: none; }
.cfc-legend-name { margin-right: 4px; color: var(--cfc-muted); font-size: 13px; }
.cfc-board .cfc-key { display: flex; gap: 6px; align-items: center; padding: 3px 8px; font-size: 13px; border-radius: var(--cfc-pill); }
.cfc-board .cfc-key:hover { background: var(--cfc-raised); }
.cfc-key i { width: 11px; height: 11px; border-radius: 3px; }
.cfc-key[aria-pressed='false'] { opacity: 0.45; }
.cfc-chips { display: flex; flex: 1; gap: 6px; align-items: center; overflow-x: auto; min-width: 0; scrollbar-width: none; white-space: nowrap; }
.cfc-chips::-webkit-scrollbar { display: none; }
.cfc-board .cfc-chip { display: flex; flex: none; gap: 7px; align-items: center; max-width: 320px; padding: 5px 11px; font-size: 13px; font-weight: 550; color: var(--cfc-accent); background: var(--cfc-accent-soft); border-radius: var(--cfc-pill); }
.cfc-chip span { overflow: hidden; text-overflow: ellipsis; }
.cfc-chip .cfc-icon { width: 13px; height: 13px; }
.cfc-board .cfc-clear-all { flex: none; padding: 5px 8px; font-size: 13px; text-decoration: underline; text-underline-offset: 3px; }
.cfc-speed { margin-left: auto; color: var(--cfc-muted); font-size: 13px; white-space: nowrap; font-variant-numeric: tabular-nums; }

.cfc-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px; padding: 18px 24px 28px; }
.cfc-board.is-bare { display: grid; }
.cfc-grid.is-bare { grid-auto-rows: 1fr; padding: 0; }
.cfc-grid:empty { display: none; }
.cfc-card { position: relative; display: flex; flex-direction: column; grid-column: span var(--wide); min-width: 0; padding: 18px; background: var(--cfc-panel); border: var(--cfc-border) solid var(--cfc-frame); border-top-width: var(--cfc-top-rule); border-radius: var(--cfc-radius); box-shadow: var(--cfc-shadow); }
.cfc-card.is-filtering { border-color: var(--cfc-accent); }
.cfc-card-head { display: flex; gap: 11px; align-items: flex-start; margin-bottom: 14px; }
.cfc-badge { display: grid; flex: none; place-items: center; width: 38px; height: 38px; color: var(--cfc-accent); background: var(--cfc-accent-soft); border-radius: var(--cfc-small-radius); transition: background 0.2s, color 0.2s; }
.cfc-badge .cfc-icon { width: 19px; height: 19px; }
.is-filtering .cfc-badge { color: var(--cfc-on-accent); background: var(--cfc-accent); }
.cfc-card-text { flex: 1; min-width: 0; }
.cfc-card-line { display: flex; gap: 4px; align-items: center; min-height: 26px; }
.cfc-card-title { margin: 0; font-family: var(--cfc-heading-font); font-size: 15px; font-weight: var(--cfc-heading-weight); line-height: 1.3; }
.cfc-board .cfc-info { display: grid; flex: none; place-items: center; width: 24px; height: 24px; color: var(--cfc-muted); border-radius: 50%; }
.cfc-board .cfc-info:hover { color: var(--cfc-accent); }
.cfc-board .cfc-info[hidden] { display: none; }
.cfc-info .cfc-icon { width: 15px; height: 15px; }
.cfc-fact { margin: 0; overflow: hidden; color: var(--cfc-muted); font-size: 13.5px; text-overflow: ellipsis; white-space: nowrap; }
.cfc-fact b { color: var(--cfc-ink); font-weight: 650; }
.cfc-board .cfc-clear { display: flex; flex: none; gap: 4px; align-items: center; margin-left: auto; padding: 3px 10px 3px 7px; font-size: 12px; font-weight: 650; color: var(--cfc-on-accent); background: var(--cfc-accent); border-radius: var(--cfc-pill); }
.cfc-board .cfc-save { display: flex; flex: none; gap: 6px; align-items: center; margin-left: auto; padding: 4px 11px; font-size: 12.5px; background: var(--cfc-raised); border-radius: var(--cfc-pill); }
.cfc-save .cfc-icon { width: 14px; height: 14px; }
.cfc-clear .cfc-icon { width: 13px; height: 13px; }
.cfc-about { position: absolute; z-index: 45; top: 48px; left: 14px; right: 14px; max-width: 380px; padding: 10px 13px; font-size: 13px; line-height: 1.5; background: var(--cfc-panel); border: 1px solid var(--cfc-frame); border-radius: var(--cfc-small-radius); box-shadow: 0 8px 24px rgb(0 0 0 / 0.16); }
.cfc-body { flex: 1 1 auto; min-width: 0; }
.cfc-foot { display: flex; flex-wrap: wrap; gap: 4px 6px; margin-top: 12px; }
.cfc-board .cfc-toggle { padding: 3px 11px; font-size: 12.5px; background: var(--cfc-raised); border-radius: var(--cfc-pill); }
.cfc-board .cfc-toggle[aria-pressed='true'] { color: var(--cfc-on-accent); background: var(--cfc-accent); }

.cfc-table { position: relative; margin: 0 -18px -18px; overflow: auto; border-top: 1px solid var(--cfc-line); border-radius: 0 0 var(--cfc-radius) var(--cfc-radius); font-size: 13.5px; }
.cfc-view { position: sticky; top: 0; overflow: hidden; }
.cfc-rows { will-change: transform; }
.cfc-table-head, .cfc-row { display: grid; align-items: center; }
.cfc-table-head { position: relative; z-index: 2; height: 38px; background: var(--cfc-panel); border-bottom: 1px solid var(--cfc-line); }
.cfc-row { height: 36px; border-bottom: 1px solid var(--cfc-line); }
.cfc-row:hover { background: var(--cfc-raised); }
.cfc-gone { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.cfc-gone .cfc-row { position: absolute; left: 0; right: 0; }
.cfc-cell { min-width: 0; padding: 0 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.cfc-cell:first-child { padding-left: 18px; }
.cfc-cell.is-number { text-align: right; }
.cfc-board .cfc-sort { display: inline-flex; gap: 5px; align-items: center; max-width: 100%; font-weight: 650; }
.cfc-sort span { overflow: hidden; text-overflow: ellipsis; }
.cfc-sort:hover { color: var(--cfc-accent); }
.cfc-board .cfc-pick { max-width: 100%; overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; }
.cfc-board .cfc-pick:hover, .cfc-cell a:hover { text-decoration: underline; text-underline-offset: 3px; }
.cfc-pick i { display: inline-block; width: 10px; height: 10px; margin-right: 7px; border-radius: 3px; }
.cfc-cell a { color: inherit; text-decoration: none; }
.cfc-more { color: var(--cfc-muted); }
.cfc-nothing { padding: 18px; color: var(--cfc-muted); }

.cfc-state { max-width: 60ch; padding: 48px 24px; font-size: 15px; }
.cfc-progress { overflow: hidden; width: min(320px, 100%); height: 6px; margin-top: 12px; background: var(--cfc-raised); border-radius: var(--cfc-pill); }
.cfc-progress i { display: block; height: 100%; background: var(--cfc-accent); }
.cfc-errors { max-width: 90ch; padding: 24px; font-size: 14px; }
.cfc-errors li { margin: 6px 0; }

@container (max-width: 980px) {
	.cfc-card { grid-column: span var(--medium); }
}
@container (max-width: 640px) {
	.cfc-head { padding: 16px 14px 4px; }
	.cfc-bar { flex-wrap: wrap; padding: 8px 14px; }
	.cfc-legend, .cfc-chips { order: 1; }
	.cfc-legend { flex: 1 1 100%; flex-wrap: wrap; margin-left: -8px; }
	.cfc-legend-name { margin-left: 8px; }
	.cfc-chips { flex: 1 1 100%; }
	.cfc-chips:empty { display: none; }
	.cfc-grid { gap: 14px; padding: 14px 14px 22px; }
	.cfc-card { grid-column: 1 / -1; padding: 15px; }
	.cfc-table { margin: 0 -15px -15px; }
	.cfc-count b { font-size: 24px; }
}
`;

/** Adds the CSS to the page once. */
export function injectStyle() {
	if (document.getElementById(STYLE_ID)) return;
	const style = document.createElement('style');
	style.id = STYLE_ID;
	style.textContent = CSS;
	document.head.append(style);
}
