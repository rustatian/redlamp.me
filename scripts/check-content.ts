// Unified zero-regex 10-gate CI content verifier and byte-for-byte metadata parity checker.
// Runs under Node.js 26 using shared Zod schemas, remark/parse5 Markdown AST, and typed glossary matcher.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';
import { findUntippedTerms } from '../shared/glossary-matcher.ts';
import {
	extractDirectiveIds,
	extractHeadings,
	extractProseSegments,
	extractPythonCodeBlocks,
	parseMarkdown,
	plainTextUtf16Length,
	startsWithLeadDirective,
	stripMathFromText,
	validateKatexInMarkdown,
	validateKatexInText,
	type ProseSegment,
} from '../shared/markdown.ts';
import {
	BaselineSchema,
	FiguresFileSchema,
	GlossarySchema,
	ProblemSchema,
	QuizSchema,
	SetSchema,
	TestsSchema,
	TopicsSchema,
	TourSchema,
	type BaselineFile,
	type Figure,
	type GlossaryFile,
	type ProblemJson,
	type QuizCard,
	type QuizJson,
	type SetJson,
	type TestCase,
	type TestsFile,
	type TopicsFile,
	type TourJson,
} from '../shared/schemas.ts';

interface GateErrors {
	'1-schema-and-parity': string[];
	'2-spoiler-teaser': string[];
	'3-citation-clarity': string[];
	'4-starter-code': string[];
	'5-statement-vs-spec': string[];
	'6-katex-csp': string[];
	'7-editorial-pedagogy': string[];
	'8-python-3.14-exec': string[];
	'9-glossary-and-ds': string[];
	'10-informal-register': string[];
}

type GateName = keyof GateErrors;

interface LoadedProblem {
	json: ProblemJson;
	tests: TestsFile;
	statement: string;
	editorial: string;
	editorialProse: string;
	figures: Figure[];
}

interface PythonStats {
	pythonVersion: string;
	problemsPassed: number;
	editorialBlocks: number;
	totalCases: number;
	generatedCases: number;
	constraintsPassed: boolean;
}

const MAX_CONTENT_FILE_BYTES = 512 * 1024;
const PYTHON_VERIFIER_TIMEOUT_MS = 12 * 60 * 1000;

const SPOILER_LOWER_SUBSTRINGS = [
	'время:',
	'память:',
	'dp[',
	'==',
	'//',
	'+=',
	'heappush',
	'deque',
	'bisect',
	'формула',
];
const SPOILER_EXACT_SUBSTRINGS = ['O(', 'C('];

const RELATIVE_CITATION_PRONOUNS = new Set(['той', 'этой', 'прошлой', 'предыдущей', 'соседней']);

const KUCHA_FORMS = new Set(['куча', 'кучи', 'куче', 'кучу', 'кучей', 'кучею', 'кучам', 'кучами', 'кучах']);
const DEK_FORMS = new Set(['дек', 'дека', 'деке', 'деку', 'деком', 'деки', 'деков', 'декам', 'деками', 'деках']);
const STEK_FORMS = new Set(['стек', 'стека', 'стеке', 'стеку', 'стеком', 'стеки', 'стеков', 'стекам', 'стеками', 'стеках']);
const RUSSIAN_DS_STEMS = [
	'массив',
	'сортировк',
	'перестановк',
	'подмножеств',
	'подмассив',
	'подпоследовательност',
	'факториал',
];

const FORMAL_WORDS = new Set([
	'вы',
	'вас',
	'вам',
	'вами',
	'ваш',
	'ваша',
	'ваше',
	'ваши',
	'вашего',
	'вашему',
	'вашим',
	'вашем',
	'вашей',
	'вашу',
	'ваших',
	'вашими',
	'введите',
	'проверьте',
	'проверте',
	'посчитайте',
	'выберите',
	'посмотрите',
	'сложите',
	'верните',
	'выведите',
	'найдите',
	'найдете',
	'определите',
	'сохраняйте',
	'прибавьте',
	'увеличьте',
	'удалите',
	'напишите',
	'сравните',
	'расположите',
	'докажите',
	'решите',
	'делите',
	'уберите',
	'разделите',
	'выпишите',
	'подставьте',
	'оцените',
	'используйте',
	'запишите',
	'продолжите',
	'укажите',
	'вычислите',
	'постройте',
	'разбейте',
	'отсортируйте',
	'переберите',
	'прочитайте',
	'считайте',
	'запомните',
	'возьмите',
	'подсчитайте',
	'замените',
	'перейдите',
	'переместите',
	'выполните',
	'переходите',
	'попробуйте',
	'представьте',
	'сделайте',
	'пропустите',
	'добавьте',
	'ответьте',
	'обновите',
	'ищите',
	'держите',
	'читайте',
	'смотрите',
	'берите',
]);

const BANNED_STATEMENT_TOKENS = ['$', '\u2013', '\u2014', '<=', '>=', '!='];

const ruWordSegmenter = new Intl.Segmenter('ru', { granularity: 'word' });

const repoRoot = path.resolve(import.meta.dirname, '..');
const contentDir = path.join(repoRoot, 'content');
const baselinePath = path.join(contentDir, '.lint-baseline.json');

const cliArgs = new Set(process.argv.slice(2));
const updateBaseline = cliArgs.has('--update-baseline');
const allowIncrease = cliArgs.has('--allow-increase');
const skipExec = cliArgs.has('--skip-exec');
const skipParity = cliArgs.has('--skip-parity');
const isCi = Boolean(process.env.CI && process.env.CI !== '0' && process.env.CI !== 'false');

function assert(cond: boolean, errors: string[], msg: string): void {
	if (!cond) errors.push(msg);
}

function readJsonValidated<T>(filePath: string, schema: z.ZodType<T>, errors: string[]): T | null {
	const rel = path.relative(repoRoot, filePath);
	let raw: unknown;
	try {
		raw = JSON.parse(readFileSync(filePath, 'utf8'));
	} catch (err) {
		errors.push(`${rel}: invalid JSON: ${err instanceof Error ? err.message : String(err)}`);
		return null;
	}
	const parsed = schema.safeParse(raw);
	if (!parsed.success) {
		for (const issue of parsed.error.issues.slice(0, 10)) {
			const loc = issue.path.length > 0 ? issue.path.join('.') : '<root>';
			errors.push(`${rel} (${loc}): ${issue.message}`);
		}
		return null;
	}
	return parsed.data;
}

