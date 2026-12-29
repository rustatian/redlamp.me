import rawGlossary from '../content/glossary.json';
import { splitTermsTyped, type GlossaryEntry, type GlossaryMatcherRule, type GlossaryPart } from '../shared/glossary-matcher';

function toBoundary(value: string | undefined): GlossaryMatcherRule['boundary'] {
	if (value === 'word' || value === 'code' || value === 'digit') return value;
	return undefined;
}

function toWordPattern(
	raw: { exact?: string; oneOf?: readonly string[]; stem?: string; suffixes?: readonly string[]; join?: string },
): NonNullable<GlossaryMatcherRule['sequences']>[number][number] {
	const join = raw.join === '-' ? '-' : undefined;
	if (raw.exact !== undefined) return join ? { exact: raw.exact, join } : { exact: raw.exact };
	if (raw.oneOf !== undefined) return join ? { oneOf: raw.oneOf, join } : { oneOf: raw.oneOf };
	const stem = raw.stem ?? '';
	return {
		stem,
		...(raw.suffixes !== undefined ? { suffixes: raw.suffixes } : {}),
		...(join ? { join } : {}),
	};
}

const glossaryEntries: readonly GlossaryEntry[] = rawGlossary.entries.map(entry => {
	const rawRule = entry.rule as {
		kind?: string;
		phrases?: readonly string[];
		forms?: readonly string[];
		stems?: readonly string[];
		sequences?: readonly (readonly { exact?: string; oneOf?: readonly string[]; stem?: string; suffixes?: readonly string[]; join?: string }[])[];
		caseSensitive?: boolean;
		boundary?: string;
		allowTrailingParen?: boolean;
	};
	const boundary = toBoundary(rawRule.boundary);
	const rule: GlossaryMatcherRule = {
		...(rawRule.kind === 'big-o' ? { kind: 'big-o' as const } : {}),
		...(rawRule.phrases !== undefined ? { phrases: rawRule.phrases } : {}),
		...(rawRule.forms !== undefined ? { forms: rawRule.forms } : {}),
		...(rawRule.stems !== undefined ? { stems: rawRule.stems } : {}),
		...(rawRule.sequences !== undefined ? { sequences: rawRule.sequences.map(seq => seq.map(toWordPattern)) } : {}),
		...(rawRule.caseSensitive !== undefined ? { caseSensitive: rawRule.caseSensitive } : {}),
		...(boundary !== undefined ? { boundary } : {}),
		...(rawRule.allowTrailingParen !== undefined ? { allowTrailingParen: rawRule.allowTrailingParen } : {}),
	};
	return { id: entry.id, tip: entry.tip, rule };
});

// A term shows its tip on hover and on keyboard focus (.term in web/style.css).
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
	for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
		if (node instanceof Text && node.parentElement && !node.parentElement.closest('pre,code,a,summary,.katex,.term,dfn')) {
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
