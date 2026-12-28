const MOST_ROWS = 1_000_000;

const baseFields = (store) => [...store.fields.values()].filter(({ name }) => !name.includes('.'));

/** The rows that pass the filters, as objects. */
export function rowsOf(store, limit) {
	const fields = baseFields(store);
	return Array.from(store.rows().subarray(0, limit), (row) =>
		Object.fromEntries(fields.map((field) => [field.name, field.get(row)]))
	);
}

function cellOf(value) {
	if (value === null || value === undefined) return '';
	const text =
		value instanceof Date
			? value.toISOString()
			: Array.isArray(value)
				? value.join('|')
				: String(value);
	return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The rows that pass the filters, as CSV. Lists are joined with "|", which `loadStore` detects as a list. */
export function csvOf(store, limit = MOST_ROWS) {
	const fields = baseFields(store);
	const lines = Array.from(store.rows().subarray(0, limit), (row) =>
		fields.map((field) => cellOf(field.get(row))).join(',')
	);
	return [fields.map(({ name }) => cellOf(name)).join(','), ...lines].join('\n');
}
