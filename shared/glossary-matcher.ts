// Typed, zero-regex glossary matching engine.
// Evaluates word, code, and digit boundaries without regular expressions.

/** HTML comment sentinel appended when server-side rendering has already marked glossary terms. */
export const GLOSSARY_MARKED_COMMENT = '<!--glossary-marked-->';

export type GlossaryBoundary = 'word' | 'code' | 'digit';

export type WordPattern =
	| { readonly exact: string; readonly join?: '-' }
	| { readonly oneOf: readonly string[]; readonly join?: '-' }
	| { readonly stem: string; readonly suffixes?: readonly string[]; readonly join?: '-' };

export interface GlossaryMatcherRule {
	readonly kind?: 'big-o';
	readonly phrases?: readonly string[];
	readonly forms?: readonly string[];
	readonly stems?: readonly string[];
	readonly sequences?: readonly (readonly WordPattern[])[];
	readonly caseSensitive?: boolean;
	readonly boundary?: GlossaryBoundary;
	readonly allowTrailingParen?: boolean;
}

export interface GlossaryEntry {
	readonly id: string;
	readonly tip: string;
	readonly rule: GlossaryMatcherRule;
}

export interface AuditTerm {
	readonly id: string;
	readonly rule: GlossaryMatcherRule;
}

export interface GlossaryData {
	readonly entries: readonly GlossaryEntry[];
	readonly auditTerms: readonly AuditTerm[];
}

export type GlossaryPart = string | { term: string; tip: string; index: number };

export interface TextSpan {
	from: number;
	to: number;
}

type CompiledWordPattern =
	| { readonly kind: 'exact'; readonly value: string; readonly join?: '-' }
	| { readonly kind: 'oneOf'; readonly values: readonly string[]; readonly join?: '-' }
	| { readonly kind: 'stem'; readonly stem: string; readonly suffixes?: ReadonlySet<string>; readonly join?: '-' };

interface CompiledRule {
	readonly kind?: 'big-o';
	readonly phrases: readonly (readonly string[])[];
	readonly forms: readonly string[];
	readonly stems: readonly string[];
	readonly sequences: readonly (readonly CompiledWordPattern[])[];
	readonly caseSensitive: boolean;
	readonly boundary: GlossaryBoundary;
	readonly allowTrailingParen: boolean;
	readonly anchors: readonly string[];
}

const compiledCache = new WeakMap<GlossaryMatcherRule, CompiledRule>();

export function isLetter(ch: string): boolean {
	return ch.toLowerCase() !== ch.toUpperCase();
}

export function isDigit(ch: string): boolean {
	return ch >= '0' && ch <= '9';
}

export function isWhitespace(ch: string): boolean {
	const code = ch.charCodeAt(0);
	if (code === 32 || (code >= 9 && code <= 13)) return true;
	return code >= 160 && ch.trim().length === 0;
}

function splitWhitespaceTokens(input: string): string[] {
	const tokens: string[] = [];
	let start = -1;
	for (let i = 0; i < input.length; i++) {
		if (isWhitespace(input[i])) {
			if (start !== -1) {
				tokens.push(input.slice(start, i));
				start = -1;
			}
		} else if (start === -1) {
			start = i;
		}
	}
	if (start !== -1) tokens.push(input.slice(start));
	return tokens;
}

function toSameLengthLower(text: string): string {
	const lower = text.toLowerCase();
	if (lower.length === text.length) return lower;
	let out = '';
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		const lc = ch.toLowerCase();
		out += lc.length === 1 ? lc : ch;
	}
	return out;
}

function minimizeAnchors(rawAnchors: readonly string[]): string[] {
	const unique: string[] = [];
	const seen = new Set<string>();
	for (const anchor of rawAnchors) {
		if (anchor.length === 0 || seen.has(anchor)) continue;
		seen.add(anchor);
		unique.push(anchor);
	}
	// Keep shortest prefixes first so redundant longer anchors drop out.
	unique.sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
	const minimal: string[] = [];
	for (const anchor of unique) {
		if (minimal.some(prefix => anchor.startsWith(prefix))) continue;
		minimal.push(anchor);
	}
	if (minimal.length <= 4) return minimal;

	// Collapse large inflection families that share a 3-character prefix.
	const buckets = new Map<string, string[]>();
	const shortAnchors: string[] = [];
	for (const anchor of minimal) {
		if (anchor.length < 3) {
			shortAnchors.push(anchor);
			continue;
		}
		const key = anchor.slice(0, 3);
		const group = buckets.get(key);
		if (group) group.push(anchor);
		else buckets.set(key, [anchor]);
	}
	const collapsed: string[] = [...shortAnchors];
	for (const [key, group] of buckets) {
		if (group.length > 1) collapsed.push(key);
		else collapsed.push(group[0]);
	}
	return collapsed;
}

