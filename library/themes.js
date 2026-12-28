import * as d3 from 'd3';

/** The keys of a theme. A theme is a plain object, so changing the look requires no CSS. */
export const THEME_OPTIONS = {
	base: 'The theme to start from. The other keys override it.',
	page: 'The page background.',
	panel: 'The card background.',
	raised: 'The background of buttons and empty bars.',
	line: 'The color of thin lines.',
	ink: 'The text color.',
	muted: 'The color of secondary text.',
	accent:
		'The color of buttons, of marks without a color field, and of the border around a card with an active filter.',
	onAccent: 'The color of text on top of the accent color.',
	accentSoft: 'The background of icons and filter labels. Defaults to a light tint of the accent.',
	palette: 'The colors for unordered values, as a list.',
	scale: 'The colors for ordered values, as a list from first to last.',
	other: 'The color of the "Other" group.',
	missing: 'The color of rows without a value. Defaults to the color of "Other".',
	land: 'The color of countries on the map.',
	font: 'A CSS font family. Your page has to load the font.',
	headingFont: 'The font for titles.',
	headingWeight: 'The font weight of titles, from 400 to 900.',
	radius: 'The corner radius in pixels.',
	border: 'The width of the card border in pixels.',
	topRule: 'The width of the line at the top of a card in pixels.',
	frame: 'The color of the card border.',
	shadow: 'A CSS box shadow for cards.',
	isDark: 'Set to true for dark themes.',
	label: 'The name shown in the theme switcher.'
};

const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

export const THEMES = {
	clean: {
		label: 'Clean',
		page: '#ffffff',
		panel: '#ffffff',
		raised: '#eff2f5',
		line: '#e6e9ed',
		ink: '#1f2933',
		muted: '#5f6b76',
		accent: '#0f7a5f',
		onAccent: '#ffffff',
		palette: [
			'#257de0',
			'#f47230',
			'#00b894',
			'#f2a600',
			'#ee7fac',
			'#008a17',
			'#6a4ce2',
			'#ec4647'
		],
		scale: ['#17845c', '#85b957', '#f4c732', '#ee7d31', '#c9302f'],
		other: '#c3cbd4',
		font: `'Archivo Variable', ${SANS}`,
		headingFont: 'inherit',
		headingWeight: 650,
		radius: 16,
		border: 1,
		shadow: '0 1px 2px rgb(31 41 51 / 0.05), 0 10px 28px -12px rgb(31 41 51 / 0.16)'
	},
	midnight: {
		label: 'Midnight',
		isDark: true,
		page: '#0e1320',
		panel: '#171e2e',
		raised: '#232d42',
		line: '#2b3650',
		ink: '#e9edf6',
		muted: '#9ba8c2',
		accent: '#5aa2ff',
		onAccent: '#0b1220',
		palette: [
			'#338ced',
			'#e76624',
			'#00a888',
			'#d28e05',
			'#e24d8b',
			'#0aac23',
			'#9887ef',
			'#eb6263'
		],
		scale: ['#2fd6c0', '#4ba2f0', '#9568ff', '#e667c8', '#ff7f6e'],
		other: '#55627d',
		font: `'Sora Variable', ${SANS}`,
		headingFont: 'inherit',
		headingWeight: 600,
		radius: 12,
		border: 1,
		shadow: 'none'
	},
	paper: {
		label: 'Paper',
		page: '#f5eee0',
		panel: '#fffaf0',
		raised: '#efe5d2',
		line: '#dccfb6',
		ink: '#33291c',
		muted: '#74664f',
		accent: '#96402b',
		onAccent: '#fffaf0',
		palette: [
			'#2a6f7a',
			'#d2786e',
			'#778a19',
			'#8a4a78',
			'#dba63c',
			'#3b5fa8',
			'#b03a2c',
			'#4f8f6a'
		],
		scale: ['#2c5f4f', '#80a566', '#e3bd62', '#c3702f', '#7e2a20'],
		other: '#c9bca3',
		font: `'Newsreader Variable', Georgia, 'Times New Roman', serif`,
		headingFont: 'inherit',
		headingWeight: 600,
		radius: 3,
		border: 1,
		shadow: 'none'
	},
	candy: {
		label: 'Candy',
		page: '#fff3c9',
		panel: '#ffffff',
		raised: '#fdeaf3',
		line: '#eadfe6',
		ink: '#2b1a3d',
		muted: '#6d5a80',
		accent: '#d81e63',
		onAccent: '#ffffff',
		palette: [
			'#6c4cf1',
			'#ff8a3d',
			'#00a6c8',
			'#f0386b',
			'#8fc83a',
			'#b14fd8',
			'#edac00',
			'#00b38a'
		],
		scale: ['#00a99d', '#81d882', '#ffdb35', '#ff8a3d', '#e8245f'],
		other: '#cfc3d8',
		font: `'Nunito Variable', ${SANS}`,
		headingFont: 'inherit',
		headingWeight: 800,
		radius: 22,
		border: 2,
		frame: '#2b1a3d',
		shadow: '5px 5px 0 #2b1a3d'
	},
	swiss: {
		label: 'Swiss',
		page: '#ffffff',
		panel: '#ffffff',
		raised: '#f0f0f0',
		line: '#dadada',
		ink: '#111111',
		muted: '#5c5c5c',
		accent: '#d62613',
		onAccent: '#ffffff',
		palette: [
			'#161616',
			'#e0301e',
			'#a3a3a3',
			'#7a1d13',
			'#cfcfcf',
			'#5c5c5c',
			'#f2a199',
			'#3a3a3a'
		],
		scale: ['#161616', '#5c5c5c', '#9a9a9a', '#cfcfcf', '#e0301e'],
		other: '#e2e2e2',
		font: `'Archivo Variable', ${SANS}`,
		headingFont: 'inherit',
		headingWeight: 750,
		radius: 0,
		border: 0,
		frame: '#111111',
		topRule: 3,
		shadow: 'none'
	}
};

