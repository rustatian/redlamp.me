import type { TestSpec } from './leetcode';

// The Python literals of the tests: int, float, str, True, False, None, list, tuple (as a list) and dict with str keys.
// One token: a number, a string in single or double quotes, a name or a mark. White space can come before each token.
const TOKEN = /\s*(?:(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|(True|False|None)\b|([[\](){},:]))/y;
const NAMES: Record<string, unknown> = { True: true, False: false, None: null };
// ponytail: other escapes (\x41, Ж, octal) throw a SyntaxError. Add them when a test needs them.
const ESCAPES: Record<string, string> = { '\\': '\\', "'": "'", '"': '"', n: '\n', r: '\r', t: '\t' };
const SHOWN: Record<string, string> = { '\n': '\\n', '\r': '\\r', '\t': '\\t' };

export function parsePy(text: string): unknown {
	let at = 0;
	const fail = (): never => { throw new SyntaxError(`No Python literal at character ${at + 1}.`); };
	function next(): RegExpExecArray {
		TOKEN.lastIndex = at;
		const match = TOKEN.exec(text) ?? fail();
		at = TOKEN.lastIndex;
		return match;
	}
	// Reads the items to the close mark. A comma can follow the last item.
	function sequence<T>(close: string, item: (match: RegExpExecArray) => T): { items: T[]; comma: boolean } {
		const items: T[] = [];
		let match = next(), comma = false;
		while (match[5] !== close) {
			items.push(item(match));
			match = next();
			if (match[5] === ',') { comma = true; match = next(); } else if (match[5] !== close) fail();
		}
		return { items, comma };
	}
	function value(match = next()): unknown {
		const [, number, single, double, name, mark] = match, string = single ?? double;
		if (number) return Number(number);
		if (string !== undefined) return string.replace(/\\(.)/g, (_, char: string) => ESCAPES[char] ?? fail());
		if (name) return NAMES[name];
		if (mark === '[') return sequence(']', value).items;
		// (5) is the number 5, (5,) is a tuple.
		if (mark === '(') { const { items, comma } = sequence(')', value); return items.length === 1 && !comma ? items[0] : items; }
		if (mark === '{') return Object.fromEntries(sequence('}', match => { const key = value(match); return [typeof key === 'string' && next()[5] === ':' ? key : fail(), value()]; }).items);
		return fail();
	}
	const result = value();
	if (text.slice(at).trim()) fail();
	return result;
}

// ponytail: a number prints as JavaScript prints it, so the float 2.0 prints as 2. The set references return no floats.
export function reprPy(value: unknown): string {
	if (value === null) return 'None';
	if (typeof value === 'boolean') return value ? 'True' : 'False';
	if (typeof value === 'number') return String(value);
	if (typeof value === 'string') {
		// Python takes double quotes when the text has a single quote and no double quote.
		const quote = value.includes("'") && !value.includes('"') ? '"' : "'";
		// Escape ASCII control characters in Python string literals.
		// oxlint-disable-next-line eslint/no-control-regex
		return quote + value.replace(/[\\'"\x00-\x1f\x7f]/g, char => char === '\\' || char === quote ? `\\${char}` : char === "'" || char === '"' ? char : SHOWN[char] ?? `\\x${char.charCodeAt(0).toString(16).padStart(2, '0')}`) + quote;
	}
	if (Array.isArray(value)) return `[${value.map(reprPy).join(', ')}]`;
	if (typeof value === 'object') return `{${Object.entries(value).map(([key, item]) => `${reprPy(key)}: ${reprPy(item)}`).join(', ')}}`;
	throw new TypeError(`No Python literal for ${typeof value}.`);
}

// Stdout compares token by token. Other answers compare Python literals with the specified list order.
function canonical(spec: TestSpec, answer: string): string {
	if (spec.mode === 'stdio') {
		const tokens = answer.split(/\s+/).filter(Boolean).join(' ');
		return spec.ignoreCase ? tokens.toLowerCase() : tokens;
	}
	const value = parsePy(answer), order = spec.order ?? 'exact';
	return order === 'exact' ? reprPy(value) : JSON.stringify((value as unknown[]).map(item => order === 'any' ? reprPy(item) : JSON.stringify((item as unknown[]).map(reprPy).sort())).sort());
}

// An output that is not a Python literal, or not a list for a free order, is a wrong answer.
export function same(spec: TestSpec, expected: string, output: string): boolean {
	try { return canonical(spec, expected) === canonical(spec, output); } catch { return false; }
}

const INT_TOKEN = /^[+-]?\d+$/;
const MIN_INT64 = -(1n << 63n);
const MAX_INT64 = (1n << 63n) - 1n;

function tokenReader(text: string) {
	const tokens = text.split(/\s+/).filter(Boolean);
	let pos = 0;
	const next = (): string | null => pos < tokens.length ? tokens[pos++] : null;
	const nextInt = (): bigint | null => {
		const token = next();
		if (token === null || !INT_TOKEN.test(token)) return null;
		const value = BigInt(token);
		return value >= MIN_INT64 && value <= MAX_INT64 ? value : null;
	};
	return { next, nextInt, done: () => pos === tokens.length, remaining: () => tokens.length - pos };
}

function isStableGrid(grid: bigint[][]): boolean {
	const h = grid.length, w = grid[0].length;
	let target = 0n;
	for (let c = 0; c < w; c++) target += grid[0][c];
	for (let r = 1; r < h; r++) {
		let sum = 0n;
		for (let c = 0; c < w; c++) sum += grid[r][c];
		if (sum !== target) return false;
	}
	for (let c = 0; c < w; c++) {
		let sum = 0n;
		for (let r = 0; r < h; r++) sum += grid[r][c];
		if (sum !== target) return false;
	}
	return true;
}

// Validates "Садовник с Марса" (ro26-1a): each YES table accepts any 1-based cell swap (including a self-swap) that equalizes all row and column sums.
export function checkGardenerMars(input: string, want: string, got: string): boolean {
	const inReader = tokenReader(input), wantReader = tokenReader(want), gotReader = tokenReader(got);
	const q = inReader.nextInt();
	if (q === null || q <= 0n) return false;
	for (let t = 0n; t < q; t++) {
		const h = inReader.nextInt(), w = inReader.nextInt();
		if (h === null || h <= 0n || w === null || w <= 0n) return false;
		if (h * w > BigInt(inReader.remaining())) return false;
		const rows = Number(h), cols = Number(w), grid: bigint[][] = [];
		for (let r = 0; r < rows; r++) {
			const row: bigint[] = [];
			for (let c = 0; c < cols; c++) {
				const value = inReader.nextInt();
				if (value === null) return false;
				row.push(value);
			}
			grid.push(row);
		}
		const wantVerdict = wantReader.next(), gotVerdict = gotReader.next();
		if (wantVerdict === null || gotVerdict === null) return false;
		if (wantVerdict === 'NO') {
			if (gotVerdict !== 'NO') return false;
		} else if (wantVerdict === 'YES') {
			for (let i = 0; i < 4; i++) {
				if (wantReader.nextInt() === null) return false;
			}
			if (gotVerdict !== 'YES') return false;
			const x1 = gotReader.nextInt(), y1 = gotReader.nextInt(), x2 = gotReader.nextInt(), y2 = gotReader.nextInt();
			if (x1 === null || y1 === null || x2 === null || y2 === null) return false;
			if (x1 < 1n || x1 > h || x2 < 1n || x2 > h || y1 < 1n || y1 > w || y2 < 1n || y2 > w) return false;
			const r1 = Number(x1 - 1n), c1 = Number(y1 - 1n), r2 = Number(x2 - 1n), c2 = Number(y2 - 1n);
			const tmp = grid[r1][c1];
			grid[r1][c1] = grid[r2][c2];
			grid[r2][c2] = tmp;
			if (!isStableGrid(grid)) return false;
		} else {
			return false;
		}
	}
	return inReader.done() && wantReader.done() && gotReader.done();
}