function compileRule(rule: GlossaryMatcherRule): CompiledRule {
	const cached = compiledCache.get(rule);
	if (cached) return cached;

	const caseSensitive = rule.kind === 'big-o' ? true : (rule.caseSensitive ?? false);
	const normalize = (value: string) => (caseSensitive ? value : toSameLengthLower(value));
	const rawAnchors: string[] = [];

	if (rule.kind === 'big-o') {
		rawAnchors.push('O(');
	}

	const phrases: string[][] = [];
	for (const phrase of rule.phrases ?? []) {
		const tokens = splitWhitespaceTokens(normalize(phrase));
		if (tokens.length === 0) continue;
		phrases.push(tokens);
		rawAnchors.push(tokens[0]);
	}

	const forms: string[] = [];
	for (const form of rule.forms ?? []) {
		const normalized = normalize(form);
		if (normalized.length === 0) continue;
		forms.push(normalized);
		rawAnchors.push(normalized);
	}

	const stems: string[] = [];
	for (const stem of rule.stems ?? []) {
		const normalized = normalize(stem);
		if (normalized.length === 0) continue;
		stems.push(normalized);
		rawAnchors.push(normalized);
	}

	const sequences: CompiledWordPattern[][] = [];
	for (const seq of rule.sequences ?? []) {
		if (seq.length === 0) continue;
		const compiledSeq: CompiledWordPattern[] = [];
		let valid = true;
		for (let i = 0; i < seq.length; i++) {
			const token = seq[i];
			if ('exact' in token) {
				const value = normalize(token.exact);
				if (value.length === 0) {
					valid = false;
					break;
				}
				compiledSeq.push({ kind: 'exact', value, join: token.join });
				if (i === 0) rawAnchors.push(value);
			} else if ('oneOf' in token) {
				const values = token.oneOf.map(normalize).filter(value => value.length > 0);
				if (values.length === 0) {
					valid = false;
					break;
				}
				compiledSeq.push({ kind: 'oneOf', values, join: token.join });
				if (i === 0) {
					for (const value of values) rawAnchors.push(value);
				}
			} else {
				const stem = normalize(token.stem);
				if (stem.length === 0) {
					valid = false;
					break;
				}
				const suffixes = token.suffixes
					? new Set(token.suffixes.map(normalize))
					: undefined;
				compiledSeq.push({ kind: 'stem', stem, suffixes, join: token.join });
				if (i === 0) rawAnchors.push(stem);
			}
		}
		if (valid) sequences.push(compiledSeq);
	}

	const compiled: CompiledRule = {
		kind: rule.kind,
		phrases,
		forms,
		stems,
		sequences,
		caseSensitive,
		boundary: rule.boundary ?? 'word',
		allowTrailingParen: rule.allowTrailingParen ?? false,
		anchors: minimizeAnchors(rawAnchors),
	};
	compiledCache.set(rule, compiled);
	return compiled;
}

function checkLeftBoundary(text: string, from: number, boundary: GlossaryBoundary): boolean {
	if (from === 0) return true;
	const prev = text[from - 1];
	if (boundary === 'digit') return !isDigit(prev);
	if (boundary === 'word') return !isLetter(prev);
	return !isLetter(prev) && !isDigit(prev) && prev !== '_' && prev !== '.';
}

function checkRightBoundary(
	text: string,
	to: number,
	boundary: GlossaryBoundary,
	allowTrailingParen: boolean,
): boolean {
	if (to >= text.length) return true;
	const next = text[to];
	if (boundary === 'digit') return !isLetter(next);
	if (boundary === 'word') {
		if (isLetter(next)) return false;
		if (to > 0 && isDigit(text[to - 1]) && isDigit(next)) return false;
		return true;
	}
	if (isLetter(next) || isDigit(next) || next === '_') return false;
	if (!allowTrailingParen && next === '(') return false;
	if (next === '.' && to + 1 < text.length && isLetter(text[to + 1])) return false;
	return true;
}

