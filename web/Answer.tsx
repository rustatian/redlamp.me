import { useEffect, useRef, type ReactNode } from 'react';
import { AlgoDiagram } from './AlgoDiagram';
import { Code } from './Code';
import { parseAnswer, type Inline } from './markdown';

// Renders lesson quote text with lazy CSP-validated KaTeX formulas. Plain quotes skip loading the math bundle.
export function QuoteText({ text, render = true }: { text: string; render?: boolean }) {
	const ref = useRef<HTMLSpanElement>(null);
	const hasMath = render && (text.includes('\\(') || text.includes('\\['));
	useEffect(() => {
		const el = ref.current;
		if (!el || !hasMath) return;
		el.textContent = text;
		let active = true;
		void import('./math')
			.then(math => { if (active) return math.renderSafeMath(el, text, () => active); })
			.catch(() => { if (active) el.textContent = text; });
		return () => { active = false; };
	}, [text, hasMath]);
	if (!hasMath) return <>{text}</>;
	return <span ref={ref} />;
}

const inlines = (items: Inline[]): ReactNode[] => items.map((item, i) => {
	if (typeof item === 'string') return item;
	if (item.kind === 'code') return <code key={i}>{item.text}</code>;
	const Tag = item.kind;
	return <Tag key={i}>{inlines(item.children)}</Tag>;
});
export function Answer({ text, streaming, highlight }: { text: string; streaming: boolean; highlight?: (text: string) => void }) {
	return <div className="answer">{parseAnswer(text).map((block, i) => block.kind === 'p' ? <p key={i}>{inlines(block.children)}</p>
		: block.kind === 'ul' ? <ul key={i}>{block.items.map((item, j) => <li key={j}>{inlines(item)}</li>)}</ul>
		: block.kind === 'ol' ? <ol key={i} start={block.start}>{block.items.map((item, j) => <li key={j}>{inlines(item)}</li>)}</ol>
		: block.kind === 'diagram' ? <AlgoDiagram key={i} kind="tutor" diagram={block.diagram} />
		: block.kind === 'quote' ? <blockquote key={i}><p><QuoteText text={block.text} render={!streaming} /></p>{highlight && <button type="button" onClick={() => highlight(block.text)} data-tip="Найти и выделить эту цитату в уроке.">Показать в уроке</button>}</blockquote>
		: block.lang === 'diagram' && block.open && streaming ? <p key={i}>Рисуем диаграмму...</p>
		: <Code key={i} language={block.lang} text={block.text} />)}</div>;
}
