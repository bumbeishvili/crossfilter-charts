import { iconOf } from '../icons.js';

const SVG = 'http://www.w3.org/2000/svg';

/**
 * Creates an element: `make('button.cfc-chip', { onclick, title: 'x' }, 'text', child)`. Children that are
 * null or false are skipped.
 */
export function make(tagAndClass, attributes = {}, ...children) {
	const [tag, ...classes] = tagAndClass.split('.');
	const element = document.createElement(tag);
	if (tag === 'button') element.type = 'button';
	if (classes.length) element.className = classes.join(' ');
	Object.entries(attributes).map(([name, value]) => {
		if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
		else if (value !== null && value !== undefined && value !== false)
			element.setAttribute(name, value);
	});
	element.append(
		...children.filter((child) => child !== null && child !== undefined && child !== false)
	);
	return element;
}

/** A Lucide icon as an SVG element. */
export function icon(name) {
	const svg = document.createElementNS(SVG, 'svg');
	svg.setAttribute('class', 'cfc-icon');
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('aria-hidden', 'true');
	(iconOf(name) ?? []).map(([tag, attributes]) => {
		const shape = document.createElementNS(SVG, tag);
		Object.entries(attributes).map(([key, value]) => shape.setAttribute(key, value));
		svg.append(shape);
	});
	return svg;
}