export const THEME_NAMES = Object.keys(THEMES);

/** Returns a theme by name, or a copy of `base` with changes: { base: 'paper', accent: '#00f' }. */
export function themeOf(theme = 'clean') {
	if (typeof theme === 'string') return { name: theme, ...THEMES[theme] };
	const { base = 'clean', ...changes } = theme;
	return { ...themeOf(base), name: 'own', label: 'Own', ...changes };
}

/** Fills in the colors that a theme leaves out, based on the ones it has. */
export function completeTheme(theme) {
	const mixed = (color, share) => d3.interpolateRgb(theme.panel, color)(share);
	return {
		...theme,
		accentSoft: theme.accentSoft ?? mixed(theme.accent, 0.13),
		land: theme.land ?? mixed(theme.ink, 0.12),
		frame: theme.frame ?? theme.line,
		topRule: theme.topRule ?? theme.border,
		missing: theme.missing ?? theme.other
	};
}

/** Sets a theme's values as CSS variables on an element. */
export function applyTheme(element, options) {
	const theme = completeTheme(options);
	const variables = {
		page: theme.page,
		panel: theme.panel,
		raised: theme.raised,
		line: theme.line,
		ink: theme.ink,
		muted: theme.muted,
		accent: theme.accent,
		'on-accent': theme.onAccent,
		'accent-soft': theme.accentSoft,
		land: theme.land,
		frame: theme.frame,
		border: `${theme.border}px`,
		'top-rule': `${theme.topRule}px`,
		radius: `${theme.radius}px`,
		'small-radius': `${Math.min(12, theme.radius * 0.7)}px`,
		pill: theme.radius ? '999px' : '0px',
		shadow: theme.shadow,
		font: theme.font,
		'heading-font': theme.headingFont,
		'heading-weight': theme.headingWeight
	};
	Object.entries(variables).map(([name, value]) =>
		element.style.setProperty(`--cfc-${name}`, value)
	);
	element.style.colorScheme = theme.isDark ? 'dark' : 'light';
	element.dataset.cfcTheme = theme.name;
}

const PALEST_SHADE = 0.28;

/**
 * The color of each value of a field. The last color is for rows without a value. Set `isSecond` for
 * a field other than the board's color field: it gets shades of the accent color, so that the palette
 * is only used for one field.
 */
export function colorsOf(field, theme, { isSecond = false } = {}) {
	const shade = d3.interpolateLab(theme.panel, theme.accent);
	const inOrder = isSecond
		? (share) => shade(PALEST_SHADE + (1 - PALEST_SHADE) * share)
		: d3.piecewise(d3.interpolateLab, theme.scale);
	const own = (code) =>
		Array.isArray(field.colors) ? field.colors[code] : field.colors?.[field.names[code]];
	const known = field.size - (field.hasOther ? 1 : 0);
	const colors = d3.range(field.size).map((code) => {
		if (code >= known) return theme.other;
		if (own(code)) return own(code);
		if (field.isOrdered) return d3.color(inOrder(known > 1 ? code / (known - 1) : 0)).formatHex();
		return theme.palette[code] ?? theme.other;
	});
	return [...colors, theme.missing ?? theme.other];
}
