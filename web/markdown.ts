import { plural } from './text';

export type Inline = string | { kind: 'code'; text: string } | { kind: 'strong' | 'em'; children: Inline[] };
export type TreeNode = { label: string; note?: string; hl?: boolean; kind?: 'answer' | 'pruned'; children?: TreeNode[] };
export type Diagram =
	| { type: 'tree'; title?: string; root: TreeNode }
	| { type: 'array'; title?: string; cells: (string | number)[]; pointers?: Record<string, number>; hl?: number[] }
	| { type: 'grid'; title?: string; cells: (string | number)[][]; rows?: string[]; cols?: string[]; hl?: [number, number][] };
export type Block =
	| { kind: 'p'; children: Inline[] }
	| { kind: 'ul'; items: Inline[][] }
	| { kind: 'ol'; start: number; items: Inline[][] }
	| { kind: 'code'; lang: string; text: string; open?: true }
	| { kind: 'diagram'; diagram: Diagram }
	| { kind: 'quote'; text: string };
type Placed = { node: TreeNode; x: number; y: number; parent?: Placed | undefined };

// CHAR: about 0.6em at 13px JetBrains Mono.
const SLOT = 40;
const ROW = 72;
export const PAD = 16;
export const BOX = 28;
export const NOTE = 16;
export const CHAR = 8;

function isSpace(ch: string): boolean {
	const code = ch.charCodeAt(0);
	return code === 32 || (code >= 9 && code <= 13) || (code >= 160 && ch.trim().length === 0);
}

function isAsciiDigit(ch: string): boolean {
	const code = ch.charCodeAt(0);
	return code >= 48 && code <= 57;
}

function isAsciiWordStart(ch: string): boolean {
	const code = ch.charCodeAt(0);
	return (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 95;
}

function isPointerName(name: string): boolean {
	if (name.length === 0 || name.length > 8) return false;
	if (!isAsciiWordStart(name[0])) return false;
	for (let i = 1; i < name.length; i++) {
		if (!isAsciiWordStart(name[i]) && !isAsciiDigit(name[i])) return false;
	}
	return true;
}

function collapseSpaces(value: string): string {
	let out = '';
	let pendingSpace = false;
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		if (isSpace(ch)) {
			if (out.length > 0) pendingSpace = true;
		} else {
			if (pendingSpace) {
				out += ' ';
				pendingSpace = false;
			}
			out += ch;
		}
	}
	return out;
}

function findStrongClose(text: string, from: number): number {
	for (let j = from; j + 1 < text.length; j++) {
		if (text[j] === '*' && text[j + 1] === '*' && !isSpace(text[j - 1])) {
			return j;
		}
	}
	return -1;
}

function findEmClose(text: string, from: number): number {
	for (let j = from; j < text.length; j++) {
		if (text[j] === '*') {
			return !isSpace(text[j - 1]) ? j : -1;
		}
	}
	return -1;
}

function inline(text: string): Inline[] {
	const out: Inline[] = [];
	let plainStart = 0;
	let i = 0;

	const flushPlain = (end: number): void => {
		if (end > plainStart) out.push(text.slice(plainStart, end));
	};

	while (i < text.length) {
		const ch = text[i];
		if (ch === '`') {
			let j = i + 1;
			while (j < text.length && text[j] !== '`' && text[j] !== '\n') j++;
			if (j < text.length && text[j] === '`' && j > i + 1) {
				flushPlain(i);
				out.push({ kind: 'code', text: text.slice(i + 1, j) });
				i = j + 1;
				plainStart = i;
				continue;
			}
		} else if (ch === '*' && text[i + 1] === '*' && i + 2 < text.length && !isSpace(text[i + 2])) {
			const close = findStrongClose(text, i + 3);
			if (close !== -1) {
				flushPlain(i);
				out.push({ kind: 'strong', children: inline(text.slice(i + 2, close)) });
				i = close + 2;
				plainStart = i;
				continue;
			}
		} else if (ch === '*' && i + 1 < text.length && text[i + 1] !== '*' && !isSpace(text[i + 1])) {
			const close = findEmClose(text, i + 2);
			if (close !== -1) {
				flushPlain(i);
				out.push({ kind: 'em', children: inline(text.slice(i + 1, close)) });
				i = close + 1;
				plainStart = i;
				continue;
			}
		}
		i++;
	}
	flushPlain(text.length);
	return out;
}

