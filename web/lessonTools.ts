import type { RefObject } from 'react';
import { TASKBAR_HEIGHT } from './src/shell/WindowManagerContext';

const skip = /[\s­​]/, low = (c: string) => c.toLowerCase()[0];
// The TeX source of a rendered formula with its delimiters, as the lesson HTML and the lesson text of the tutor have it.
const tex = (formula: Element) => { const source = formula.querySelector('annotation')?.textContent ?? ''; return formula.querySelector('math[display="block"]') ? `\\[${source}\\]` : `\\(${source}\\)`; };

// Shows "Объяснить с ИИ" below a text selection in the root element. Ctrl+Enter or Cmd+Enter does the same. Returns the cleanup.
// The root element can change while the watch runs: the work window shows the lesson again for each new draft.
export function watchSelection(root: RefObject<HTMLElement | null>, explain: (text: string) => void): () => void {
	const button = Object.assign(document.createElement('button'), { type: 'button', className: 'primary lesson-ai', hidden: true, ariaKeyShortcuts: 'Control+Enter Meta+Enter', textContent: 'Объяснить с ИИ' });
	button.dataset.tip = 'Попросить ИИ объяснить выделенный текст (Ctrl+Enter).';
	(document.querySelector('.notebook-root') ?? document.body).append(button);
	let picked = '', pressing = false;
	const hide = () => { button.hidden = true; picked = ''; };
	const send = () => { if (picked) explain(picked); hide(); };
	// A tap on the button can clear the selection before the click.
	const press = (e: PointerEvent) => { pressing = e.target === button; };
	const key = (e: KeyboardEvent) => { if (picked && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } };
	const select = () => {
		const sel = getSelection();
		const text = sel?.rangeCount && !sel.isCollapsed && root.current?.contains(sel.getRangeAt(0).commonAncestorContainer) ? selected(sel).replace(/\s+/g, ' ').trim() : '';
		if (!sel || !text || document.activeElement?.closest('input,textarea,select,[contenteditable]')) { if (!pressing) hide(); return; }
		picked = text.slice(0, 2000);
		const r = sel.getRangeAt(0).getBoundingClientRect(), gap = 8;
		button.hidden = false;
		button.style.top = `${Math.max(8, Math.min(r.bottom + gap, innerHeight - TASKBAR_HEIGHT - button.offsetHeight - 8)) + scrollY}px`;
		button.style.left = `${Math.max(8, Math.min(r.left, innerWidth - button.offsetWidth - 8)) + scrollX}px`;
	};
	button.addEventListener('mousedown', e => e.preventDefault()); // Keep the selection visible.
	button.addEventListener('click', send);
	addEventListener('pointerdown', press, true);
	addEventListener('keydown', key);
	document.addEventListener('selectionchange', select);
	return () => { removeEventListener('pointerdown', press, true); removeEventListener('keydown', key); document.removeEventListener('selectionchange', select); button.remove(); };
}

// The text of a selection. A formula gives its full TeX source, also for a selection of a part of it: the text of its rendered copies has the letters in a mixed order.
// The text of a copy has the text that the page hides and no space between blocks, so the copy loses the sample runs and the closed hints, and each block gets a space.
function selected(sel: Selection): string {
	if (!sel.rangeCount || sel.isCollapsed) return '';
	const range = sel.getRangeAt(0).cloneRange(), formula = (node: Node) => (node instanceof Element ? node : node.parentElement)?.closest('.katex');
	const start = formula(range.startContainer), end = formula(range.endContainer);
	if (start) range.setStartBefore(start);
	if (end) range.setEndAfter(end);
	const copy = range.cloneContents();
	if (!copy.querySelector('.katex')) return sel.toString();
	copy.querySelectorAll('.katex').forEach(e => e.replaceWith(tex(e)));
	copy.querySelectorAll('.sample, details:not([open]) > :not(summary)').forEach(e => e.remove());
	copy.querySelectorAll('h2, h3, p, li, th, td, caption, summary, pre').forEach(e => e.append(' '));
	copy.querySelectorAll('br').forEach(e => e.replaceWith(' '));
	return copy.textContent ?? '';
}

// Marks the longest prefix of the quote that root shows, at least 16 characters or the full quote. Whitespace, soft hyphens, zero-width spaces and case do not count.
// React owns the text in figures, sample runs, and exercises. A <mark> would break its next render.
// A formula counts as its TeX source with its delimiters, as a quote has it. A formula gets no mark: its rendered text has the letters in a mixed order.
export function highlightIn(root: HTMLElement, quote: string): boolean {
	for (const mark of root.querySelectorAll('mark')) mark.replaceWith(...mark.childNodes);
	const key = quote.split('').filter(c => !skip.test(c)).map(low).join(''), at: [Text | Element, number][] = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	let text = '';
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (!(node instanceof Text)) continue;
		const parent = node.parentElement;
		if (!parent) continue;
		const formula = parent.closest('.katex');
		if ((formula && parent.localName !== 'annotation') || !(formula ?? parent).checkVisibility() || parent.closest('[data-figure],[data-exercise],.sample')) continue;
		const data = formula ? tex(formula) : node.data;
		for (let i = 0; i < data.length; i++) if (!skip.test(data[i])) { text += low(data[i]); at.push([formula ?? node, i]); }
	}
	let lo = Math.min(key.length, 16), hi = key.length, from = -1, size = 0;
	if (key) {
		while (lo <= hi) { const mid = (lo + hi) >> 1, i = text.indexOf(key.slice(0, mid)); if (i < 0) hi = mid - 1; else { from = i; size = mid; lo = mid + 1; } }
	}
	if (from < 0) return false;
	const runs = new Map<Text, [number, number]>();
	for (const [n, i] of at.slice(from, from + size)) if (n instanceof Text) { const run = runs.get(n); if (run) run[1] = i + 1; else runs.set(n, [i, i + 1]); }
	const marks = [...runs].map(([n, [a, b]]) => { const range = document.createRange(), mark = document.createElement('mark'); range.setStart(n, a); range.setEnd(n, b); range.surroundContents(mark); return mark; });
	const fallbackTarget = at[from][0];
	const scrollTarget = marks[0] ?? (fallbackTarget instanceof Element ? fallbackTarget : fallbackTarget.parentElement);
	scrollTarget?.scrollIntoView({ block: 'center' });
	return true;
}
