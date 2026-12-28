import { applyTheme, themeOf } from 'crossfilter-charts';

const STORED = 'crossfilter-charts theme';

/** The theme of the whole site: a name, or an object with changes. The page and all charts follow it. */
export const look = $state({ theme: 'clean' });

export function setTheme(theme) {
	look.theme = theme;
	applyTheme(document.documentElement, themeOf(theme));
	localStorage.setItem(STORED, JSON.stringify(theme));
}

/** Takes up the theme of the last visit. */
export function restoreTheme() {
	const stored = JSON.parse(localStorage.getItem(STORED) ?? 'null');
	const isKnown = stored && (typeof stored === 'object' || themeOf(stored).page);
	setTheme(isKnown ? stored : 'clean');
}