function readRawJson<T>(filePath: string): T {
	return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

function resolvePython314(): string {
	for (const candidate of ['/opt/homebrew/bin/python3.14', 'python3.14', 'python3']) {
		try {
			const out = execFileSync(candidate, ['--version'], { encoding: 'utf8' }).trim();
			if (out.startsWith('Python 3.14')) return candidate;
		} catch {
			// Try next candidate.
		}
	}
	throw new Error('Python 3.14 is required for Gate 4 and Gate 8, but was not found');
}

function wordTokens(text: string): string[] {
	const tokens: string[] = [];
	for (const seg of ruWordSegmenter.segment(text)) {
		if (seg.isWordLike) tokens.push(seg.segment.toLowerCase());
	}
	return tokens;
}

function countSubstring(haystack: string, needle: string): number {
	let count = 0;
	let pos = 0;
	while (true) {
		const idx = haystack.indexOf(needle, pos);
		if (idx < 0) return count;
		count++;
		pos = idx + needle.length;
	}
}

function hasDashOrDollar(text: string): boolean {
	return text.includes('$') || text.includes('\u2013') || text.includes('\u2014');
}

function hasDash(text: string): boolean {
	return text.includes('\u2013') || text.includes('\u2014');
}

function countSpoilerIssues(teaser: string): number {
	let hits = 0;
	if ([...teaser].length > 180) hits++;
	const lower = teaser.toLowerCase();
	const hasLowerHit = SPOILER_LOWER_SUBSTRINGS.some(sub => lower.includes(sub));
	const hasExactHit = SPOILER_EXACT_SUBSTRINGS.some(sub => teaser.includes(sub));
	if (hasLowerHit || hasExactHit) hits++;
	return hits;
}

function countRelativeCitations(prose: string): number {
	const tokens = wordTokens(prose);
	let count = 0;
	for (let i = 0; i < tokens.length; i++) {
		if (!RELATIVE_CITATION_PRONOUNS.has(tokens[i])) continue;
		let nextIdx = i + 1;
		if (nextIdx < tokens.length && tokens[nextIdx] === 'же') nextIdx++;
		if (nextIdx < tokens.length && tokens[nextIdx].startsWith('лекци')) {
			count++;
		}
	}
	return count;
}

function extractExplicitCitations(prose: string): string[] {
	const citations: string[] = [];
	const lower = prose.toLowerCase();
	const marker = 'лекции «';
	let pos = 0;
	while (pos < prose.length) {
		const idx = lower.indexOf(marker, pos);
		if (idx < 0) break;
		const start = idx + marker.length;
		const end = prose.indexOf('»', start);
		if (end < 0) break;
		citations.push(prose.slice(start, end));
		pos = end + 1;
	}
	return citations;
}

function countStatementBannedTokens(prose: string): number {
	let count = 0;
	for (const token of BANNED_STATEMENT_TOKENS) {
		count += countSubstring(prose, token);
	}
	return count;
}

function findRussianDsNames(text: string): string[] {
	const tokens = wordTokens(text);
	const hits: string[] = [];
	for (let i = 0; i < tokens.length; i++) {
		const t = tokens[i];
		if (KUCHA_FORMS.has(t) || DEK_FORMS.has(t) || STEK_FORMS.has(t)) {
			hits.push(t);
			continue;
		}
		if (RUSSIAN_DS_STEMS.some(stem => t.startsWith(stem))) {
			hits.push(t);
			continue;
		}
		if (t.startsWith('хештаблиц') || t.startsWith('хэштаблиц')) {
			hits.push(t);
			continue;
		}
		const next = i + 1 < tokens.length ? tokens[i + 1] : '';
		if (!next) continue;
		if ((t === 'хеш' || t === 'хэш') && next.startsWith('таблиц')) {
			hits.push(`${t}-${next}`);
		} else if ((t.startsWith('двоичн') || t.startsWith('бинарн')) && next.startsWith('поиск')) {
			hits.push(`${t} ${next}`);
		} else if ((t === 'два' || t === 'двух' || t === 'двумя') && next.startsWith('указател')) {
			hits.push(`${t} ${next}`);
		} else if (t.startsWith('скользящ') && next.startsWith('окн')) {
			hits.push(`${t} ${next}`);
		} else if (t.startsWith('динамическ') && next.startsWith('программирован')) {
			hits.push(`${t} ${next}`);
		}
	}
	return hits;
}

function countFormalTokens(text: string): number {
	let count = 0;
	for (const tok of wordTokens(text)) {
		if (FORMAL_WORDS.has(tok)) count++;
	}
	return count;
}

function countFormalInSegments(segments: ProseSegment[]): number {
	let count = 0;
	for (const seg of segments) {
		if (seg.allowPluralDialogue) continue;
		count += countFormalTokens(seg.text);
	}
	return count;
}

function figureTexts(figures: Figure[]): string {
	const parts: string[] = [];
	for (const fig of figures) {
		parts.push(fig.title);
		for (const frame of fig.frames) {
			parts.push(frame.caption);
			for (const row of frame.rows) {
				if (row.label) parts.push(row.label);
			}
		}
	}
	return parts.join('\n');
}

function quizCardTexts(card: QuizCard): string[] {
	if (card.type === 'short') {
		return [card.prompt, card.explain, ...Object.values(card.commonMistakes ?? {}), card.wrongHint];
	}
	return [card.prompt, ...card.options, card.explain, ...card.optionExplains];
}

function checkUntippedHardWords(
	text: string,
	where: string,
	glossary: GlossaryFile,
	errors: string[],
): void {
	const missing = findUntippedTerms(text, glossary.auditTerms, glossary.entries);
	if (missing.length > 0) {
		errors.push(`${where}: untipped hard words: ${missing.slice(0, 5).join(', ')}`);
	}
}

function checkRussianDsNames(text: string, where: string, errors: string[]): void {
	const hits = findRussianDsNames(text);
	if (hits.length > 0) {
		errors.push(`${where}: Russian DS names: ${hits.slice(0, 5).join(', ')}`);
	}
}

function assertContentFileSizeCap(rootDir: string, errors: string[]): void {
	const stack = [rootDir];
	while (stack.length > 0) {
		const dir = stack.pop();
		if (!dir) continue;
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const full = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				stack.push(full);
				continue;
			}
			const size = statSync(full).size;
			if (size > MAX_CONTENT_FILE_BYTES) {
				errors.push(`${path.relative(repoRoot, full)}: ${size} bytes exceeds ${MAX_CONTENT_FILE_BYTES}-byte cap`);
			}
		}
	}
}

function validateTopics(gates: GateErrors): { topicsFile: TopicsFile | null; canonicalTopics: Set<string> } {
	const errors = gates['1-schema-and-parity'];
	const topicsFile = readJsonValidated(path.join(contentDir, 'topics.json'), TopicsSchema, errors);
	const canonicalTopics = new Set<string>();
	if (!topicsFile) return { topicsFile: null, canonicalTopics };

	const seenKeys = new Set<string>();
	assert(topicsFile.topics.length === 56, errors, `topics.json has ${topicsFile.topics.length} topics, want 56`);
	for (const topic of topicsFile.topics) {
		const key = topic.name.toLowerCase();
		assert(!seenKeys.has(key), errors, `topics.json: duplicate name/alias ${topic.name}`);
		seenKeys.add(key);
		canonicalTopics.add(topic.name);
		for (const alias of topic.aliases) {
			const aKey = alias.normalize('NFC').toLowerCase();
			assert(!seenKeys.has(aKey), errors, `topics.json: duplicate alias ${alias}`);
			seenKeys.add(aKey);
		}
	}
	assert(canonicalTopics.has('Breadth-First Search'), errors, 'topics.json: missing Breadth-First Search');
	assert(
		topicsFile.contextualAliases.length === 3,
		errors,
		`topics.json: expected 3 contextualAliases, got ${topicsFile.contextualAliases.length}`,
	);
	for (const rule of topicsFile.contextualAliases) {
		assert(
			canonicalTopics.has(rule.canonical),
			errors,
			`topics.json: contextualAlias ${rule.alias} targets unknown topic ${rule.canonical}`,
		);
	}
	return { topicsFile, canonicalTopics };
}

function validateGlossary(gates: GateErrors, actualBaseline: BaselineFile): GlossaryFile | null {
	const schemaErrors = gates['1-schema-and-parity'];
	const glossary = readJsonValidated(path.join(contentDir, 'glossary.json'), GlossarySchema, schemaErrors);
	if (!glossary) return null;

	assert(
		glossary.entries.length >= 212,
		schemaErrors,
		`glossary.json has ${glossary.entries.length} entries, want >= 212`,
	);
	const seenIds = new Set<string>();
	for (const entry of glossary.entries) {
		assert(!seenIds.has(entry.id), schemaErrors, `glossary.json: duplicate id ${entry.id}`);
		seenIds.add(entry.id);
		if (hasDash(entry.tip)) {
			gates['9-glossary-and-ds'].push(`glossary.json/${entry.id}: tip contains en-dash or em-dash`);
		}
		const selfMissing = findUntippedTerms(entry.tip, glossary.auditTerms, [entry]);
		if (selfMissing.length > 0) {
			gates['9-glossary-and-ds'].push(
				`glossary.json/${entry.id}: tip has untipped hard words: ${selfMissing.join(', ')}`,
			);
		}
		const formalCount = countFormalTokens(stripMathFromText(entry.tip));
		if (formalCount > 0) {
			actualBaseline.formalRegister[`glossary:${entry.id}`] = formalCount;
		}
	}
	return glossary;
}

