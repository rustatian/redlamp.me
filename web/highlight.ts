import hljs from 'highlight.js/lib/core';
import plaintext from 'highlight.js/lib/languages/plaintext';
import python from 'highlight.js/lib/languages/python';

hljs.registerLanguage('plaintext', plaintext);
hljs.registerLanguage('python', python);
const plain = hljs.getLanguage('plaintext');

// Lessons, quizzes, and tutor answers use Python or plain text. Plaintext aliases stay unhighlighted; all other tags highlight as Python.
export function highlight(language: string, code: string): { language: 'plaintext' | 'python'; html: string } {
	const name = hljs.getLanguage(language.trim().toLowerCase()) === plain ? 'plaintext' : 'python';
	return { language: name, html: hljs.highlight(code, { language: name }).value };
}