function matchBigOAt(text: string, from: number): number {
	if (from + 2 >= text.length) return -1;
	if (text[from] !== 'O' || text[from + 1] !== '(') return -1;
	if (from > 0 && isLetter(text[from - 1])) return -1;
	let pos = from + 2;
	while (pos < text.length) {
		const ch = text[pos];
		if (ch === ')') return pos + 1;
		if (ch === '(') {
			let inner = pos + 1;
			while (inner < text.length && text[inner] !== ')' && text[inner] !== '(') {
				inner++;
			}
			if (inner >= text.length || text[inner] !== ')') return -1;
			pos = inner + 1;
			continue;
		}
		pos++;
	}
	return -1;
}

function matchPhraseAt(haystack: string, from: number, tokens: readonly string[]): number {
	let pos = from;
	for (let i = 0; i < tokens.length; i++) {
		if (i > 0) {
			if (pos >= haystack.length || !isWhitespace(haystack[pos])) return -1;
			while (pos < haystack.length && isWhitespace(haystack[pos])) pos++;
		}
		const token = tokens[i];
		if (!haystack.startsWith(token, pos)) return -1;
		pos += token.length;
	}
	return pos;
}

function matchWordPatternAt(
	text: string,
	haystack: string,
	pos: number,
	pattern: CompiledWordPattern,
): number {
	if (pattern.kind === 'exact') {
		if (!haystack.startsWith(pattern.value, pos)) return -1;
		const end = pos + pattern.value.length;
		if (end < text.length && isLetter(text[end])) return -1;
		if (end < text.length && isDigit(text[end - 1]) && isDigit(text[end])) return -1;
		return end;
	}
	if (pattern.kind === 'oneOf') {
		let best = -1;
		for (const candidate of pattern.values) {
			if (!haystack.startsWith(candidate, pos)) continue;
			const end = pos + candidate.length;
			if (end < text.length && isLetter(text[end])) continue;
			if (end < text.length && isDigit(text[end - 1]) && isDigit(text[end])) continue;
			if (end > best) best = end;
		}
		return best;
	}
	if (!haystack.startsWith(pattern.stem, pos)) return -1;
	let wordEnd = pos + pattern.stem.length;
	while (wordEnd < text.length && isLetter(text[wordEnd])) wordEnd++;
	if (!pattern.suffixes) return wordEnd;
	const suffix = haystack.slice(pos + pattern.stem.length, wordEnd);
	return pattern.suffixes.has(suffix) ? wordEnd : -1;
}

function matchSequenceAt(
	text: string,
	haystack: string,
	from: number,
	sequence: readonly CompiledWordPattern[],
): number {
	let pos = from;
	for (let i = 0; i < sequence.length; i++) {
		const token = sequence[i];
		if (i > 0) {
			if (token.join === '-') {
				if (pos >= text.length || text[pos] !== '-') return -1;
				pos++;
			} else {
				if (pos >= text.length || !isWhitespace(text[pos])) return -1;
				while (pos < text.length && isWhitespace(text[pos])) pos++;
			}
		}
		pos = matchWordPatternAt(text, haystack, pos, token);
		if (pos === -1) return -1;
	}
	return pos;
}

function matchCompiledAt(
	text: string,
	haystack: string,
	from: number,
	compiled: CompiledRule,
): number {
	let bestEnd = -1;

	if (compiled.kind === 'big-o') {
		const end = matchBigOAt(text, from);
		if (end > bestEnd) bestEnd = end;
	}

	if (!checkLeftBoundary(text, from, compiled.boundary)) return bestEnd;

	for (const tokens of compiled.phrases) {
		const end = matchPhraseAt(haystack, from, tokens);
		if (end > bestEnd && checkRightBoundary(text, end, compiled.boundary, compiled.allowTrailingParen)) {
			bestEnd = end;
		}
	}

	for (const form of compiled.forms) {
		if (!haystack.startsWith(form, from)) continue;
		const end = from + form.length;
		if (end > bestEnd && checkRightBoundary(text, end, compiled.boundary, compiled.allowTrailingParen)) {
			bestEnd = end;
		}
	}

	for (const stem of compiled.stems) {
		if (!haystack.startsWith(stem, from)) continue;
		let end = from + stem.length;
		while (end < text.length && isLetter(text[end])) end++;
		if (end > bestEnd && checkRightBoundary(text, end, compiled.boundary, compiled.allowTrailingParen)) {
			bestEnd = end;
		}
	}

	for (const sequence of compiled.sequences) {
		const end = matchSequenceAt(text, haystack, from, sequence);
		if (end > bestEnd && checkRightBoundary(text, end, compiled.boundary, compiled.allowTrailingParen)) {
			bestEnd = end;
		}
	}

	return bestEnd;
}

