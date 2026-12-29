// Made by scripts/make-docs.js.
/** Returns the country shapes as GeoJSON features. */
export function allCountries(): Array<{
	type: 'Feature';
	geometry: unknown;
	properties: { name: string };
}>;
/** Finds a country by its English name or two-letter code. Returns its center as [longitude, latitude], and its shape. */
export function placeOf(
	name: string
): { point: [number, number]; shape?: ReturnType<typeof allCountries>[number] } | undefined;
