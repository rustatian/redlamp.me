// Strict zero-dependency YAML 1.2 parser for content/ metadata files.
// Supports block mappings, block sequences, empty []/{} flow collections,
// double-quoted and single-quoted strings, literal block scalars (|, |-, |+, |2, |2-),
// plain scalars (booleans, integers, floats, null, strings), and # comments.

export function parseYaml(source, filename = '<yaml>') {
	const rawLines = source.replace(/\r\n/g, '\n').split('\n');
	const lines = [];
	for (let i = 0; i < rawLines.length; i++) {
		const raw = rawLines[i];
		let indent = 0;
		while (indent < raw.length && raw[indent] === ' ') indent++;
		if (indent < raw.length && raw[indent] === '\t') {
			throw new Error(`${filename}:${i + 1}: tabs are not allowed for indentation`);
		}
		lines.push({ num: i + 1, indent, raw, text: raw.slice(indent) });
	}
	const parser = new Parser(lines, filename);
	parser.skipIgnorable();
	if (parser.eof()) return null;
	const value = parser.parseNode(parser.peek().indent);
	parser.skipIgnorable();
	if (!parser.eof()) {
		const extra = parser.peek();
		throw new Error(`${filename}:${extra.num}: unexpected trailing content: ${extra.text}`);
	}
	return value;
}

class Parser {
	constructor(lines, filename) {
		this.pos = 0;
		this.lines = lines;
		this.filename = filename;
	}

	eof() {
		return this.pos >= this.lines.length;
	}

	peek() {
		return this.lines[this.pos];
	}

	skipIgnorable() {
		while (this.pos < this.lines.length) {
			const text = this.lines[this.pos].text;
			if (text === '' || text.startsWith('#')) {
				this.pos++;
			} else {
				break;
			}
		}
	}

	parseNode(expectedIndent) {
		this.skipIgnorable();
		const line = this.peek();
		if (!line || line.indent < expectedIndent) return null;
		if (isSeqItem(line.text)) return this.parseSequence(line.indent);
		if (findMappingColon(line.text) >= 0) return this.parseMapping(line.indent);
		this.pos++;
		return this.parseScalar(line.text, line.num);
	}

	parseSequence(indent) {
		const items = [];
		while (true) {
			this.skipIgnorable();
			const line = this.peek();
			if (!line || line.indent < indent) break;
			if (line.indent > indent) {
				throw new Error(`${this.filename}:${line.num}: unexpected indentation in sequence`);
			}
			if (!isSeqItem(line.text)) break;
			const afterDash = line.text.length === 1 ? '' : line.text.slice(2);
			this.pos++;

			if (afterDash === '' || afterDash.startsWith('#')) {
				this.skipIgnorable();
				const next = this.peek();
				if (!next || next.indent <= indent) {
					items.push(null);
				} else {
					items.push(this.parseNode(next.indent));
				}
				continue;
			}

			if (isBlockScalarHeader(afterDash)) {
				items.push(this.parseBlockScalar(afterDash, indent, line.num));
				continue;
			}

			const colon = findMappingColon(afterDash);
			if (colon >= 0) {
				const entryIndent = indent + 2;
				const obj = {};
				this.parseMappingEntry(obj, afterDash, colon, entryIndent, line.num);
				this.parseMappingInto(obj, entryIndent);
				items.push(obj);
				continue;
			}

			items.push(this.parseScalar(afterDash, line.num));
		}
		return items;
	}

	parseMapping(indent) {
		const obj = {};
		this.parseMappingInto(obj, indent);
		return obj;
	}

	parseMappingInto(obj, indent) {
		while (true) {
			this.skipIgnorable();
			const line = this.peek();
			if (!line || line.indent < indent) break;
			if (line.indent > indent) {
				throw new Error(`${this.filename}:${line.num}: unexpected indentation in mapping`);
			}
			if (isSeqItem(line.text)) break;
			const colon = findMappingColon(line.text);
			if (colon < 0) {
				throw new Error(`${this.filename}:${line.num}: expected mapping key: value, got ${line.text}`);
			}
			this.pos++;
			this.parseMappingEntry(obj, line.text, colon, indent, line.num);
		}
	}

	parseMappingEntry(obj, text, colon, indent, lineNum) {
		const rawKey = text.slice(0, colon).trim();
		const key = String(this.parseScalar(rawKey, lineNum));
		if (Object.prototype.hasOwnProperty.call(obj, key)) {
			throw new Error(`${this.filename}:${lineNum}: duplicate mapping key ${JSON.stringify(key)}`);
		}
		const rest = text.slice(colon + 1).trim();
		if (rest === '' || rest.startsWith('#')) {
			this.skipIgnorable();
			const next = this.peek();
			if (!next || next.indent < indent) {
				obj[key] = null;
				return;
			}
			if (next.indent === indent && !isSeqItem(next.text)) {
				obj[key] = null;
				return;
			}
			obj[key] = this.parseNode(next.indent);
			return;
		}
		if (isBlockScalarHeader(rest)) {
			obj[key] = this.parseBlockScalar(rest, indent, lineNum);
			return;
		}
		obj[key] = this.parseScalar(rest, lineNum);
	}

