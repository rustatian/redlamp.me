import katex from 'katex';
import * as parse5 from 'parse5';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

export interface MarkdownPosition {
	start: { line: number; column: number; offset?: number };
	end: { line: number; column: number; offset?: number };
}

export interface MarkdownNode {
	type: string;
	name?: string;
	depth?: number;
	lang?: string | null;
	meta?: string | null;
	value?: string;
	attributes?: Record<string, string | null | undefined>;
	children?: MarkdownNode[];
	position?: MarkdownPosition;
	mathErrors?: string[];
}

export interface MarkdownHeading {
	depth: number;
	text: string;
	id?: string;
}

export interface ProseSegment {
	text: string;
	line: number;
	allowPluralDialogue: boolean;
}

export type MathSegment =
	| { kind: 'text'; value: string }
	| { kind: 'math'; tex: string; displayMode: boolean }
	| { kind: 'error'; message: string };

interface ProtectedMathEntry {
	tex: string;
	displayMode: boolean;
	raw: string;
}

interface MultilineShift {
	protectedOffset: number;
	extraLines: number;
}

interface ProtectedSource {
	text: string;
	math: ProtectedMathEntry[];
	mathErrors: string[];
	shifts: MultilineShift[];
}

const markdownParser = unified()
	.use(remarkParse)
	.use(remarkGfm)
	.use(remarkDirective);

const DIALOGUE_EXEMPTION = 'allow-plural: dialogue';
const MATH_OPEN_SENTINEL = '\uE000';
const MATH_CLOSE_SENTINEL = '\uE001';

function countNewlines(s: string): number {
	let count = 0;
	for (let i = 0; i < s.length; i++) {
		if (s.charCodeAt(i) === 10) count++;
	}
	return count;
}