function validateProblems(
	canonicalTopics: Set<string>,
	glossary: GlossaryFile | null,
	gates: GateErrors,
	actualBaseline: BaselineFile,
): { problemsBySlug: Map<string, LoadedProblem>; pythonTasks: Record<string, unknown>[] } {
	const problemsRoot = path.join(contentDir, 'problems');
	const problemDirs = readdirSync(problemsRoot, { withFileTypes: true })
		.filter(d => d.isDirectory())
		.map(d => d.name)
		.sort();
	assert(
		problemDirs.length === 508,
		gates['1-schema-and-parity'],
		`expected 508 problem directories, found ${problemDirs.length}`,
	);

	const problemsBySlug = new Map<string, LoadedProblem>();
	const pythonTasks: Record<string, unknown>[] = [];

	for (const slug of problemDirs) {
		const dir = path.join(problemsRoot, slug);
		const pJson = readJsonValidated(path.join(dir, 'problem.json'), ProblemSchema, gates['1-schema-and-parity']);
		const figs = readJsonValidated(path.join(dir, 'figures.json'), FiguresFileSchema, gates['1-schema-and-parity']);
		const tests = readJsonValidated(path.join(dir, 'tests.json'), TestsSchema, gates['1-schema-and-parity']);
		const stmtMd = readFileSync(path.join(dir, 'statement.md'), 'utf8');
		const edMd = readFileSync(path.join(dir, 'editorial.md'), 'utf8');
		const starterPath = path.join(dir, 'starter.py');
		const refPath = path.join(dir, 'reference.py');

		assert(existsSync(refPath), gates['1-schema-and-parity'], `${slug}: missing reference.py`);
		assert(existsSync(starterPath), gates['4-starter-code'], `${slug}: missing starter.py`);
		if (existsSync(starterPath)) {
			const starterCode = readFileSync(starterPath, 'utf8');
			assert(starterCode.trim().length > 0, gates['4-starter-code'], `${slug}: blank starter.py`);
		}
		if (!pJson || !figs || !tests) continue;

		assert(pJson.slug === slug, gates['1-schema-and-parity'], `${slug}: problem.json slug ${pJson.slug} != directory`);
		for (const topic of pJson.topics) {
			assert(canonicalTopics.has(topic), gates['1-schema-and-parity'], `${slug}: unknown topic ${topic}`);
		}

		let checkerPath: string | null = null;
		if (pJson.spec.checker) {
			checkerPath = path.join(dir, 'checker.py');
			assert(
				existsSync(checkerPath),
				gates['1-schema-and-parity'],
				`${slug}: missing checker.py for checker ${pJson.spec.checker}`,
			);
		}

		const stmtTree = parseMarkdown(stmtMd);
		const edTree = parseMarkdown(edMd);
		const stmtHeadings = extractHeadings(stmtTree);
		const edHeadings = extractHeadings(edTree);
		const stmtSegments = extractProseSegments(stmtTree);
		const edSegments = extractProseSegments(edTree);
		const stmtProse = stmtSegments.map(s => s.text).join('\n');
		const edProse = edSegments.map(s => s.text).join('\n');

		// Gate 1: statement headings & tests.json contract
		for (let ei = 1; ei <= tests.examples.length; ei++) {
			assert(
				stmtHeadings.some(h => h.depth === 3 && h.text === `Пример ${ei}`),
				gates['1-schema-and-parity'],
				`${slug}: statement.md missing ### Пример ${ei}`,
			);
		}
		assert(
			stmtHeadings.some(h => h.depth === 3 && h.text === 'Ограничения'),
			gates['1-schema-and-parity'],
			`${slug}: statement.md missing ### Ограничения`,
		);
		if (pJson.spec.mode === 'stdio') {
			assert(
				stmtHeadings.some(h => h.depth === 3 && h.text === 'Входные данные') &&
					stmtHeadings.some(h => h.depth === 3 && h.text === 'Выходные данные'),
				gates['1-schema-and-parity'],
				`${slug}: stdio statement missing input/output headings`,
			);
		}

		const isSet = pJson.pools.includes('set');
		if (isSet) {
			assert(
				tests.standard.length >= 4 && tests.standard.length <= 6,
				gates['1-schema-and-parity'],
				`${slug}: set standard tests ${tests.standard.length} not in 4..6`,
			);
			assert(
				tests.hidden.length === 0,
				gates['1-schema-and-parity'],
				`${slug}: set tests.json hidden must be empty`,
			);
		} else {
			assert(
				tests.standard.length === tests.examples.length,
				gates['1-schema-and-parity'],
				`${slug}: non-set standard length != examples length`,
			);
			assert(
				tests.hidden.length >= 5 && tests.hidden.length <= 16,
				gates['1-schema-and-parity'],
				`${slug}: non-set hidden tests ${tests.hidden.length} not in 5..16`,
			);
			for (const tc of tests.hidden) {
				assert(
					Buffer.byteLength(tc.input, 'utf8') <= 4096 && Buffer.byteLength(tc.expected, 'utf8') <= 4096,
					gates['1-schema-and-parity'],
					`${slug}: hidden test exceeds 4096 bytes`,
				);
			}
		}
		if (pJson.spec.mode === 'stdio') {
			for (const tc of [...tests.examples, ...tests.standard, ...tests.hidden]) {
				assert(
					tc.input.endsWith('\n') && tc.expected.trim().length > 0,
					gates['1-schema-and-parity'],
					`${slug}: invalid stdio test input/expected`,
				);
			}
		}

		// Figures contract
		assert(figs.length >= 1, gates['1-schema-and-parity'], `${slug}: editorial must have >= 1 figure`);
		const edFigIds = extractDirectiveIds(edTree, 'figure');
		const wantFigIds = figs.map(f => f.id);
		assert(new Set(wantFigIds).size === wantFigIds.length, gates['1-schema-and-parity'], `${slug}: duplicate figure IDs`);
		assert(
			JSON.stringify(edFigIds) === JSON.stringify(wantFigIds),
			gates['7-editorial-pedagogy'],
			`${slug}: ::figure IDs ${JSON.stringify(edFigIds)} != figures.json ${JSON.stringify(wantFigIds)}`,
		);

		// Gate 2: Spoiler gate on teaser
		const spoilerHits = countSpoilerIssues(pJson.teaser);
		if (spoilerHits > 0) actualBaseline.spoilerTeaser[slug] = spoilerHits;

		// Gate 3: Relative citation clarity on editorial
		const edRelHits = countRelativeCitations(edProse);
		if (edRelHits > 0) actualBaseline.citationClarity[`editorial:${slug}`] = edRelHits;

		// Gate 5: Banned punctuation in statement prose
		const stmtBanned = countStatementBannedTokens(stmtProse);
		if (stmtBanned > 0) actualBaseline.statementVsSpec[slug] = stmtBanned;

		// Gate 6: KaTeX strict CSP via parse5 DOM traversal
		gates['6-katex-csp'].push(...validateKatexInMarkdown(stmtTree, `problems/${slug}/statement.md`));
		gates['6-katex-csp'].push(...validateKatexInMarkdown(edTree, `problems/${slug}/editorial.md`));

		// Gate 7: Editorial pedagogy gate
		assert(
			!edHeadings.some(h => h.depth === 2),
			gates['7-editorial-pedagogy'],
			`${slug}: editorial.md uses ## heading (only ### allowed)`,
		);
		const edLen = plainTextUtf16Length(edTree);
		assert(
			edLen < 12000,
			gates['7-editorial-pedagogy'],
			`${slug}: editorial length ${edLen} >= 12000 UTF-16 chars`,
		);
		const edCodeBlocks = extractPythonCodeBlocks(edTree);
		assert(edCodeBlocks.length >= 1, gates['7-editorial-pedagogy'], `${slug}: editorial has 0 python blocks`);
		const timeCount = countSubstring(edMd, 'Время:');
		const memCount = countSubstring(edMd, 'Дополнительная память:');
		assert(
			timeCount >= edCodeBlocks.length && memCount >= edCodeBlocks.length && edMd.includes('O('),
			gates['7-editorial-pedagogy'],
			`${slug}: missing Время:/Дополнительная память:/O(`,
		);
		if (hasDashOrDollar(edMd) || hasDashOrDollar(JSON.stringify(figs))) {
			gates['7-editorial-pedagogy'].push(`${slug}: editorial or figures contain $, en-dash, or em-dash`);
		}
		if (!edHeadings.some(h => h.depth === 3 && h.text === 'Типичные ошибки')) {
			actualBaseline.editorialMissingMistakes[slug] = 1;
		}

		// Gate 9: Glossary coverage & English DS naming
		const figText = figureTexts(figs);
		if (glossary) {
			checkUntippedHardWords(edProse, `editorial/${slug}`, glossary, gates['9-glossary-and-ds']);
		}
		checkRussianDsNames(`${edProse}\n${figText}`, `editorial/${slug}`, gates['9-glossary-and-ds']);
		if (isSet) {
			if (glossary) {
				checkUntippedHardWords(stmtProse, `statement/${slug}`, glossary, gates['9-glossary-and-ds']);
				checkUntippedHardWords(
					stripMathFromText(pJson.complexityNote ?? ''),
					`complexityNote/${slug}`,
					glossary,
					gates['9-glossary-and-ds'],
				);
				for (const hint of pJson.hints) {
					checkUntippedHardWords(stripMathFromText(hint), `hints/${slug}`, glossary, gates['9-glossary-and-ds']);
				}
			}
			checkRussianDsNames(
				`${stmtProse}\n${pJson.complexityNote ?? ''}\n${pJson.teaser}`,
				`set-task/${slug}`,
				gates['9-glossary-and-ds'],
			);
		}

		// Gate 10: Informal register (with AST-preserved allow-plural: dialogue exemptions)
		const stmtFormal = countFormalInSegments(stmtSegments);
		if (stmtFormal > 0) actualBaseline.formalRegister[`statement:${slug}`] = stmtFormal;
		const edFormal = countFormalInSegments(edSegments);
		if (edFormal > 0) actualBaseline.formalRegister[`editorial:${slug}`] = edFormal;
		const metaText = stripMathFromText([pJson.teaser, pJson.complexityNote ?? '', ...pJson.hints].join('\n'));
		const metaFormal = countFormalTokens(metaText);
		if (metaFormal > 0) actualBaseline.formalRegister[`meta:${slug}`] = metaFormal;

		problemsBySlug.set(slug, { json: pJson, tests, statement: stmtMd, editorial: edMd, editorialProse: edProse, figures: figs });

		// Deduplicate cases for Python 3.14 Gate 4 + Gate 8 verification.
		const seenInputs = new Set<string>();
		const allCases: TestCase[] = [];
		for (const tc of [...tests.examples, ...tests.standard, ...tests.hidden]) {
			if (!seenInputs.has(tc.input)) {
				seenInputs.add(tc.input);
				allCases.push(tc);
			}
		}
		pythonTasks.push({
			slug,
			spec: pJson.spec,
			starterPath,
			referencePath: refPath,
			editorialBlocks: edCodeBlocks,
			cases: allCases,
			isSet,
			checkerPath,
			libDir: path.join(contentDir, '_lib'),
		});
	}

	return { problemsBySlug, pythonTasks };
}