function parseFenceOpen(line: string): { spaces: number; lang: string } | null {
	let spaces = 0;
	while (spaces < 3 && spaces < line.length && line[spaces] === ' ') spaces++;
	if (!line.startsWith('```', spaces)) return null;
	let pos = spaces + 3;
	while (pos < line.length && isSpace(line[pos])) pos++;
	const langStart = pos;
	while (pos < line.length && !isSpace(line[pos]) && line[pos] !== '`') pos++;
	const lang = line.slice(langStart, pos);
	if (line.indexOf('`', pos) !== -1) return null;
	return { spaces, lang };
}

function isFenceClose(line: string): boolean {
	let spaces = 0;
	while (spaces < 3 && spaces < line.length && line[spaces] === ' ') spaces++;
	return line.startsWith('```', spaces) && line.slice(spaces + 3).trim().length === 0;
}

function stripLeadingSpaces(line: string, maxSpaces: number): string {
	let cut = 0;
	while (cut < maxSpaces && cut < line.length && line[cut] === ' ') cut++;
	return line.slice(cut);
}

function parseListItem(line: string): { kind: 'ul'; rest: string } | { kind: 'ol'; start: number; rest: string } | null {
	let pos = 0;
	while (pos < line.length && isSpace(line[pos])) pos++;
	if (pos >= line.length) return null;
	const ch = line[pos];
	if ((ch === '-' || ch === '*' || ch === '+') && pos + 1 < line.length && isSpace(line[pos + 1])) {
		pos++;
		while (pos < line.length && isSpace(line[pos])) pos++;
		return { kind: 'ul', rest: line.slice(pos) };
	}
	if (isAsciiDigit(ch)) {
		const digitStart = pos;
		while (pos < line.length && isAsciiDigit(line[pos]) && pos - digitStart < 9) pos++;
		if (pos < line.length && (line[pos] === '.' || line[pos] === ')') && pos + 1 < line.length && isSpace(line[pos + 1])) {
			const start = Number(line.slice(digitStart, pos));
			pos++;
			while (pos < line.length && isSpace(line[pos])) pos++;
			return { kind: 'ol', start, rest: line.slice(pos) };
		}
	}
	return null;
}

function parseHeading(line: string): string | null {
	let hashes = 0;
	while (hashes < 6 && hashes < line.length && line[hashes] === '#') hashes++;
	if (hashes === 0 || hashes >= line.length || !isSpace(line[hashes])) return null;
	let pos = hashes;
	while (pos < line.length && isSpace(line[pos])) pos++;
	return line.slice(pos);
}

export function parseAnswer(text: string): Block[] {
	const blocks: Block[] = [];
	const lines = text.split('\n');
	let paragraph: string[] | null = null;
	const close = () => {
		if (paragraph) blocks.push({ kind: 'p', children: inline(paragraph.join('\n')) });
		paragraph = null;
	};
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const fence = parseFenceOpen(line);
		if (fence) {
			close();
			const body: string[] = [];
			while (++i < lines.length && !isFenceClose(lines[i])) {
				body.push(stripLeadingSpaces(lines[i], fence.spaces));
			}
			const raw = body.join('\n');
			const diagram = fence.lang === 'diagram' ? parseDiagram(raw) : null;
			if (diagram) blocks.push({ kind: 'diagram', diagram });
			else if (fence.lang === 'lesson') blocks.push({ kind: 'quote', text: collapseSpaces(raw) });
			else if (i < lines.length) blocks.push({ kind: 'code', lang: fence.lang, text: raw });
			else blocks.push({ kind: 'code', lang: fence.lang, text: raw, open: true });
			continue;
		}
		const listItem = parseListItem(line);
		if (listItem) {
			close();
			const last = blocks.at(-1);
			const item = inline(listItem.rest);
			if (listItem.kind === 'ul') {
				if (last?.kind === 'ul') last.items.push(item);
				else blocks.push({ kind: 'ul', items: [item] });
			} else if (last?.kind === 'ol') {
				last.items.push(item);
			} else {
				blocks.push({ kind: 'ol', start: listItem.start, items: [item] });
			}
			continue;
		}
		const heading = parseHeading(line);
		if (heading !== null) {
			close();
			blocks.push({ kind: 'p', children: [{ kind: 'strong', children: inline(heading) }] });
			continue;
		}
		if (!line.trim()) {
			close();
			continue;
		}
		const last = blocks.at(-1);
		if (!paragraph && line.length > 0 && isSpace(line[0]) && (last?.kind === 'ul' || last?.kind === 'ol')) {
			const lastItem = last.items.at(-1);
			if (lastItem) lastItem.push('\n', ...inline(line.trim()));
		} else {
			(paragraph ??= []).push(line);
		}
	}
	close();
	return blocks;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
	return Object.keys(value).every(key => allowed.includes(key));
}