function findCompiledMatches(text: string, lowerText: string, compiled: CompiledRule): TextSpan[] {
	const { anchors } = compiled;
	if (anchors.length === 0 || text.length === 0) return [];

	const haystack = compiled.caseSensitive ? text : lowerText;
	const nextPos: number[] = [];
	for (let k = 0; k < anchors.length; k++) {
		nextPos.push(haystack.indexOf(anchors[k], 0));
	}

	const matches: TextSpan[] = [];
	let cursor = 0;

	while (cursor < text.length) {
		let minPos = text.length;
		for (let k = 0; k < anchors.length; k++) {
			let pos = nextPos[k];
			if (pos !== -1 && pos < cursor) {
				pos = haystack.indexOf(anchors[k], cursor);
				nextPos[k] = pos;
			}
			if (pos !== -1 && pos < minPos) {
				minPos = pos;
			}
		}
		if (minPos >= text.length) break;

		const end = matchCompiledAt(text, haystack, minPos, compiled);
		if (end > minPos) {
			matches.push({ from: minPos, to: end });
			cursor = end;
		} else {
			cursor = minPos + 1;
		}
	}

	return matches;
}

export function findRuleMatches(text: string, rule: GlossaryMatcherRule): TextSpan[] {
	if (text.length === 0) return [];
	const compiled = compileRule(rule);
	const lowerText = compiled.caseSensitive ? text : toSameLengthLower(text);
	return findCompiledMatches(text, lowerText, compiled);
}

// Splits text at the first match of each glossary entry while preserving overlap precedence.
// Entries already recorded in seen stay plain, and their spans still reserve nested terms.
export function splitTermsTyped(
	text: string,
	entries: readonly GlossaryEntry[],
	seen: Set<number> = new Set(),
): GlossaryPart[] {
	if (text.length === 0) return [];
	const lowerText = toSameLengthLower(text);
	const found: { from: number; to: number; index: number }[] = [];
	const covered: TextSpan[] = [];

	for (let index = 0; index < entries.length; index++) {
		const compiled = compileRule(entries[index].rule);
		for (const range of findCompiledMatches(text, lowerText, compiled)) {
			if (
				found.some(other => other.from < range.to && range.from < other.to) ||
				covered.some(other => other.from <= range.from && range.to <= other.to)
			) {
				continue;
			}
			covered.push(range);
			if (!seen.has(index)) {
				found.push({ from: range.from, to: range.to, index });
				seen.add(index);
			}
		}
	}

	found.sort((a, b) => a.from - b.from);
	const parts: GlossaryPart[] = [];
	let at = 0;
	for (const { from, to, index } of found) {
		if (from > at) parts.push(text.slice(at, from));
		parts.push({ term: text.slice(from, to), tip: entries[index].tip, index });
		at = to;
	}
	if (at < text.length) parts.push(text.slice(at));
	return parts;
}

// Returns every matched audit term in text that no glossary entry covers.
export function findUntippedTerms(
	text: string,
	auditTerms: readonly AuditTerm[],
	entries: readonly GlossaryEntry[],
): string[] {
	if (text.length === 0) return [];
	const lowerText = toSameLengthLower(text);

	const auditSpans: TextSpan[] = [];
	for (const term of auditTerms) {
		const compiled = compileRule(term.rule);
		for (const span of findCompiledMatches(text, lowerText, compiled)) {
			auditSpans.push(span);
		}
	}
	if (auditSpans.length === 0) return [];

	const isCovered: boolean[] = [];
	for (let i = 0; i < auditSpans.length; i++) isCovered.push(false);
	let remaining = auditSpans.length;

	for (const entry of entries) {
		const compiled = compileRule(entry.rule);
		const entrySpans = findCompiledMatches(text, lowerText, compiled);
		if (entrySpans.length === 0) continue;
		for (let i = 0; i < auditSpans.length; i++) {
			if (isCovered[i]) continue;
			const target = auditSpans[i];
			if (entrySpans.some(span => span.from <= target.from && target.to <= span.to)) {
				isCovered[i] = true;
				remaining--;
				if (remaining === 0) return [];
			}
		}
	}

	const uncovered: TextSpan[] = [];
	for (let i = 0; i < auditSpans.length; i++) {
		if (!isCovered[i]) uncovered.push(auditSpans[i]);
	}
	uncovered.sort((a, b) => a.from - b.from || b.to - a.to);

	const maximal: TextSpan[] = [];
	for (const span of uncovered) {
		if (maximal.some(other => other.from <= span.from && span.to <= other.to)) continue;
		maximal.push(span);
	}
	return maximal.map(span => text.slice(span.from, span.to));
}