function isAsciiLetter(code: number): boolean {
	return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function isSimpleId(value: string): boolean {
	if (value.length === 0) return false;
	for (let i = 0; i < value.length; i++) {
		const code = value.charCodeAt(i);
		const lower = code >= 97 && code <= 122;
		const digit = code >= 48 && code <= 57;
		if (!lower && !digit && code !== 45) return false;
	}
	return true;
}

function stripHeadingAnchor(value: string): { text: string; id?: string } {
	if (value.endsWith('}')) {
		const open = value.lastIndexOf(' {#');
		if (open >= 0) {
			const candidate = value.slice(open + 3, value.length - 1);
			if (isSimpleId(candidate)) {
				return { text: value.slice(0, open), id: candidate };
			}
		}
	}
	return { text: value };
}

function matchTagPrefixAt(lowerSrc: string, pos: number, tagName: string): boolean {
	if (lowerSrc.charCodeAt(pos) !== 60 /* '<' */) return false;
	const end = pos + 1 + tagName.length;
	if (end > lowerSrc.length) return false;
	if (!lowerSrc.startsWith(tagName, pos + 1)) return false;
	if (end === lowerSrc.length) return true;
	const ch = lowerSrc[end];
	return ch === '>' || ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '/';
}

function findClosingHtmlTag(lowerSrc: string, start: number, tagName: string): number {
	const closeNeedle = `</${tagName}`;
	const idx = lowerSrc.indexOf(closeNeedle, start);
	if (idx < 0) return -1;
	const gt = lowerSrc.indexOf('>', idx + closeNeedle.length);
	return gt < 0 ? -1 : gt + 1;
}

function findMathClose(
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

function forEachSentinelChunk(
	value: string,
	onText: (chunk: string, relativeOffset: number) => void,
	onMath: (idx: number, rawToken: string, relativeOffset: number) => void,
): void {
	let cursor = 0;
	while (cursor < value.length) {
		const open = value.indexOf(MATH_OPEN_SENTINEL, cursor);
		if (open < 0) {
			onText(value.slice(cursor), cursor);
			break;
		}
		if (open > cursor) {
			onText(value.slice(cursor, open), cursor);
		}
		const close = value.indexOf(MATH_CLOSE_SENTINEL, open + 1);
		if (close < 0) {
			onText(value.slice(open), open);
			break;
		}
		const rawToken = value.slice(open, close + 1);
		onMath(Number(value.slice(open + 1, close)), rawToken, open);
		cursor = close + 1;
	}
}

/**
 * Protect `\(...\)` and `\[...\]` math spans from CommonMark backslash unescaping and underscore
 * emphasis before `remark-parse`, while skipping fenced code, inline backticks, HTML code/pre tags,
 * and HTML comments. Tracks multiline math shifts so every AST node maps back to its exact original line.
 */
function protectMathInMarkdown(source: string): ProtectedSource {
	const normalized = source.replaceAll('\r\n', '\n');
	const lower = normalized.toLowerCase();
	const math: ProtectedMathEntry[] = [];
	const mathErrors: string[] = [];
	const shifts: MultilineShift[] = [];
	let out = '';
	let i = 0;
	let atLineStart = true;
	let inFence = false;
	let fenceChar = '';
	let fenceLen = 0;

	while (i < normalized.length) {
		if (atLineStart) {
			let spaces = 0;
			while (i + spaces < normalized.length && normalized[i + spaces] === ' ' && spaces < 3) {
				spaces++;
			}
			const ch = normalized[i + spaces];
			if (ch === '`' || ch === '~') {
				let run = 0;
				while (i + spaces + run < normalized.length && normalized[i + spaces + run] === ch) {
					run++;
				}
				if (run >= 3) {
					const lineEnd = normalized.indexOf('\n', i);
					const end = lineEnd < 0 ? normalized.length : lineEnd + 1;
					if (!inFence) {
						const info = normalized.slice(i + spaces + run, lineEnd < 0 ? normalized.length : lineEnd);
						if (!(ch === '`' && info.includes('`'))) {
							inFence = true;
							fenceChar = ch;
							fenceLen = run;
						}
					} else if (ch === fenceChar && run >= fenceLen) {
						const trailing = normalized.slice(i + spaces + run, lineEnd < 0 ? normalized.length : lineEnd).trim();
						if (trailing.length === 0) inFence = false;
					}
					out += normalized.slice(i, end);
					i = end;
					atLineStart = lineEnd >= 0;
					continue;
				}
			}
			if (inFence) {
				const lineEnd = normalized.indexOf('\n', i);
				const end = lineEnd < 0 ? normalized.length : lineEnd + 1;
				out += normalized.slice(i, end);
				i = end;
				atLineStart = lineEnd >= 0;
				continue;
			}
		}

		const ch = normalized[i];
		if (ch === '\n') {
			out += '\n';
			i++;
			atLineStart = true;
			continue;
		}
		atLineStart = false;

		if (ch === '`') {
			let run = 0;
			while (i + run < normalized.length && normalized[i + run] === '`') run++;
			let search = i + run;
			let closeEnd = -1;
			while (search < normalized.length) {
				if (normalized[search] === '`') {
					let cRun = 0;
					while (search + cRun < normalized.length && normalized[search + cRun] === '`') cRun++;
					if (cRun === run) {
						closeEnd = search + cRun;
						break;
					}
					search += cRun;
				} else {
					search++;
				}
			}
			const end = closeEnd >= 0 ? closeEnd : i + run;
			out += normalized.slice(i, end);
			i = end;
			atLineStart = normalized[end - 1] === '\n';
			continue;
		}

		if (normalized.startsWith('<!--', i)) {
			const endComment = normalized.indexOf('-->', i + 4);
			const end = endComment >= 0 ? endComment + 3 : normalized.length;
			out += normalized.slice(i, end);
			i = end;
			continue;
		}

		if (matchTagPrefixAt(lower, i, 'code')) {
			const end = findClosingHtmlTag(lower, i + 5, 'code');
			if (end > 0) {
				out += normalized.slice(i, end);
				i = end;
				continue;
			}
		}
		if (matchTagPrefixAt(lower, i, 'pre')) {
			const end = findClosingHtmlTag(lower, i + 4, 'pre');
			if (end > 0) {
				out += normalized.slice(i, end);
				i = end;
				continue;
			}
		}

		if (ch === '\\' && i + 1 < normalized.length) {
			const next = normalized[i + 1];
			if (next === '(' || next === '[') {
				const displayMode = next === '[';
				const closeCode = displayMode ? 93 /* ']' */ : 41 /* ')' */;
				const found = findMathClose(normalized, i + 2, closeCode, true);
				if (found.end >= 0) {
					const tex = normalized.slice(i + 2, found.end);
					const raw = normalized.slice(i, found.end + 2);
					const idx = math.length;
					math.push({ tex, displayMode, raw });
					const sentinelOffset = out.length;
					out += `${MATH_OPEN_SENTINEL}${idx}${MATH_CLOSE_SENTINEL}`;
					const extraLines = countNewlines(raw);
					if (extraLines > 0) {
						shifts.push({ protectedOffset: sentinelOffset, extraLines });
					}
					i = found.end + 2;
				} else {
					mathErrors.push(
						found.splitByHtmlTag
							? `unpaired ${displayMode ? '\\[' : '\\('} split by HTML tag near ${JSON.stringify(normalized.slice(i, i + 60))}`
							: `unpaired opening ${displayMode ? '\\[' : '\\('} delimiter near ${JSON.stringify(normalized.slice(i, i + 60))}`,
					);
					i += 2;
				}
				continue;
			}
			if (next === ')' || next === ']') {
				mathErrors.push(
					`unpaired closing ${next === ']' ? '\\]' : '\\)'} delimiter near ${JSON.stringify(normalized.slice(Math.max(0, i - 20), i + 40))}`,
				);
				i += 2;
				continue;
			}
		}

		out += ch;
		i++;
	}

	return { text: out, math, mathErrors, shifts };
}

function origLineAt(protectedLine: number, protectedOffset: number, shifts: MultilineShift[]): number {
	let extra = 0;
	for (const shift of shifts) {
		if (shift.protectedOffset < protectedOffset) {
			extra += shift.extraLines;
		} else {
			break;
		}
	}
	return protectedLine + extra;
}

function makePositionAt(line: number, column: number, offset: number): MarkdownPosition {
	return {
		start: { line, column, offset },
		end: { line, column, offset },
	};
}

function hydrateSentinelsInString(
	value: string,
	math: ProtectedMathEntry[],
	baseProtectedLine: number,
	baseProtectedOffset: number,
	baseColumn: number,
	shifts: MultilineShift[],
): MarkdownNode[] {
	const nodes: MarkdownNode[] = [];
	let protectedLine = baseProtectedLine;

	forEachSentinelChunk(
		value,
		(chunk, relOffset) => {
			let startOffset = baseProtectedOffset + relOffset;
			let startLine = protectedLine;
			let trimmed = chunk;
			// Strip leading newlines after a sentinel so the first visible line maps past any multiline shift.
			while (trimmed.startsWith('\n')) {
				trimmed = trimmed.slice(1);
				startLine++;
				startOffset++;
			}
			if (trimmed.length > 0) {
				const mappedLine = origLineAt(startLine, startOffset, shifts);
				nodes.push({
					type: 'text',
					value: trimmed,
					position: makePositionAt(mappedLine, baseColumn, startOffset),
				});
			}
			protectedLine += countNewlines(chunk);
		},
		(idx, _rawToken, relOffset) => {
			const entry = math[idx];
			if (entry) {
				const absOffset = baseProtectedOffset + relOffset;
				const mappedLine = origLineAt(protectedLine, absOffset, shifts);
				nodes.push({
					type: entry.displayMode ? 'math' : 'inlineMath',
					value: entry.tex,
					position: makePositionAt(mappedLine, baseColumn, absOffset),
				});
			}
		},
	);
	return nodes;
}

function restoreRawMathInString(value: string, math: ProtectedMathEntry[]): string {
	if (!value.includes(MATH_OPEN_SENTINEL)) return value;
	let out = '';
	forEachSentinelChunk(
		value,
		chunk => {
			out += chunk;
		},
		(idx, rawToken) => {
			const entry = math[idx];
			out += entry ? entry.raw : rawToken;
		},
	);
	return out;
}

function hydrateTree(node: MarkdownNode, math: ProtectedMathEntry[], shifts: MultilineShift[]): void {
	if (node.position) {
		const startOffset = node.position.start.offset ?? 0;
		const endOffset = node.position.end.offset ?? startOffset;
		node.position = {
			start: {
				line: origLineAt(node.position.start.line, startOffset, shifts),
				column: node.position.start.column,
				offset: startOffset,
			},
			end: {
				line: origLineAt(node.position.end.line, endOffset, shifts),
				column: node.position.end.column,
				offset: endOffset,
			},
		};
	}
	if (node.type === 'html' && typeof node.value === 'string') {
		node.value = restoreRawMathInString(node.value, math);
		return;
	}
	if (!node.children || node.children.length === 0) return;

	const nextChildren: MarkdownNode[] = [];
	for (const child of node.children) {
		if (child.type === 'text' && typeof child.value === 'string' && child.value.includes(MATH_OPEN_SENTINEL)) {
			const baseLine = child.position?.start.line ?? 1;
			const baseOffset = child.position?.start.offset ?? 0;
			const baseCol = child.position?.start.column ?? 1;
			nextChildren.push(...hydrateSentinelsInString(child.value, math, baseLine, baseOffset, baseCol, shifts));
		} else {
			hydrateTree(child, math, shifts);
			nextChildren.push(child);
		}
	}
	node.children = nextChildren;
}

/**
 * Parse Markdown with GFM tables, remark-directive (`:::lead`, `:::rule`, `::figure`, `::exercise`),
 * and zero-regex KaTeX math protection (`inlineMath` and `math` AST nodes).
 */
export function parseMarkdown(source: string): MarkdownNode {
	const protectedSrc = protectMathInMarkdown(source);
	const tree = markdownParser.parse(protectedSrc.text) as unknown as MarkdownNode;
	hydrateTree(tree, protectedSrc.math, protectedSrc.shifts);
	if (protectedSrc.mathErrors.length > 0) {
		tree.mathErrors = protectedSrc.mathErrors;
	}
	return tree;
}

function collectHeadingText(node: MarkdownNode): string {
	if (node.type === 'text' || node.type === 'inlineCode') {
		return node.value ?? '';
	}
	if (node.type === 'inlineMath' && node.value) {
		return `\\(${node.value}\\)`;
	}
	if (node.type === 'math' && node.value) {
		return `\\[${node.value}\\]`;
	}
	if (node.type === 'html' && node.value) {
		return extractHtmlPlainText(node.value);
	}
	let out = '';
	for (const child of node.children ?? []) {
		out += collectHeadingText(child);
	}
	return out;
}

/** Extract headings in document order, splitting optional trailing `{#id}` anchors without regexes. */
export function extractHeadings(tree: MarkdownNode): MarkdownHeading[] {
	const headings: MarkdownHeading[] = [];
	const visit = (node: MarkdownNode): void => {
		if (node.type === 'heading' && typeof node.depth === 'number') {
			const raw = collectHeadingText(node).trim();
			const stripped = stripHeadingAnchor(raw);
			const text = stripped.text.trimEnd();
			if (stripped.id && text.length > 0) {
				headings.push({ depth: node.depth, text, id: stripped.id });
			} else {
				headings.push({ depth: node.depth, text: raw });
			}
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return headings;
}

/** Extract all fenced Python code blocks (`lang === 'python'`) in document order. */
export function extractPythonCodeBlocks(tree: MarkdownNode): string[] {
	const blocks: string[] = [];
	const visit = (node: MarkdownNode): void => {
		if (node.type === 'code' && node.lang === 'python' && typeof node.value === 'string') {
			blocks.push(node.value);
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return blocks;
}

/** Extract `id` attributes of leaf directives matching `::figure{id="..."}` or `::exercise{id="..."}`. */
export function extractDirectiveIds(tree: MarkdownNode, name: 'figure' | 'exercise'): string[] {
	const ids: string[] = [];
	const visit = (node: MarkdownNode): void => {
		if (node.type === 'leafDirective' && node.name === name) {
			const id = node.attributes?.id;
			if (typeof id === 'string' && id.length > 0) {
				ids.push(id);
			}
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return ids;
}

/** Return true when the first top-level node is a `:::lead` container directive. */
export function startsWithLeadDirective(tree: MarkdownNode): boolean {
	const first = tree.children?.[0];
	return first?.type === 'containerDirective' && first.name === 'lead';
}

interface Parse5Node {
	nodeName: string;
	tagName?: string;
	value?: string;
	data?: string;
	attrs?: { name: string; value: string }[];
	childNodes?: Parse5Node[];
	sourceCodeLocation?: { startLine: number; endLine: number };
}

function collectDialogueLinesFromHtml(html: string, baseLine: number, target: Set<number>): void {
	const fragment = parse5.parseFragment(html, { sourceCodeLocationInfo: true }) as unknown as Parse5Node;
	const walk = (node: Parse5Node): void => {
		if (node.nodeName === '#comment' && typeof node.data === 'string' && node.data.trim() === DIALOGUE_EXEMPTION) {
			const startOffset = (node.sourceCodeLocation?.startLine ?? 1) - 1;
			const endOffset = (node.sourceCodeLocation?.endLine ?? 1) - 1;
			for (let line = baseLine + startOffset; line <= baseLine + endOffset; line++) {
				target.add(line);
			}
		}
		for (const child of node.childNodes ?? []) walk(child);
	};
	walk(fragment);
}

function collectDialogueExemptLines(tree: MarkdownNode): Set<number> {
	const lines = new Set<number>();
	const visit = (node: MarkdownNode): void => {
		if (node.type === 'html' && typeof node.value === 'string' && node.value.includes(DIALOGUE_EXEMPTION)) {
			const baseLine = node.position?.start.line ?? 1;
			collectDialogueLinesFromHtml(node.value, baseLine, lines);
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return lines;
}

function extractHtmlPlainText(html: string): string {
	const fragment = parse5.parseFragment(html) as unknown as Parse5Node;
	let out = '';
	const walk = (node: Parse5Node): void => {
		if (node.nodeName === '#text' && typeof node.value === 'string') {
			out += node.value;
			return;
		}
		if (node.nodeName === '#comment') return;
		for (const child of node.childNodes ?? []) walk(child);
	};
	walk(fragment);
	return out;
}

function pushLines(
	text: string,
	startLine: number,
	dialogueLines: Set<number>,
	out: ProseSegment[],
): void {
	const parts = text.split('\n');
	for (let i = 0; i < parts.length; i++) {
		const lineText = parts[i];
		if (lineText.length === 0) continue;
		const line = startLine + i;
		out.push({
			text: lineText,
			line,
			allowPluralDialogue: dialogueLines.has(line),
		});
	}
}

function collectHtmlProse(
	html: string,
	baseLine: number,
	dialogueLines: Set<number>,
	out: ProseSegment[],
): void {
	const fragment = parse5.parseFragment(html, { sourceCodeLocationInfo: true }) as unknown as Parse5Node;
	const walk = (node: Parse5Node): void => {
		if (node.tagName === 'code' || node.tagName === 'pre') return;
		if (node.nodeName === '#comment') return;
		if (node.nodeName === '#text' && typeof node.value === 'string') {
			const line = baseLine + ((node.sourceCodeLocation?.startLine ?? 1) - 1);
			pushLines(stripMathFromText(node.value), line, dialogueLines, out);
			return;
		}
		for (const child of node.childNodes ?? []) walk(child);
	};
	walk(fragment);
}

function classifyInlineCodeTag(html: string): 'open' | 'close' | 'none' {
	const trimmed = html.trim().toLowerCase();
	if (trimmed === '</code>' || trimmed === '</pre>') return 'close';
	if ((trimmed.startsWith('<code') && !trimmed.includes('</code')) || (trimmed.startsWith('<pre') && !trimmed.includes('</pre'))) {
		const nextChar = trimmed.startsWith('<code') ? trimmed[5] : trimmed[4];
		if (nextChar === '>' || nextChar === ' ' || nextChar === '\t' || nextChar === '\n') {
			return 'open';
		}
	}
	return 'none';
}

/**
 * Walk Markdown AST text nodes and `parse5` HTML text nodes, skipping code blocks, inline code,
 * math nodes, `<code>`/`<pre>` HTML elements, and directives while preserving line-level
 * `<!-- allow-plural: dialogue -->` exemption metadata.
 */
export function extractProseSegments(tree: MarkdownNode): ProseSegment[] {
	const dialogueLines = collectDialogueExemptLines(tree);
	const out: ProseSegment[] = [];

	const walkChildren = (children: MarkdownNode[]): void => {
		let inlineCodeDepth = 0;
		for (const child of children) {
			if (
				child.type === 'code' ||
				child.type === 'inlineCode' ||
				child.type === 'leafDirective' ||
				child.type === 'inlineMath' ||
				child.type === 'math'
			) {
				continue;
			}
			if (child.type === 'html' && typeof child.value === 'string') {
				const tagKind = classifyInlineCodeTag(child.value);
				if (tagKind === 'open') {
					inlineCodeDepth++;
					continue;
				}
				if (tagKind === 'close') {
					inlineCodeDepth = Math.max(0, inlineCodeDepth - 1);
					continue;
				}
				if (inlineCodeDepth > 0) continue;
				collectHtmlProse(child.value, child.position?.start.line ?? 1, dialogueLines, out);
				continue;
			}
			if (inlineCodeDepth > 0) continue;
			if (child.type === 'text' && typeof child.value === 'string') {
				const stripped = stripHeadingAnchor(child.value).text;
				pushLines(stripped, child.position?.start.line ?? 1, dialogueLines, out);
				continue;
			}
			if (child.children && child.children.length > 0) {
				walkChildren(child.children);
			}
		}
	};

	walkChildren(tree.children ?? []);
	return out;
}

/** Return the visible plain-text UTF-16 code-unit length of a parsed Markdown AST. */
export function plainTextUtf16Length(tree: MarkdownNode): number {
	let total = 0;
	const visit = (node: MarkdownNode): void => {
		if (node.type === 'leafDirective') return;
		if (node.type === 'text' && typeof node.value === 'string') {
			total += stripHeadingAnchor(node.value).text.length;
			return;
		}
		if (
			(node.type === 'code' || node.type === 'inlineCode' || node.type === 'inlineMath' || node.type === 'math') &&
			typeof node.value === 'string'
		) {
			total += node.value.length;
			return;
		}
		if (node.type === 'html' && typeof node.value === 'string') {
			total += extractHtmlPlainText(node.value).length;
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return total;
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

/**
 * Render one KaTeX formula with strict CSP settings and verify via `parse5` DOM traversal
 * that no `<svg>` or MathML `<m*>` element carries an inline `style` attribute or trust fallback.
 */
export function validateKatexCsp(
	tex: string,
	displayMode: boolean,
	macros: Record<string, string>,
): string | null {
	let rendered: string;
	try {
		rendered = katex.renderToString(tex, {
			displayMode,
			throwOnError: true,
			strict: 'error',
			trust: false,
			macros,
		});
	} catch (err) {
		return err instanceof Error ? err.message : String(err);
	}
	const fragment = parse5.parseFragment(rendered) as unknown as Parse5Node;
	const checkNode = (node: Parse5Node): string | null => {
		if (typeof node.tagName === 'string' && Array.isArray(node.attrs)) {
			const tag = node.tagName.toLowerCase();
			for (const attr of node.attrs) {
				if (attr.name === 'style') {
					if (tag === 'svg' || (tag.length >= 2 && tag.startsWith('m'))) {
						return 'a style attribute';
					}
					if (attr.value.toLowerCase().includes('color:#cc0000')) {
						return 'a command that needs the trust option';
					}
				}
			}
		}
		for (const child of node.childNodes ?? []) {
			const err = checkNode(child);
			if (err !== null) return err;
		}
		return null;
	};
	return checkNode(fragment);
}

/** Validate all KaTeX formulas in a plain text string (e.g., quiz card fields) using `parse5` CSP checks. */
export function validateKatexInText(
	text: string,
	where: string,
	macros: Record<string, string> = {},
): string[] {
	const errors: string[] = [];
	for (const seg of splitMathSegments(text)) {
		if (seg.kind === 'error') {
			errors.push(`${where}: ${seg.message}`);
		} else if (seg.kind === 'math') {
			const problem = validateKatexCsp(seg.tex, seg.displayMode, macros);
			if (problem !== null) {
				errors.push(`${where}: KaTeX error in ${JSON.stringify(seg.tex.slice(0, 60))}: ${problem}`);
			}
		}
	}
	return errors;
}

/** Validate all KaTeX formulas across a parsed Markdown AST (including HTML tables) using `parse5`. */
export function validateKatexInMarkdown(tree: MarkdownNode, where: string): string[] {
	const macros: Record<string, string> = {};
	const errors: string[] = [];
	for (const err of tree.mathErrors ?? []) {
		errors.push(`${where}: ${err}`);
	}

	const checkHtmlNode = (html: string): void => {
		const fragment = parse5.parseFragment(html) as unknown as Parse5Node;
		const walkHtml = (node: Parse5Node): void => {
			if (node.tagName === 'code' || node.tagName === 'pre' || node.nodeName === '#comment') return;
			if (node.nodeName === '#text' && typeof node.value === 'string') {
				errors.push(...validateKatexInText(node.value, where, macros));
				return;
			}
			for (const child of node.childNodes ?? []) walkHtml(child);
		};
		walkHtml(fragment);
	};

	const visit = (node: MarkdownNode): void => {
		if (node.type === 'code' || node.type === 'inlineCode' || node.type === 'leafDirective') return;
		if ((node.type === 'inlineMath' || node.type === 'math') && typeof node.value === 'string') {
			const problem = validateKatexCsp(node.value, node.type === 'math', macros);
			if (problem !== null) {
				errors.push(`${where}: KaTeX error in ${JSON.stringify(node.value.slice(0, 60))}: ${problem}`);
			}
			return;
		}
		if (node.type === 'html' && typeof node.value === 'string') {
			checkHtmlNode(node.value);
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return errors;
}