function validateSets(
	canonicalTopics: Set<string>,
	glossary: GlossaryFile | null,
	problemsBySlug: Map<string, LoadedProblem>,
	gates: GateErrors,
	actualBaseline: BaselineFile,
): {
	sets: SetJson[];
	quizzesByDeck: Map<string, QuizJson>;
	lessonFiguresByDeck: Map<string, Figure[]>;
	totalCards: number;
	totalLessonFigures: number;
} {
	const setsRoot = path.join(contentDir, 'sets');
	const setDirs = readdirSync(setsRoot, { withFileTypes: true })
		.filter(d => d.isDirectory())
		.map(d => d.name)
		.sort();

	const sets: SetJson[] = [];
	for (const dir of setDirs) {
		const parsed = readJsonValidated(path.join(setsRoot, dir, 'set.json'), SetSchema, gates['1-schema-and-parity']);
		if (parsed) sets.push(parsed);
	}
	sets.sort((a, b) => a.order - b.order);
	assert(sets.length === 13, gates['1-schema-and-parity'], `expected 13 sets, found ${sets.length}`);

	const validSetTitles = new Set(sets.map(s => s.title));
	const seenGroups = new Set<string>();
	let prevGroup = '';
	const earlierChapters = new Set<string>();
	const seenTaskOwner = new Map<string, string>();
	const seenCardIds = new Set<string>();
	const seenLessonFigIds = new Set<string>();
	const quizzesByDeck = new Map<string, QuizJson>();
	const lessonFiguresByDeck = new Map<string, Figure[]>();

	for (let sIdx = 0; sIdx < sets.length; sIdx++) {
		const set = sets[sIdx];
		const setDir = path.join(setsRoot, set.slug);
		assert(set.order === sIdx + 1, gates['1-schema-and-parity'], `set ${set.slug}: order ${set.order} != ${sIdx + 1}`);
		if (set.group !== prevGroup && seenGroups.has(set.group)) {
			gates['1-schema-and-parity'].push(`set ${set.slug}: non-contiguous repeated group ${set.group}`);
		}
		seenGroups.add(set.group);
		prevGroup = set.group;

		for (const topic of set.topics) {
			assert(canonicalTopics.has(topic), gates['1-schema-and-parity'], `set ${set.slug}: unknown topic ${topic}`);
		}
		if (glossary) {
			checkUntippedHardWords(stripMathFromText(set.summary), `set/${set.slug} summary`, glossary, gates['9-glossary-and-ds']);
		}
		checkRussianDsNames(`${set.summary}\n${set.title}`, `set/${set.slug}`, gates['9-glossary-and-ds']);

		const setUrls = new Set<string>();
		const seenChapSlugs = new Set<string>();

		for (let cIdx = 0; cIdx < set.chapters.length; cIdx++) {
			const ch = set.chapters[cIdx];
			const deck = `${set.slug}-${ch.number}`;
			assert(ch.number === cIdx + 1, gates['1-schema-and-parity'], `${deck}: non-sequential chapter number`);
			assert(!seenChapSlugs.has(ch.slug), gates['1-schema-and-parity'], `${deck}: duplicate chapter slug ${ch.slug}`);
			seenChapSlugs.add(ch.slug);

			const seenPrereq = new Set<string>();
			for (const pr of ch.prerequisites) {
				const prKey = `${pr.set}/${pr.chapter}`;
				assert(
					earlierChapters.has(prKey),
					gates['1-schema-and-parity'],
					`${deck}: prerequisite ${prKey} is not an earlier chapter`,
				);
				assert(
					!(pr.set === set.slug && pr.chapter === ch.number - 1),
					gates['1-schema-and-parity'],
					`${deck}: prerequisite cannot name previous chapter of same set`,
				);
				assert(!seenPrereq.has(prKey), gates['1-schema-and-parity'], `${deck}: duplicate prerequisite ${prKey}`);
				seenPrereq.add(prKey);
			}
			earlierChapters.add(`${set.slug}/${ch.number}`);

			for (const link of ch.links) {
				assert(!setUrls.has(link.url), gates['1-schema-and-parity'], `${deck}: duplicate link URL ${link.url}`);
				setUrls.add(link.url);
			}

			const lessonMd = readFileSync(path.join(setDir, ch.file), 'utf8');
			const figs = readJsonValidated(path.join(setDir, ch.figures), FiguresFileSchema, gates['1-schema-and-parity']);
			const quiz = readJsonValidated(path.join(setDir, ch.quiz), QuizSchema, gates['1-schema-and-parity']);
			if (!figs || !quiz) continue;

			quizzesByDeck.set(deck, quiz);
			lessonFiguresByDeck.set(deck, figs);

			const lessonTree = parseMarkdown(lessonMd);
			const lessonSegments = extractProseSegments(lessonTree);
			const lessonProse = lessonSegments.map(s => s.text).join('\n');

			assert(startsWithLeadDirective(lessonTree), gates['1-schema-and-parity'], `${deck}: lesson must start with :::lead`);
			assert(
				plainTextUtf16Length(lessonTree) < 24000,
				gates['7-editorial-pedagogy'],
				`${deck}: lesson exceeds 24000 UTF-16 chars`,
			);

			const minTasks = (quiz.exercises?.length ?? 0) > 0 ? 0 : 3;
			assert(
				ch.tasks.length >= minTasks && ch.tasks.length <= 5,
				gates['1-schema-and-parity'],
				`${deck}: task count ${ch.tasks.length} not in ${minTasks}..5`,
			);
			for (const taskSlug of ch.tasks) {
				const prob = problemsBySlug.get(taskSlug);
				assert(
					prob !== undefined && prob.json.pools.includes('set'),
					gates['1-schema-and-parity'],
					`${deck}: unknown or non-set task ${taskSlug}`,
				);
				assert(
					!seenTaskOwner.has(taskSlug),
					gates['1-schema-and-parity'],
					`${deck}: task ${taskSlug} already owned by ${seenTaskOwner.get(taskSlug)}`,
				);
				seenTaskOwner.set(taskSlug, deck);
			}

			const figPlaceholders = extractDirectiveIds(lessonTree, 'figure');
			assert(
				JSON.stringify(figPlaceholders) === JSON.stringify(figs.map(f => f.id)),
				gates['1-schema-and-parity'],
				`${deck}: lesson ::figure mismatch`,
			);
			for (const fig of figs) {
				assert(!seenLessonFigIds.has(fig.id), gates['1-schema-and-parity'], `${deck}: duplicate lesson figure ID ${fig.id}`);
				seenLessonFigIds.add(fig.id);
			}

			const exPlaceholders = extractDirectiveIds(lessonTree, 'exercise');
			const exIds = (quiz.exercises ?? []).map(e => e.id);
			assert(JSON.stringify(exPlaceholders) === JSON.stringify(exIds), gates['1-schema-and-parity'], `${deck}: ::exercise IDs mismatch`);

			for (const card of quiz.cards) {
				assert(!seenCardIds.has(card.id), gates['1-schema-and-parity'], `${deck}: duplicate card ID ${card.id}`);
				seenCardIds.add(card.id);
			}

			// Gate 3: Citations on lesson prose
			const lessonRel = countRelativeCitations(lessonProse);
			if (lessonRel > 0) actualBaseline.citationClarity[`lesson:${deck}`] = lessonRel;
			for (const cited of extractExplicitCitations(lessonProse)) {
				assert(
					validSetTitles.has(cited),
					gates['3-citation-clarity'],
					`${deck}: citation «${cited}» does not match any set title`,
				);
			}

			// Gate 6: KaTeX strict CSP on lesson & quiz cards
			gates['6-katex-csp'].push(...validateKatexInMarkdown(lessonTree, `sets/${set.slug}/${ch.file}`));
			for (const card of quiz.cards) {
				for (const text of quizCardTexts(card)) {
					if (text) gates['6-katex-csp'].push(...validateKatexInText(text, `${deck}/${card.id}`));
				}
			}

			// Gate 9: Glossary & Russian DS names on lesson, summary, figures, and quiz cards
			if (glossary) {
				checkUntippedHardWords(lessonProse, `lesson/${deck}`, glossary, gates['9-glossary-and-ds']);
				checkUntippedHardWords(stripMathFromText(ch.summary), `chapter-summary/${deck}`, glossary, gates['9-glossary-and-ds']);
				for (const card of quiz.cards) {
					for (const ct of quizCardTexts(card)) {
						checkUntippedHardWords(stripMathFromText(ct), `quiz/${deck}/${card.id}`, glossary, gates['9-glossary-and-ds']);
					}
				}
			}
			const allCardText = quiz.cards.flatMap(quizCardTexts).join('\n');
			checkRussianDsNames(
				`${lessonProse}\n${ch.summary}\n${allCardText}\n${figureTexts(figs)}`,
				`set/${deck}`,
				gates['9-glossary-and-ds'],
			);

			// Gate 10: Informal register on lessons and quiz cards
			const lFormal = countFormalInSegments(lessonSegments);
			if (lFormal > 0) actualBaseline.formalRegister[`lesson:${deck}`] = lFormal;
			const qFormal = countFormalTokens(stripMathFromText(allCardText));
			if (qFormal > 0) actualBaseline.formalRegister[`quiz:${deck}`] = qFormal;
		}
	}

	// Gate 3: Validate explicit citations in editorials against validSetTitles
	for (const [slug, data] of problemsBySlug) {
		for (const cited of extractExplicitCitations(data.editorialProse)) {
			assert(
				validSetTitles.has(cited),
				gates['3-citation-clarity'],
				`editorial/${slug}: citation «${cited}» does not match any set title`,
			);
		}
	}

	return {
		sets,
		quizzesByDeck,
		lessonFiguresByDeck,
		totalCards: seenCardIds.size,
		totalLessonFigures: seenLessonFigIds.size,
	};
}