	parseBlockScalar(header, parentIndent, lineNum) {
		const match = /^([|>])([1-9])?([-+])?(?:\s+#.*)?$/.exec(header.trim());
		if (!match) {
			throw new Error(`${this.filename}:${lineNum}: unsupported block scalar header ${header}`);
		}
		const style = match[1];
		const explicitIndent = match[2] ? Number(match[2]) : 0;
		const chomp = match[3] ?? '';

		let contentIndent = explicitIndent > 0 ? parentIndent + explicitIndent : -1;
		const collected = [];

		while (this.pos < this.lines.length) {
			const line = this.lines[this.pos];
			if (line.raw.trim() === '') {
				collected.push('');
				this.pos++;
				continue;
			}
			if (contentIndent < 0) {
				if (line.indent <= parentIndent) break;
				contentIndent = line.indent;
			}
			if (line.indent < contentIndent) break;
			collected.push(line.raw.slice(contentIndent));
			this.pos++;
		}

		let trailingBlanks = 0;
		while (collected.length > 0 && collected[collected.length - 1] === '') {
			collected.pop();
			trailingBlanks++;
		}

		if (collected.length === 0) {
			return chomp === '+' ? '\n'.repeat(trailingBlanks) : '';
		}

		const body = style === '|' ? collected.join('\n') : foldLines(collected);
		if (chomp === '-') return body;
		if (chomp === '+') return body + '\n' + '\n'.repeat(trailingBlanks);
		return body + '\n';
	}

	parseScalar(raw, lineNum) {
		const trimmed = raw.trim();
		if (trimmed === '[]') return [];
		if (trimmed === '{}') return {};
		if (trimmed.startsWith('"')) {
			const end = findClosingDoubleQuote(trimmed);
			if (end < 0) {
				throw new Error(`${this.filename}:${lineNum}: unterminated double-quoted string`);
			}
			const after = trimmed.slice(end + 1).trim();
			if (after !== '' && !after.startsWith('#')) {
				throw new Error(`${this.filename}:${lineNum}: trailing tokens after quoted string: ${after}`);
			}
			try {
				return JSON.parse(trimmed.slice(0, end + 1));
			} catch (err) {
				throw new Error(`${this.filename}:${lineNum}: invalid double-quoted string: ${err.message}`);
			}
		}
		if (trimmed.startsWith('\'')) {
			let out = '';
			let i = 1;
			while (i < trimmed.length) {
				if (trimmed[i] === '\'') {
					if (trimmed[i + 1] === '\'') {
						out += '\'';
						i += 2;
						continue;
					}
					const after = trimmed.slice(i + 1).trim();
					if (after !== '' && !after.startsWith('#')) {
						throw new Error(`${this.filename}:${lineNum}: trailing tokens after single-quoted string: ${after}`);
					}
					return out;
				}
				out += trimmed[i];
				i++;
			}
			throw new Error(`${this.filename}:${lineNum}: unterminated single-quoted string`);
		}

		const value = stripPlainComment(trimmed);
		if (value === 'null' || value === '~') return null;
		if (value === 'true') return true;
		if (value === 'false') return false;
		if (/^-?(?:0|[1-9][0-9]*)$/.test(value)) {
			const n = Number(value);
			if (Number.isSafeInteger(n)) return n;
		}
		if (/^-?(?:0|[1-9][0-9]*)\.[0-9]+(?:[eE][+-]?[0-9]+)?$/.test(value)) {
			return Number(value);
		}
		return value;
	}
}

function isSeqItem(text) {
	return text === '-' || text.startsWith('- ');
}

function isBlockScalarHeader(text) {
	return /^[|>][1-9]?[-+]?(?:\s+#.*)?$/.test(text.trim());
}

function findClosingDoubleQuote(s) {
	let escaped = false;
	for (let i = 1; i < s.length; i++) {
		const ch = s[i];
		if (escaped) {
			escaped = false;
			continue;
		}
		if (ch === '\\') {
			escaped = true;
			continue;
		}
		if (ch === '"') return i;
	}
	return -1;
}

function findMappingColon(text) {
	if (text.startsWith('"')) {
		const end = findClosingDoubleQuote(text);
		if (end < 0) return -1;
		const rest = text.slice(end + 1);
		if (rest === ':' || rest.startsWith(': ')) return end + 1;
		return -1;
	}
	if (text.startsWith('\'')) {
		let i = 1;
		while (i < text.length) {
			if (text[i] === '\'') {
				if (text[i + 1] === '\'') {
					i += 2;
					continue;
				}
				const rest = text.slice(i + 1);
				if (rest === ':' || rest.startsWith(': ')) return i + 1;
				return -1;
			}
			i++;
		}
		return -1;
	}
	for (let i = 0; i < text.length; i++) {
		if (text[i] === ':' && (i + 1 === text.length || text[i + 1] === ' ')) {
			return i;
		}
	}
	return -1;
}

function stripPlainComment(text) {
	for (let i = 0; i < text.length; i++) {
		if (text[i] === '#' && (i === 0 || text[i - 1] === ' ')) {
			return text.slice(0, i).trimEnd();
		}
	}
	return text;
}

function foldLines(lines) {
	let out = '';
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (i > 0) {
			if (line === '' || lines[i - 1] === '') out += '\n';
			else out += ' ';
		}
		out += line;
	}
	return out;
}
