import { Marked } from 'marked';
import guide from '../../../static/llms.txt?raw';

export const prerender = true;

const idOf = (text) =>
	text
		.toLowerCase()
		.replace(/[^\w]+/g, '-')
		.replace(/^-|-$/g, '');

/** The guide that AI tools read, as a page. */
export function load() {
	const headings = [];
	const marked = new Marked({
		renderer: {
			heading({ tokens, depth, text }) {
				const id = idOf(text);
				if (depth === 2) headings.push({ id, text });
				return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
			},
			table(token) {
				const cells = (row, tag) =>
					row.map(({ tokens }) => `<${tag}>${this.parser.parseInline(tokens)}</${tag}>`).join('');
				const rows = token.rows.map((row) => `<tr>${cells(row, 'td')}</tr>`).join('');
				return `<div class="table"><table><thead><tr>${cells(token.header, 'th')}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
			}
		}
	});
	return { html: marked.parse(guide), headings };
}