function validateTours(problemsBySlug: Map<string, LoadedProblem>, gates: GateErrors): TourJson[] {
	const toursRoot = path.join(contentDir, 'tours');
	const tourFiles = readdirSync(toursRoot)
		.filter(f => f.endsWith('.json'))
		.sort();
	const tours: TourJson[] = [];
	for (const file of tourFiles) {
		const parsed = readJsonValidated(path.join(toursRoot, file), TourSchema, gates['1-schema-and-parity']);
		if (parsed) tours.push(parsed);
	}
	tours.sort((a, b) => a.order - b.order);
	assert(tours.length === 2, gates['1-schema-and-parity'], `expected 2 tours, found ${tours.length}`);
	for (let i = 0; i < tours.length; i++) {
		const t = tours[i];
		assert(t.order === i + 1, gates['1-schema-and-parity'], `tour ${t.slug}: order ${t.order} != ${i + 1}`);
		for (const ref of t.problems) {
			const prob = problemsBySlug.get(ref.slug);
			assert(
				prob !== undefined && prob.json.pools.includes('poleno'),
				gates['1-schema-and-parity'],
				`tour ${t.slug}: unknown or non-poleno problem ${ref.slug}`,
			);
		}
	}
	return tours;
}

// ---------- Byte-for-Byte Parity Verification Against Go Golden Files ----------

interface GoldenSet {
	slug: string;
	title: string;
	group: string;
	summary: string;
	topics: string[];
	chapters: {
		title: string;
		summary: string;
		prerequisites?: { set: string; chapter: number }[];
		tasks: {
			url: string;
			number?: number;
			title: string;
			difficulty: string;
			topics: string[];
			note: string;
			tests: {
				mode: string;
				method?: string;
				check?: string;
				order?: string;
				ignoreCase?: boolean;
				cases: { input: string; expected: string }[];
			};
		}[];
		cards: {
			id: string;
			type: string;
			prompt: string;
			code?: string;
			options?: string[];
			answer: number | string;
			explain: string;
			optionExplains?: string[];
			commonMistakes?: Record<string, string>;
			wrongHint?: string;
		}[];
		links: { title: string; url: string; source: string }[];
		figures?: {
			id: string;
			title: string;
			frames: {
				caption: string;
				rows: {
					cells: (number | string)[];
					pointers?: Record<string, number>;
				}[];
			}[];
		}[];
	}[];
}

interface GoBankProblem {
	slug: string;
	title: string;
	rating: number;
	topics: string[];
	ignoreCase: boolean;
	examples: { input: string; output: string }[];
	tests: { input: string; output: string }[];
}

interface GoPolenoTour {
	slug: string;
	title: string;
	source: string;
	problems: {
		slug: string;
		letter: string;
		title: string;
		rating: number;
		checker?: string;
		examples: { input: string; output: string }[];
		tests: { input: string; output: string }[];
	}[];
}

function goSlugFromUrl(rawUrl: string): string {
	const u = new URL(rawUrl);
	const segs = u.pathname.split('/').filter(Boolean);
	if (u.hostname.endsWith('leetcode.com') && segs[0] === 'problems' && segs[1]) {
		return segs[1];
	}
	if (u.hostname.endsWith('codeforces.com')) {
		if (segs[0] === 'problemset' && segs[1] === 'problem' && segs[2] && segs[3]) {
			return `cf-${segs[2]}-${segs[3].toLowerCase()}`;
		}
		if (segs[0] === 'contest' && segs[1] && segs[2] === 'problem' && segs[3]) {
			return `cf-${segs[1]}-${segs[3].toLowerCase()}`;
		}
	}
	throw new Error(`cannot derive slug from ${rawUrl}`);
}

