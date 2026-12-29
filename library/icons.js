/** The icons that a config can use by name. They are loaded together, when the first one is needed. */
const icons = {};

/** Loads the named icons, unless all of the given ones are Lucide icons that the page imported itself. */
export async function loadIcons(names) {
	if (!names.some((name) => typeof name === 'string' && !icons[name])) return;
	const { ICONS } = await import('./icon-names.js');
	Object.assign(icons, ICONS);
}

/** Returns an icon by name. A Lucide icon is returned as it is. */
export const iconOf = (icon) => (Array.isArray(icon) ? icon : icons[icon]);

export const iconNames = () => Object.keys(icons);
