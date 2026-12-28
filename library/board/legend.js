import { make } from './elements.js';

/** The values of a field with their colours. A press on one filters by it. */
export function legendOf(store, field, colors) {
	const selection = store.selection(field.name);
	const isIn = (code) =>
		!selection ||
		(selection.range
			? code >= selection.range[0] && code < selection.range[1]
			: selection.picks.includes(code));
	const picks = !selection
		? []
		: selection.range
			? field.names.map((_, code) => code).filter(isIn)
			: selection.picks;
	const toggle = (code) => {
		const next = picks.includes(code) ? picks.filter((pick) => pick !== code) : [...picks, code];
		store.filter(field.name, next.length ? { picks: next } : null);
	};
	const keys = field.names.map((name, code) =>
		make(
			'button.cfc-key',
			{
				'aria-pressed': selection ? String(isIn(code)) : null,
				disabled: field.hasOther && code === field.size - 1,
				onclick: () => toggle(code)
			},
			make('i', { style: `background: ${colors[code]}` }),
			name
		)
	);
	return make(
		'div.cfc-legend',
		{ role: 'group', 'aria-label': field.label },
		make('span.cfc-legend-name', {}, field.label),
		...keys
	);
}