function verifySetsGoldenParity(
	sets: SetJson[],
	quizzesByDeck: Map<string, QuizJson>,
	lessonFiguresByDeck: Map<string, Figure[]>,
	problemsBySlug: Map<string, LoadedProblem>,
	errors: string[],
): void {
	const setsJsonPath = path.join(repoRoot, 'backend', 'internal', 'sets', 'settest', 'sets.json');
	if (!existsSync(setsJsonPath)) {
		errors.push('parity: missing golden file backend/internal/sets/settest/sets.json');
		return;
	}

	const goldenSets = readRawJson<GoldenSet[]>(setsJsonPath);
	assert(sets.length === goldenSets.length, errors, `parity: sets count ${sets.length} != ${goldenSets.length}`);

	let totalDecks = 0;
	let totalCards = 0;
	let totalLessonFigs = 0;
	for (let i = 0; i < Math.min(sets.length, goldenSets.length); i++) {
		const got = sets[i];
		const want = goldenSets[i];
		assert(got.slug === want.slug, errors, `parity: set[${i}] slug ${got.slug} != ${want.slug}`);
		assert(got.title === want.title, errors, `parity: set ${got.slug} title mismatch`);
		assert(got.group === want.group, errors, `parity: set ${got.slug} group mismatch`);
		assert(got.summary === want.summary, errors, `parity: set ${got.slug} summary mismatch`);
		assert(JSON.stringify(got.topics) === JSON.stringify(want.topics), errors, `parity: set ${got.slug} topics mismatch`);
		assert(got.chapters.length === want.chapters.length, errors, `parity: set ${got.slug} chapters length mismatch`);

		for (let c = 0; c < Math.min(got.chapters.length, want.chapters.length); c++) {
			const gCh = got.chapters[c];
			const wCh = want.chapters[c];
			const deck = `${got.slug}-${c + 1}`;
			const expectedDeckTitle = `${want.title}, глава ${c + 1}`;
			totalDecks++;
			assert(gCh.number === c + 1, errors, `parity: ${deck} chapter number ${gCh.number} != ${c + 1}`);
			assert(gCh.title === wCh.title, errors, `parity: ${deck} title mismatch`);
			assert(`${got.title}, глава ${gCh.number}` === expectedDeckTitle, errors, `parity: ${deck} deck title mismatch`);
			assert(gCh.summary === wCh.summary, errors, `parity: ${deck} summary mismatch`);
			assert(
				JSON.stringify(gCh.prerequisites) === JSON.stringify(wCh.prerequisites ?? []),
				errors,
				`parity: ${deck} prerequisites mismatch`,
			);
			assert(JSON.stringify(gCh.links) === JSON.stringify(wCh.links), errors, `parity: ${deck} links mismatch`);

			const wantSlugs = wCh.tasks.map(t => goSlugFromUrl(t.url));
			assert(JSON.stringify(gCh.tasks) === JSON.stringify(wantSlugs), errors, `parity: ${deck} task slugs mismatch`);

			for (const wTask of wCh.tasks) {
				const slug = goSlugFromUrl(wTask.url);
				const exported = problemsBySlug.get(slug);
				assert(exported !== undefined, errors, `parity: missing exported set task ${slug}`);
				if (!exported) continue;
				const p = exported.json;
				assert(p.title === wTask.title, errors, `parity: ${slug} title mismatch`);
				assert(p.difficulty === wTask.difficulty, errors, `parity: ${slug} difficulty mismatch`);
				assert(p.source.url === wTask.url, errors, `parity: ${slug} url mismatch`);
				const pNumber = p.source.kind === 'leetcode' ? (p.source.number ?? null) : null;
				assert(pNumber === (wTask.number ?? null), errors, `parity: ${slug} number mismatch`);
				assert(JSON.stringify(p.topics) === JSON.stringify(wTask.topics), errors, `parity: ${slug} topics mismatch`);
				assert(
					p.complexityNote === wTask.note,
					errors,
					`parity: ${slug} complexityNote does not preserve task.Note byte-for-byte`,
				);
				assert(p.spec.mode === wTask.tests.mode, errors, `parity: ${slug} spec.mode mismatch`);
				if (p.spec.mode === 'call') {
					assert(p.spec.method === wTask.tests.method, errors, `parity: ${slug} spec.method mismatch`);
					assert((p.spec.check ?? '') === (wTask.tests.check ?? ''), errors, `parity: ${slug} spec.check mismatch`);
					assert((p.spec.order ?? '') === (wTask.tests.order ?? ''), errors, `parity: ${slug} spec.order mismatch`);
				} else {
					assert(
						Boolean(p.spec.ignoreCase) === Boolean(wTask.tests.ignoreCase),
						errors,
						`parity: ${slug} spec.ignoreCase mismatch`,
					);
				}
				assert(
					JSON.stringify(exported.tests.standard) === JSON.stringify(wTask.tests.cases),
					errors,
					`parity: ${slug} standard test cases mismatch`,
				);
			}

			const quiz = quizzesByDeck.get(deck);
			assert(quiz !== undefined, errors, `parity: missing quiz for ${deck}`);
			if (quiz) {
				totalCards += quiz.cards.length;
				assert(quiz.cards.length === wCh.cards.length, errors, `parity: ${deck} card count mismatch`);
				for (let k = 0; k < Math.min(quiz.cards.length, wCh.cards.length); k++) {
					const gc = quiz.cards[k];
					const wc = wCh.cards[k];
					assert(gc.id === wc.id, errors, `parity: ${deck} card[${k}] id mismatch`);
					assert(gc.type === wc.type, errors, `parity: ${deck}/${gc.id} type mismatch`);
					assert(gc.prompt === wc.prompt, errors, `parity: ${deck}/${gc.id} prompt mismatch`);
					assert(gc.answer === wc.answer, errors, `parity: ${deck}/${gc.id} answer mismatch`);
					assert(gc.explain === wc.explain, errors, `parity: ${deck}/${gc.id} explain mismatch`);
					const gcCode = gc.type === 'code' ? gc.code : '';
					assert(gcCode === (wc.code ?? ''), errors, `parity: ${deck}/${gc.id} code mismatch`);
					const gcOptions = gc.type === 'short' ? [] : gc.options;
					assert(JSON.stringify(gcOptions) === JSON.stringify(wc.options ?? []), errors, `parity: ${deck}/${gc.id} options mismatch`);
					const gcOptExp = gc.type === 'short' ? [] : gc.optionExplains;
					assert(
						JSON.stringify(gcOptExp) === JSON.stringify(wc.optionExplains ?? []),
						errors,
						`parity: ${deck}/${gc.id} optionExplains mismatch`,
					);
					const gcMistakes = gc.type === 'short' ? (gc.commonMistakes ?? {}) : {};
					assert(
						JSON.stringify(gcMistakes) === JSON.stringify(wc.commonMistakes ?? {}),
						errors,
						`parity: ${deck}/${gc.id} commonMistakes mismatch`,
					);
					const gcWrongHint = gc.type === 'short' ? gc.wrongHint : '';
					assert(gcWrongHint === (wc.wrongHint ?? ''), errors, `parity: ${deck}/${gc.id} wrongHint mismatch`);
				}
			}

			const figs = lessonFiguresByDeck.get(deck) ?? [];
			const wFigs = wCh.figures ?? [];
			totalLessonFigs += figs.length;
			assert(figs.length === wFigs.length, errors, `parity: ${deck} figure count ${figs.length} != ${wFigs.length}`);
			for (let f = 0; f < Math.min(figs.length, wFigs.length); f++) {
				const gf = figs[f];
				const wf = wFigs[f];
				assert(gf.id === wf.id, errors, `parity: ${deck} figure[${f}] id mismatch`);
				assert(gf.title === wf.title, errors, `parity: ${deck}/${gf.id} title mismatch`);
				assert(gf.frames.length === wf.frames.length, errors, `parity: ${deck}/${gf.id} frame count mismatch`);
				for (let fr = 0; fr < Math.min(gf.frames.length, wf.frames.length); fr++) {
					assert(gf.frames[fr].caption === wf.frames[fr].caption, errors, `parity: ${deck}/${gf.id} frame[${fr}] caption mismatch`);
					const gRows = gf.frames[fr].rows;
					const wRows = wf.frames[fr].rows;
					assert(gRows.length === wRows.length, errors, `parity: ${deck}/${gf.id} frame[${fr}] row count mismatch`);
					for (let r = 0; r < Math.min(gRows.length, wRows.length); r++) {
						const rawPtrs = wRows[r].pointers;
						const wPtrs = rawPtrs ? Object.entries(rawPtrs) : undefined;
						assert(
							JSON.stringify(gRows[r].pointers ?? null) === JSON.stringify(wPtrs ?? null),
							errors,
							`parity: ${deck}/${gf.id} frame[${fr}] row[${r}] pointer order mismatch`,
						);
						assert(
							JSON.stringify(gRows[r].cells) === JSON.stringify(wRows[r].cells),
							errors,
							`parity: ${deck}/${gf.id} frame[${fr}] row[${r}] cells mismatch`,
						);
					}
				}
			}
		}
	}
	assert(totalDecks === 48, errors, `parity: total quiz decks ${totalDecks} != 48`);
	assert(totalCards === 376, errors, `parity: total quiz cards ${totalCards} != 376`);
	assert(totalLessonFigs === 117, errors, `parity: total lesson figures ${totalLessonFigs} != 117`);
}

