import { TYPES } from '../../docs/texts.js';
import { dotMap, gallery } from '$lib/gallery.js';

/** The title and description of each chart in the gallery. The other texts of the docs stay on the server. */
export const load = () => ({
	texts: Object.fromEntries(
		[...gallery, dotMap].map(({ chart: { type } }) => {
			const { title, use } = TYPES[type];
			return [type, { title, use }];
		})
	)
});
