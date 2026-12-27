import rawGlossary from '../content/glossary.json';
import { splitTermsTyped, type GlossaryData, type GlossaryPart } from '../shared/glossary-matcher';

const glossaryEntries = (rawGlossary as unknown as GlossaryData).entries;

// A term shows its tip on hover, on keyboard focus, and after a tap (.term in web/style.css).
// Screen readers read the tip from the hidden TermTips element through aria-describedby.
const tipId = (index: number) => `term-tip-${index}`;

// Marks the first use of each glossary term in small client-side text (summaries, quiz cards, and hints).
export function Terms({ text }: { text: string }) {
	return splitTermsTyped(text, glossaryEntries).map((part, i) =>
		typeof part === 'string' ? (
			part
		) : (
			<dfn key={i} className="term" tabIndex={0} data-tip={part.tip} aria-describedby={tipId(part.index)}>
				{part.term}
			</dfn>
		),
	);
}

export function TermTips() {
	return (
		<div hidden>
			{glossaryEntries.map((entry, index) => (
				<span key={entry.id} id={tipId(index)}>
					{entry.tip}
				</span>
			))}
		</div>
	);
}

// Fallback DOM pass for raw HTML fragments that did not go through compile-time pre-marking.
export function markTerms(root: HTMLElement) {
	const seen = new Set<number>();
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	const texts: Text[] = [];
	for (let node; (node = walker.nextNode() as Text | null); ) {
		if (!node.parentElement!.closest('pre,code,a,summary,.katex,.term,dfn')) {
			texts.push(node);
		}
	}
	for (const text of texts) {
		const parts = splitTermsTyped(text.data, glossaryEntries, seen);
		if (parts.some(part => typeof part !== 'string')) {
			text.replaceWith(...parts.map(part => (typeof part === 'string' ? part : createTermNode(part))));
		}
	}
}

function createTermNode({ term, tip, index }: Exclude<GlossaryPart, string>) {
	const element = Object.assign(document.createElement('dfn'), {
		className: 'term',
		tabIndex: 0,
		textContent: term,
	});
	element.dataset.tip = tip;
	element.setAttribute('aria-describedby', tipId(index));
	return element;
}