function verifyBankGoldenParity(problemsBySlug: Map<string, LoadedProblem>, errors: string[]): void {
	const bankDir = path.join(repoRoot, 'backend', 'internal', 'bank');
	if (!existsSync(bankDir)) {
		errors.push('parity(bank): missing golden directory backend/internal/bank');
		return;
	}
	const bankFiles = readdirSync(bankDir)
		.filter(f => f.startsWith('problems-') && f.endsWith('.json'))
		.sort();
	assert(bankFiles.length > 0, errors, 'parity(bank): no problems-*.json files found');
	let bankCount = 0;
	for (const file of bankFiles) {
		const items = readRawJson<GoBankProblem[]>(path.join(bankDir, file));
		for (const w of items) {
			bankCount++;
			const exp = problemsBySlug.get(w.slug);
			assert(exp !== undefined, errors, `parity(bank): missing ${w.slug}`);
			if (!exp) continue;
			assert(exp.json.title === w.title, errors, `parity(bank): ${w.slug} title mismatch`);
			assert(exp.json.rating === w.rating, errors, `parity(bank): ${w.slug} rating mismatch`);
			assert(JSON.stringify(exp.json.topics) === JSON.stringify(w.topics), errors, `parity(bank): ${w.slug} topics mismatch`);
			assert(
				exp.json.spec.mode === 'stdio' && Boolean(exp.json.spec.ignoreCase) === w.ignoreCase,
				errors,
				`parity(bank): ${w.slug} ignoreCase mismatch`,
			);
			const wantEx = w.examples.map(e => ({ input: e.input, expected: e.output }));
			const wantHid = w.tests.map(t => ({ input: t.input, expected: t.output }));
			assert(JSON.stringify(exp.tests.examples) === JSON.stringify(wantEx), errors, `parity(bank): ${w.slug} examples mismatch`);
			assert(JSON.stringify(exp.tests.hidden) === JSON.stringify(wantHid), errors, `parity(bank): ${w.slug} hidden mismatch`);
		}
	}
	assert(bankCount === 298, errors, `parity(bank): count ${bankCount} != 298`);
}

function verifyPolenoGoldenParity(
	tours: TourJson[],
	problemsBySlug: Map<string, LoadedProblem>,
	errors: string[],
): void {
	const polenoPath = path.join(repoRoot, 'backend', 'internal', 'poleno', 'tours-001.json');
	if (!existsSync(polenoPath)) {
		errors.push('parity(poleno): missing golden file backend/internal/poleno/tours-001.json');
		return;
	}
	const wantTours = readRawJson<GoPolenoTour[]>(polenoPath);
	assert(tours.length === wantTours.length, errors, `parity(poleno): tours count ${tours.length} != ${wantTours.length}`);
	for (let i = 0; i < Math.min(tours.length, wantTours.length); i++) {
		const gt = tours[i];
		const wt = wantTours[i];
		assert(
			gt.slug === wt.slug && gt.title === wt.title && gt.source === wt.source,
			errors,
			`parity(poleno): tour ${gt.slug} metadata mismatch`,
		);
		assert(gt.problems.length === wt.problems.length, errors, `parity(poleno): tour ${gt.slug} problem count mismatch`);
		for (let j = 0; j < Math.min(gt.problems.length, wt.problems.length); j++) {
			const gp = gt.problems[j];
			const wp = wt.problems[j];
			assert(gp.slug === wp.slug && gp.letter === wp.letter, errors, `parity(poleno): tour ${gt.slug} problem[${j}] mismatch`);
			const exp = problemsBySlug.get(wp.slug);
			assert(exp !== undefined, errors, `parity(poleno): missing problem ${wp.slug}`);
			if (!exp) continue;
			assert(exp.json.title === wp.title && exp.json.rating === wp.rating, errors, `parity(poleno): ${wp.slug} title/rating mismatch`);
			assert((exp.json.spec.checker ?? '') === (wp.checker ?? ''), errors, `parity(poleno): ${wp.slug} checker mismatch`);
			const wantEx = wp.examples.map(e => ({ input: e.input, expected: e.output }));
			const wantHid = wp.tests.map(t => ({ input: t.input, expected: t.output }));
			assert(JSON.stringify(exp.tests.examples) === JSON.stringify(wantEx), errors, `parity(poleno): ${wp.slug} examples mismatch`);
			assert(JSON.stringify(exp.tests.hidden) === JSON.stringify(wantHid), errors, `parity(poleno): ${wp.slug} hidden mismatch`);
		}
	}
}

function runPythonChecks(pythonTasks: Record<string, unknown>[], gates: GateErrors): PythonStats {
	const stats: PythonStats = {
		pythonVersion: 'skipped',
		problemsPassed: 0,
		editorialBlocks: 0,
		totalCases: 0,
		generatedCases: 0,
		constraintsPassed: false,
	};
	if (skipExec) return stats;

	const pythonBin = resolvePython314();
	const verifyPy = path.join(repoRoot, 'scripts', 'verify-python.py');
	const constraintsTestPath = path.join(contentDir, '_lib', 'constraints_test.py');
	const proc = spawnSync(pythonBin, ['-I', '-B', verifyPy], {
		input: JSON.stringify({ tasks: pythonTasks, constraintsTestPath }),
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024,
		timeout: PYTHON_VERIFIER_TIMEOUT_MS,
	});
	if (proc.error || proc.signal !== null || proc.status !== 0) {
		const reason = [
			`status=${String(proc.status)}`,
			proc.signal ? `signal=${proc.signal}` : '',
			proc.error ? `error=${proc.error.message}` : '',
			proc.stderr ? `stderr=${proc.stderr.trim()}` : '',
		]
			.filter(Boolean)
			.join(' ');
		const msg = `verify-python.py failed (${reason})`;
		gates['4-starter-code'].push(msg);
		gates['8-python-3.14-exec'].push(msg);
		return stats;
	}

	let pyOut: {
		pythonVersion: string;
		results: {
			slug: string;
			starterErrors: string[];
			execErrors: string[];
			editorialBlockCount: number;
			caseCount: number;
			generatedCount: number;
		}[];
		constraintsTest: { exitCode: number; stdout: string; stderr: string };
	};
	try {
		pyOut = JSON.parse(proc.stdout) as typeof pyOut;
	} catch (err) {
		const msg = `verify-python.py returned invalid JSON: ${err instanceof Error ? err.message : String(err)}`;
		gates['4-starter-code'].push(msg);
		gates['8-python-3.14-exec'].push(msg);
		return stats;
	}

	stats.pythonVersion = pyOut.pythonVersion;
	for (const res of pyOut.results) {
		for (const se of res.starterErrors) gates['4-starter-code'].push(`${res.slug}: ${se}`);
		for (const ee of res.execErrors) gates['8-python-3.14-exec'].push(`${res.slug}: ${ee}`);
		if (res.execErrors.length === 0) stats.problemsPassed++;
		stats.editorialBlocks += res.editorialBlockCount;
		stats.totalCases += res.caseCount;
		stats.generatedCases += res.generatedCount;
	}
	stats.constraintsPassed = pyOut.constraintsTest.exitCode === 0;
	if (!stats.constraintsPassed) {
		gates['8-python-3.14-exec'].push(`constraints_test.py failed:\n${pyOut.constraintsTest.stderr}`);
	}
	return stats;
}

