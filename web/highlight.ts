import { pythonLanguage } from '@codemirror/lang-python';
import { classHighlighter, highlightCode } from '@lezer/highlight';

const PLAINTEXT_ALIASES = new Set(['plaintext', 'text', 'txt']);

function escapeHtml(value: string): string {
	let out = '';
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		if (ch === '&') out += '&amp;';
		else if (ch === '<') out += '&lt;';
		else if (ch === '>') out += '&gt;';
		else if (ch === '"') out += '&quot;';
		else out += ch;
	}
	return out;
}

// Lessons, quizzes, and tutor answers use Python or plain text. Plaintext aliases stay unhighlighted; all other tags highlight with Lezer Python.
export function highlight(language: string, code: string): { language: 'plaintext' | 'python'; html: string } {
	const name = language.trim().toLowerCase();
	if (PLAINTEXT_ALIASES.has(name)) {
		return { language: 'plaintext', html: escapeHtml(code) };
	}
	if (code.length === 0) {
		return { language: 'python', html: '' };
	}
	const tree = pythonLanguage.parser.parse(code);
	let html = '';
	highlightCode(
		code,
		tree,
		classHighlighter,
		(text, classes) => {
			const escaped = escapeHtml(text);
			html += classes ? `<span class="${classes}">${escaped}</span>` : escaped;
		},
		() => {
			html += '\n';
		},
	);
	return { language: 'python', html };
}