function isShortString(value: unknown, max: number): value is string {
	return typeof value === 'string' && value.length <= max;
}

function isCellValue(value: unknown, max: number): value is string | number {
	return (typeof value === 'string' || typeof value === 'number') && String(value).length <= max;
}

function isIndexIn(value: unknown, end: number): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < end;
}

function parseTreeNode(value: unknown, depth: number, counter: { count: number }): TreeNode | null {
	if (++counter.count > 40 || depth > 6) return null;
	if (!isRecord(value) || !hasOnlyKeys(value, ['label', 'note', 'hl', 'kind', 'children'])) return null;
	if (!isShortString(value.label, 12)) return null;
	const node: TreeNode = { label: value.label };
	if (value.note !== undefined) {
		if (!isShortString(value.note, 12)) return null;
		node.note = value.note;
	}
	if (value.hl !== undefined) {
		if (typeof value.hl !== 'boolean') return null;
		node.hl = value.hl;
	}
	if (value.kind !== undefined) {
		if (value.kind !== 'answer' && value.kind !== 'pruned') return null;
		node.kind = value.kind;
	}
	if (value.children !== undefined) {
		if (!Array.isArray(value.children)) return null;
		const children: TreeNode[] = [];
		for (const child of value.children) {
			const parsed = parseTreeNode(child, depth + 1, counter);
			if (!parsed) return null;
			children.push(parsed);
		}
		node.children = children;
	}
	return node;
}

function parseLabels(value: unknown, length: number): string[] | null {
	if (!Array.isArray(value) || value.length !== length) return null;
	const out: string[] = [];
	for (const item of value) {
		if (!isShortString(item, 6)) return null;
		out.push(item);
	}
	return out;
}

function parseDiagram(body: string): Diagram | null {
	let parsed: unknown;
	try {
		parsed = JSON.parse(body);
	} catch {
		return null;
	}
	if (!isRecord(parsed)) return null;
	let title: string | undefined;
	if (parsed.title !== undefined) {
		if (!isShortString(parsed.title, 80)) return null;
		title = parsed.title;
	}

	if (parsed.type === 'tree') {
		if (!hasOnlyKeys(parsed, ['type', 'title', 'root'])) return null;
		const root = parseTreeNode(parsed.root, 0, { count: 0 });
		if (!root) return null;
		return title !== undefined ? { type: 'tree', title, root } : { type: 'tree', root };
	}

	if (parsed.type === 'array') {
		if (!hasOnlyKeys(parsed, ['type', 'title', 'cells', 'pointers', 'hl'])) return null;
		if (!Array.isArray(parsed.cells) || parsed.cells.length < 1 || parsed.cells.length > 24) return null;
		const cells: (string | number)[] = [];
		for (const item of parsed.cells) {
			if (!isCellValue(item, 8)) return null;
			cells.push(item);
		}
		const size = cells.length;
		const diagram: Extract<Diagram, { type: 'array' }> = title !== undefined ? { type: 'array', title, cells } : { type: 'array', cells };
		if (parsed.pointers !== undefined) {
			if (!isRecord(parsed.pointers)) return null;
			const entries = Object.entries(parsed.pointers);
			if (entries.length > 6) return null;
			const pointers: Record<string, number> = {};
			for (const [name, at] of entries) {
				if (!isPointerName(name) || !isIndexIn(at, size + 1)) return null;
				pointers[name] = at;
			}
			diagram.pointers = pointers;
		}
		if (parsed.hl !== undefined) {
			if (!Array.isArray(parsed.hl) || parsed.hl.length > 24) return null;
			const hl: number[] = [];
			for (const at of parsed.hl) {
				if (!isIndexIn(at, size)) return null;
				hl.push(at);
			}
			diagram.hl = hl;
		}
		return diagram;
	}

	if (parsed.type === 'grid') {
		if (!hasOnlyKeys(parsed, ['type', 'title', 'cells', 'rows', 'cols', 'hl'])) return null;
		if (!Array.isArray(parsed.cells) || parsed.cells.length < 1 || parsed.cells.length > 12) return null;
		const firstRow = parsed.cells[0];
		if (!Array.isArray(firstRow) || firstRow.length < 1 || firstRow.length > 12) return null;
		const size = parsed.cells.length;
		const width = firstRow.length;
		const cells: (string | number)[][] = [];
		for (const rawRow of parsed.cells) {
			if (!Array.isArray(rawRow) || rawRow.length !== width) return null;
			const row: (string | number)[] = [];
			for (const item of rawRow) {
				if (!isCellValue(item, 6)) return null;
				row.push(item);
			}
			cells.push(row);
		}
		const diagram: Extract<Diagram, { type: 'grid' }> = title !== undefined ? { type: 'grid', title, cells } : { type: 'grid', cells };
		if (parsed.rows !== undefined) {
			const rows = parseLabels(parsed.rows, size);
			if (!rows) return null;
			diagram.rows = rows;
		}
		if (parsed.cols !== undefined) {
			const cols = parseLabels(parsed.cols, width);
			if (!cols) return null;
			diagram.cols = cols;
		}
		if (parsed.hl !== undefined) {
			if (!Array.isArray(parsed.hl)) return null;
			const hl: [number, number][] = [];
			for (const pair of parsed.hl) {
				if (!Array.isArray(pair) || pair.length !== 2 || !isIndexIn(pair[0], size) || !isIndexIn(pair[1], width)) return null;
				hl.push([pair[0], pair[1]]);
			}
			diagram.hl = hl;
		}
		return diagram;
	}

	return null;
}