function sortRecord(rec: Record<string, number>): Record<string, number> {
	const out: Record<string, number> = {};
	for (const key of Object.keys(rec).sort()) {
		if (rec[key] > 0) out[key] = rec[key];
	}
	return out;
}

function checkBaselineBucket(
	bucketName: keyof BaselineFile,
	actual: Record<string, number>,
	baseline: BaselineFile,
	errors: string[],
): void {
	const allowed = baseline[bucketName] ?? {};
	for (const key of Object.keys(actual).sort()) {
		const count = actual[key];
		const limit = allowed[key] ?? 0;
		if (count > limit) {
			errors.push(`[${bucketName}] ${key}: ${count} violation(s) exceeds baseline ${limit}`);
		}
	}
	for (const key of Object.keys(allowed).sort()) {
		const count = actual[key] ?? 0;
		const limit = allowed[key];
		if (count < limit) {
			errors.push(
				`[${bucketName}] ${key}: stale baseline headroom ${limit} -> ${count} (run pnpm run check:content -- --update-baseline)`,
			);
		}
	}
}

function evaluateBaseline(actualBaseline: BaselineFile, gates: GateErrors): BaselineFile {
	const sortedActual: BaselineFile = {
		spoilerTeaser: sortRecord(actualBaseline.spoilerTeaser),
		citationClarity: sortRecord(actualBaseline.citationClarity),
		statementVsSpec: sortRecord(actualBaseline.statementVsSpec),
		editorialMissingMistakes: sortRecord(actualBaseline.editorialMissingMistakes),
		formalRegister: sortRecord(actualBaseline.formalRegister),
	};

	const bucketToGate: { bucket: keyof BaselineFile; gate: GateName }[] = [
		{ bucket: 'spoilerTeaser', gate: '2-spoiler-teaser' },
		{ bucket: 'citationClarity', gate: '3-citation-clarity' },
		{ bucket: 'statementVsSpec', gate: '5-statement-vs-spec' },
		{ bucket: 'editorialMissingMistakes', gate: '7-editorial-pedagogy' },
		{ bucket: 'formalRegister', gate: '10-informal-register' },
	];

	if (updateBaseline) {
		if (!allowIncrease && existsSync(baselinePath)) {
			const existing = readJsonValidated(baselinePath, BaselineSchema, gates['1-schema-and-parity']);
			if (existing) {
				let increased = false;
				for (const { bucket, gate } of bucketToGate) {
					const prev = existing[bucket] ?? {};
					const next = sortedActual[bucket];
					for (const key of Object.keys(next).sort()) {
						const prevLimit = prev[key] ?? 0;
						if (next[key] > prevLimit) {
							increased = true;
							gates[gate].push(
								`[${bucket}] ${key}: cannot increase baseline ${prevLimit} -> ${next[key]} without --allow-increase`,
							);
						}
					}
				}
				if (increased) return sortedActual;
			}
		}
		writeFileSync(baselinePath, JSON.stringify(sortedActual, null, 2) + '\n', 'utf8');
		return sortedActual;
	}

	if (!existsSync(baselinePath)) {
		gates['1-schema-and-parity'].push('missing content/.lint-baseline.json (run with --update-baseline --allow-increase to initialize)');
		return sortedActual;
	}

	const baseline = readJsonValidated(baselinePath, BaselineSchema, gates['1-schema-and-parity']);
	if (!baseline) return sortedActual;

	for (const { bucket, gate } of bucketToGate) {
		checkBaselineBucket(bucket, sortedActual[bucket], baseline, gates[gate]);
	}
	return sortedActual;
}

function main(): void {
	if (isCi && skipExec) {
		console.error('FAIL: --skip-exec is not allowed when CI is set');
		process.exit(1);
	}
	if (isCi && skipParity) {
		console.error('FAIL: --skip-parity is not allowed when CI is set');
		process.exit(1);
	}

	const gates: GateErrors = {
		'1-schema-and-parity': [],
		'2-spoiler-teaser': [],
		'3-citation-clarity': [],
		'4-starter-code': [],
		'5-statement-vs-spec': [],
		'6-katex-csp': [],
		'7-editorial-pedagogy': [],
		'8-python-3.14-exec': [],
		'9-glossary-and-ds': [],
		'10-informal-register': [],
	};

	const actualBaseline: BaselineFile = {
		spoilerTeaser: {},
		citationClarity: {},
		statementVsSpec: {},
		editorialMissingMistakes: {},
		formalRegister: {},
	};

	assertContentFileSizeCap(contentDir, gates['1-schema-and-parity']);
	const { canonicalTopics } = validateTopics(gates);
	const glossary = validateGlossary(gates, actualBaseline);
	const { problemsBySlug, pythonTasks } = validateProblems(canonicalTopics, glossary, gates, actualBaseline);
	const { sets, quizzesByDeck, lessonFiguresByDeck, totalCards, totalLessonFigures } = validateSets(
		canonicalTopics,
		glossary,
		problemsBySlug,
		gates,
		actualBaseline,
	);
	const tours = validateTours(problemsBySlug, gates);

	if (!skipParity) {
		verifySetsGoldenParity(sets, quizzesByDeck, lessonFiguresByDeck, problemsBySlug, gates['1-schema-and-parity']);
		verifyBankGoldenParity(problemsBySlug, gates['1-schema-and-parity']);
		verifyPolenoGoldenParity(tours, problemsBySlug, gates['1-schema-and-parity']);
	}

	const pyStats = runPythonChecks(pythonTasks, gates);
	const sortedActual = evaluateBaseline(actualBaseline, gates);

	const sumValues = (r: Record<string, number>): number => Object.values(r).reduce((a, b) => a + b, 0);
	console.log('check-content summary:');
	console.log(
		`  problems=${problemsBySlug.size} sets=${sets.length} chapters=${quizzesByDeck.size} cards=${totalCards} lessonFigures=${totalLessonFigures} tours=${tours.length}`,
	);
	console.log(
		`  python=${pyStats.pythonVersion} parity=${pyStats.problemsPassed}/${problemsBySlug.size} editorialBlocks=${pyStats.editorialBlocks} uniqueCases=${pyStats.totalCases} generatedCases=${pyStats.generatedCases} constraintsTest=${skipExec ? 'SKIP' : pyStats.constraintsPassed ? 'PASS' : 'FAIL'}`,
	);
	console.log(
		`  baseline: spoilerTeaser=${Object.keys(sortedActual.spoilerTeaser).length} (${sumValues(sortedActual.spoilerTeaser)}), citationClarity=${Object.keys(sortedActual.citationClarity).length} (${sumValues(sortedActual.citationClarity)}), statementVsSpec=${Object.keys(sortedActual.statementVsSpec).length} (${sumValues(sortedActual.statementVsSpec)}), editorialMissingMistakes=${Object.keys(sortedActual.editorialMissingMistakes).length}, formalRegister=${Object.keys(sortedActual.formalRegister).length} (${sumValues(sortedActual.formalRegister)})`,
	);

	const skippedGates = new Set<GateName>(skipExec ? ['4-starter-code', '8-python-3.14-exec'] : []);
	let failed = false;
	for (const gate of Object.keys(gates) as GateName[]) {
		const errs = gates[gate];
		if (errs.length > 0) {
			failed = true;
			console.error(`\nFAIL [${gate}] (${errs.length} issue(s)):`);
			for (const err of errs.slice(0, 30)) console.error(`  - ${err}`);
			if (errs.length > 30) console.error(`  ... and ${errs.length - 30} more`);
		} else if (skippedGates.has(gate)) {
			console.log(`  SKIP [${gate}]`);
		} else {
			console.log(`  PASS [${gate}]`);
		}
	}
	if (failed) process.exit(1);
}

main();
