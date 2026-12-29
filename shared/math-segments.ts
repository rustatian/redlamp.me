// Browser-safe, zero-regex scanner for KaTeX \(...\) inline math and \[...\] display math.

export type MathSegment =
	| { kind: 'text'; value: string }
	| { kind: 'math'; tex: string; displayMode: boolean }
	| { kind: 'error'; message: string };

function isAsciiLetter(code: number): boolean {
	return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

/** Locate the matching escaped closing delimiter for a KaTeX span starting at bodyStart. */
export function findMathClose(
	text: string,
	bodyStart: number,
	closeCode: number,
	rejectHtmlTags: boolean,
): { end: number; splitByHtmlTag: boolean } {
	let j = bodyStart;
	while (j < text.length) {
		if (rejectHtmlTags && text.charCodeAt(j) === 60 /* '<' */ && j + 1 < text.length) {
			const afterLt = text.charCodeAt(j + 1);
			if (
				isAsciiLetter(afterLt) ||
				(afterLt === 47 && j + 2 < text.length && isAsciiLetter(text.charCodeAt(j + 2)))
			) {
				return { end: -1, splitByHtmlTag: true };
			}
		}
		if (text.charCodeAt(j) === 92 /* '\\' */ && j + 1 < text.length) {
			if (text.charCodeAt(j + 1) === closeCode) {
				return { end: j, splitByHtmlTag: false };
			}
			j += 2;
			continue;
		}
		j++;
	}
	return { end: -1, splitByHtmlTag: false };
}

/**
 * Character-by-character scanner for KaTeX `\(...\)` inline math and `\[...\]` display math.
 * Detects unpaired opening and stray closing delimiters without regular expressions.
 */
export function splitMathSegments(text: string): MathSegment[] {
	const segments: MathSegment[] = [];
	let plainStart = 0;
	let i = 0;

	const flushPlain = (end: number): void => {
		if (end > plainStart) {
			segments.push({ kind: 'text', value: text.slice(plainStart, end) });
		}
	};

	while (i < text.length) {
		if (text.charCodeAt(i) !== 92 /* '\\' */ || i + 1 >= text.length) {
			i++;
			continue;
		}
		const next = text.charCodeAt(i + 1);
		if (next === 40 /* '(' */ || next === 91 /* '[' */) {
			flushPlain(i);
			const displayMode = next === 91;
			const closeCode = displayMode ? 93 /* ']' */ : 41 /* ')' */;
			const found = findMathClose(text, i + 2, closeCode, false);
			if (found.end >= 0) {
				segments.push({ kind: 'math', tex: text.slice(i + 2, found.end), displayMode });
				i = found.end + 2;
				plainStart = i;
			} else {
				segments.push({
					kind: 'error',
					message: `unpaired opening ${displayMode ? '\\[' : '\\('} delimiter near ${JSON.stringify(text.slice(i, i + 60))}`,
				});
				plainStart = text.length;
				break;
			}
			continue;
		}
		if (next === 41 /* ')' */ || next === 93 /* ']' */) {
			flushPlain(i);
			segments.push({
				kind: 'error',
				message: `unpaired closing ${next === 93 ? '\\]' : '\\)'} delimiter near ${JSON.stringify(text.slice(Math.max(0, i - 20), i + 40))}`,
			});
			i += 2;
			plainStart = i;
			continue;
		}
		i += 2;
	}
	flushPlain(text.length);
	return segments;
}

/** Return text with all `\(...\)` and `\[...\]` math spans replaced by a single space. */
export function stripMathFromText(text: string): string {
	let out = '';
	for (const seg of splitMathSegments(text)) {
		if (seg.kind === 'text') out += seg.value;
		else out += ' ';
	}
	return out;
}