// Leaf slots: each leaf takes the next column, each parent centers between its first and last child.
export function layoutTree(root: TreeNode): { nodes: Placed[]; slot: number; width: number; height: number } {
	const nodes: Placed[] = [];
	let leaves = 0;
	let depth = 0;
	const walk = (node: TreeNode, level: number, parent?: Placed): Placed => {
		const placed: Placed = { node, x: 0, y: PAD + BOX / 2 + level * ROW, parent };
		nodes.push(placed);
		depth = Math.max(depth, level);
		const children = node.children?.map(child => walk(child, level + 1, placed)) ?? [];
		const lastChild = children.at(-1);
		placed.x = children.length > 0 && lastChild ? (children[0].x + lastChild.x) / 2 : leaves++;
		return placed;
	};
	walk(root, 0);
	const slot = Math.max(SLOT, ...nodes.map(({ node }) => CHAR * Math.max(node.label.length, node.note?.length ?? 0) + 16));
	for (const placed of nodes) placed.x = PAD + slot / 2 + placed.x * slot;
	return { nodes, slot, width: 2 * PAD + leaves * slot, height: 2 * PAD + BOX + NOTE + depth * ROW };
}

const part = (label: string, items: string[]) => (items.length ? ` ${label}: ${items.join(', ')}.` : '');

export function diagramLabel(d: Diagram): string {
	if (d.type === 'array') {
		return `Array: ${d.cells.join(', ')}.${part('Указатели', Object.entries(d.pointers ?? {}).map(([name, at]) => `${name} на ${at}`))}${part('Выделено', (d.hl ?? []).map(i => `${d.cells[i]} на ${i}`))}`;
	}
	if (d.type === 'grid') {
		return `Grid: ${plural(d.cells.length, ['строка', 'строки', 'строк'])} и ${plural(d.cells[0].length, ['столбец', 'столбца', 'столбцов'])}.${part('Выделено', (d.hl ?? []).map(([row, col]) => `строка ${row + 1} столбец ${col + 1}`))}`;
	}
	const nodes = layoutTree(d.root).nodes.map(placed => placed.node);
	return `Tree: ${plural(nodes.length, ['узел', 'узла', 'узлов'])}.${part('Выделено', nodes.filter(node => node.hl).map(node => node.label))}${part('Ответы', nodes.filter(node => node.kind === 'answer').map(node => node.label))}${part('Отсечено', nodes.filter(node => node.kind === 'pruned').map(node => node.label))}`;
}
