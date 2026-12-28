import { applyTheme, themeOf } from 'crossfilter-charts';

const STORED = 'crossfilter-charts theme';

/** The theme of the site and all charts: a name, or an object with changes. */
export const look = $state({ theme: 'clean' });

export function setTheme(theme) {
	look.theme = theme;
	applyTheme(document.documentElement, themeOf(theme));
	localStorage.setItem(STORED, JSON.stringify(theme));
}

/** Restores the theme from the last visit. */
export function restoreTheme() {
	const stored = JSON.parse(localStorage.getItem(STORED) ?? 'null');
	const isKnown = stored && (typeof stored === 'object' || themeOf(stored).page);
	setTheme(isKnown ? stored : 'clean');
}
