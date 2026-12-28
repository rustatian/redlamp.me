// Zero-regex line and inline diff utilities for test comparisons and attempt history.

export interface DiffLine {
	kind: 'same' | 'del' | 'add';
	text: string;
	oldLine: number | null;
	newLine: number | null;
}

export type InlineDiff =
	| { mode: 'inline'; prefix: string; expectedMid: string; actualMid: string; suffix: string }
	| { mode: 'lines'; lines: DiffLine[] };

const MAX_DP_LINES = 400;

function splitLines(text: string): string[] {
	if (text.length === 0) return [];
	const normalized = text.replaceAll('\r\n', '\n');
	return normalized.split('\n');
}

/** Compute a deterministic line-by-line diff between two strings without regular expressions. */
export function diffLines(before: string, after: string): DiffLine[] {
	const a = splitLines(before);
	const b = splitLines(after);

	let prefix = 0;
	while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) {
		prefix++;
	}

	let suffix = 0;
	while (
		suffix < a.length - prefix &&
		suffix < b.length - prefix &&
		a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
	) {
		suffix++;
	}

	const out: DiffLine[] = [];
	for (let i = 0; i < prefix; i++) {
		out.push({ kind: 'same', text: a[i], oldLine: i + 1, newLine: i + 1 });
	}

	const midA = a.slice(prefix, a.length - suffix);
	const midB = b.slice(prefix, b.length - suffix);

	if (midA.length === 0) {
		for (let j = 0; j < midB.length; j++) {
			out.push({ kind: 'add', text: midB[j], oldLine: null, newLine: prefix + j + 1 });
		}
	} else if (midB.length === 0) {
		for (let i = 0; i < midA.length; i++) {
			out.push({ kind: 'del', text: midA[i], oldLine: prefix + i + 1, newLine: null });
		}
	} else if (midA.length > MAX_DP_LINES || midB.length > MAX_DP_LINES) {
		for (let i = 0; i < midA.length; i++) {
			out.push({ kind: 'del', text: midA[i], oldLine: prefix + i + 1, newLine: null });
		}
		for (let j = 0; j < midB.length; j++) {
			out.push({ kind: 'add', text: midB[j], oldLine: null, newLine: prefix + j + 1 });
		}
	} else {
		const m = midA.length;
		const n = midB.length;
		const stride = n + 1;
		const dp = new Int32Array((m + 1) * stride);
		for (let i = m - 1; i >= 0; i--) {
			for (let j = n - 1; j >= 0; j--) {
				if (midA[i] === midB[j]) {
					dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)] + 1;
				} else {
					const down = dp[(i + 1) * stride + j];
					const right = dp[i * stride + (j + 1)];
					dp[i * stride + j] = down >= right ? down : right;
				}
			}
		}
		let i = 0;
		let j = 0;
		while (i < m && j < n) {
			if (midA[i] === midB[j]) {
				out.push({ kind: 'same', text: midA[i], oldLine: prefix + i + 1, newLine: prefix + j + 1 });
				i++;
				j++;
			} else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
				out.push({ kind: 'del', text: midA[i], oldLine: prefix + i + 1, newLine: null });
				i++;
			} else {
				out.push({ kind: 'add', text: midB[j], oldLine: null, newLine: prefix + j + 1 });
				j++;
			}
		}
		while (i < m) {
			out.push({ kind: 'del', text: midA[i], oldLine: prefix + i + 1, newLine: null });
			i++;
		}
		while (j < n) {
			out.push({ kind: 'add', text: midB[j], oldLine: null, newLine: prefix + j + 1 });
			j++;
		}
	}

	const tailStartA = a.length - suffix;
	const tailStartB = b.length - suffix;
	for (let k = 0; k < suffix; k++) {
		out.push({
			kind: 'same',
			text: a[tailStartA + k],
			oldLine: tailStartA + k + 1,
			newLine: tailStartB + k + 1,
		});
	}
	return out;
}

/** Compute an inline prefix/middle/suffix diff for single-line values, or a line diff for multi-line outputs. */
export function diffInline(expected: string, actual: string): InlineDiff {
	if (expected.includes('\n') || actual.includes('\n')) {
		return { mode: 'lines', lines: diffLines(expected, actual) };
	}
	const expChars = Array.from(expected);
	const actChars = Array.from(actual);
	let prefix = 0;
	while (prefix < expChars.length && prefix < actChars.length && expChars[prefix] === actChars[prefix]) {
		prefix++;
	}
	let suffix = 0;
	while (
		suffix < expChars.length - prefix &&
		suffix < actChars.length - prefix &&
		expChars[expChars.length - 1 - suffix] === actChars[actChars.length - 1 - suffix]
	) {
		suffix++;
	}
	return {
		mode: 'inline',
		prefix: expChars.slice(0, prefix).join(''),
		expectedMid: expChars.slice(prefix, expChars.length - suffix).join(''),
		actualMid: actChars.slice(prefix, actChars.length - suffix).join(''),
		suffix: suffix > 0 ? expChars.slice(expChars.length - suffix).join('') : '',
	};
}
