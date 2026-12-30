// Unified zero-regex 10-gate CI content verifier.
// Runs under Node.js 26 using shared Zod schemas, remark/parse5 Markdown AST, and typed glossary matcher.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';
import { findUntippedTerms } from '../shared/glossary-matcher.ts';
import { validateKatexInMarkdown, validateKatexInText } from '../shared/katex-validate.ts';
import { validateMarkdownHtmlSafety } from '../shared/markdown-html.ts';
import {
	extractDirectiveIds,
	extractHeadings,
	extractProseSegments,
	extractPythonCodeBlocks,
	parseMarkdown,
	plainTextUtf16Length,
	startsWithLeadDirective,
	type ProseSegment,
} from '../shared/markdown.ts';
import { stripMathFromText } from '../shared/math-segments.ts';
import {
	countOccurrences,
	FiguresFileSchema,
	GlossarySchema,
	isLearningPool,
	ProblemSchema,
	QuizSchema,
	SetSchema,
	TestsSchema,
	TopicsSchema,
	TopkaSetSchema,
	TourSchema,
	type FigureJson,
	type GlossaryFile,
	type InlineExercise,
	type ProblemJson,
	type QuizCardJson,
	type QuizJson,
	type SetChapter,
	type SetJson,
	type TestCaseJson,
	type TestsFile,
	type TopkaSetJson,
	type TourJson,
} from '../shared/schemas.ts';

interface LoadedProblem {
	json: ProblemJson;
	tests: TestsFile;
	editorialProse: string;
}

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

const cliArgs = new Set(process.argv.slice(2));
const skipExec = cliArgs.has('--skip-exec');
const isCi = Boolean(process.env.CI && process.env.CI !== '0' && process.env.CI !== 'false');

function assert(cond: boolean, errors: string[], msg: string): void {
	if (!cond) errors.push(msg);
}

function readTextIfPresent(filePath: string, errors: string[]): string | null {
	if (!existsSync(filePath)) {
		errors.push(`${path.relative(repoRoot, filePath)}: missing required file`);
		return null;
	}
	return readFileSync(filePath, 'utf8');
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

function hasDashOrDollar(text: string): boolean {
	return text.includes('$') || text.includes('\u2013') || text.includes('\u2014');
}

function hasDash(text: string): boolean {
	return text.includes('\u2013') || text.includes('\u2014');
}

function checkSpoilerTeaser(teaser: string, where: string, errors: string[]): void {
	const length = [...teaser].length;
	if (length > 180) {
		errors.push(`${where}: teaser length ${length} exceeds 180 characters`);
	}
	const lower = teaser.toLowerCase();
	const matched: string[] = [];
	for (const sub of SPOILER_LOWER_SUBSTRINGS) {
		if (lower.includes(sub)) matched.push(sub);
	}
	for (const sub of SPOILER_EXACT_SUBSTRINGS) {
		if (teaser.includes(sub)) matched.push(sub);
	}
	if (matched.length > 0) {
		errors.push(`${where}: teaser contains spoiler token(s): ${matched.join(', ')}`);
	}
}

function checkRelativeCitations(segments: ProseSegment[], where: string, errors: string[]): void {
	for (const seg of segments) {
		const tokens = wordTokens(seg.text);
		for (let i = 0; i < tokens.length; i++) {
			if (!RELATIVE_CITATION_PRONOUNS.has(tokens[i])) continue;
			let nextIdx = i + 1;
			if (nextIdx < tokens.length && tokens[nextIdx] === 'же') nextIdx++;
			if (nextIdx < tokens.length && tokens[nextIdx].startsWith('лекци')) {
				const phrase = tokens.slice(i, nextIdx + 1).join(' ');
				errors.push(`${where}:${seg.line}: relative lecture citation "${phrase}"`);
			}
		}
	}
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

function checkStatementBannedTokens(segments: ProseSegment[], where: string, errors: string[]): void {
	for (const seg of segments) {
		for (const token of BANNED_STATEMENT_TOKENS) {
			if (seg.text.includes(token)) {
				errors.push(`${where}:${seg.line}: banned statement token ${JSON.stringify(token)}`);
			}
		}
	}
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

function findFormalTokens(text: string): string[] {
	const hits: string[] = [];
	for (const tok of wordTokens(text)) {
		if (FORMAL_WORDS.has(tok)) hits.push(tok);
	}
	return hits;
}

function checkFormalText(text: string, where: string, errors: string[]): void {
	const hits = findFormalTokens(text);
	if (hits.length > 0) {
		errors.push(`${where}: formal register word(s): ${hits.slice(0, 5).join(', ')}`);
	}
}

function checkFormalSegments(segments: ProseSegment[], where: string, errors: string[]): void {
	for (const seg of segments) {
		if (seg.allowPluralDialogue) continue;
		const hits = findFormalTokens(seg.text);
		if (hits.length > 0) {
			errors.push(`${where}:${seg.line}: formal register word(s): ${hits.slice(0, 5).join(', ')}`);
		}
	}
}

function figureTextEntries(figures: FigureJson[]): { label: string; text: string }[] {
	const entries: { label: string; text: string }[] = [];
	for (const fig of figures) {
		entries.push({ label: `${fig.id}.title`, text: fig.title });
		for (let fi = 0; fi < fig.frames.length; fi++) {
			const frame = fig.frames[fi];
			entries.push({ label: `${fig.id}.frame[${fi}].caption`, text: frame.caption });
			for (let ri = 0; ri < frame.rows.length; ri++) {
				const row = frame.rows[ri];
				if (row.label) {
					entries.push({ label: `${fig.id}.frame[${fi}].row[${ri}].label`, text: row.label });
				}
			}
		}
	}
	return entries;
}

function figureTexts(figures: FigureJson[]): string {
	return figureTextEntries(figures)
		.map(entry => entry.text)
		.join('\n');
}

function quizCardTexts(card: QuizCardJson): string[] {
	if (card.type === 'short') {
		return [card.prompt, card.explain, ...Object.values(card.commonMistakes ?? {}), card.wrongHint];
	}
	return [card.prompt, ...card.options, card.explain, ...card.optionExplains];
}

function exerciseTextEntries(ex: InlineExercise): { field: string; text: string }[] {
	return [
		{ field: 'question', text: ex.question },
		{ field: 'answer', text: ex.answer },
		{ field: 'hint', text: ex.hint },
		{ field: 'explanation', text: ex.explanation },
	];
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

function validateTopics(gates: GateErrors): Set<string> {
	const errors = gates['1-schema-and-parity'];
	const topicsFile = readJsonValidated(path.join(contentDir, 'topics.json'), TopicsSchema, errors);
	const canonicalTopics = new Set<string>();
	if (!topicsFile) return canonicalTopics;

	const seenKeys = new Set<string>();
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
	for (const rule of topicsFile.contextualAliases) {
		assert(
			canonicalTopics.has(rule.canonical),
			errors,
			`topics.json: contextualAlias ${rule.alias} targets unknown topic ${rule.canonical}`,
		);
	}
	return canonicalTopics;
}

function validateGlossary(gates: GateErrors): GlossaryFile | null {
	const schemaErrors = gates['1-schema-and-parity'];
	const glossary = readJsonValidated(path.join(contentDir, 'glossary.json'), GlossarySchema, schemaErrors);
	if (!glossary) return null;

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
		checkFormalText(stripMathFromText(entry.tip), `glossary.json/${entry.id}`, gates['10-informal-register']);
	}
	return glossary;
}

function validateOneProblem(
	slug: string,
	problemsRoot: string,
	canonicalTopics: Set<string>,
	glossary: GlossaryFile | null,
	gates: GateErrors,
): { loaded: LoadedProblem; pythonTask: Record<string, unknown> } | null {
	const dir = path.join(problemsRoot, slug);
	const pJson = readJsonValidated(path.join(dir, 'problem.json'), ProblemSchema, gates['1-schema-and-parity']);
	const figs = readJsonValidated(path.join(dir, 'figures.json'), FiguresFileSchema, gates['1-schema-and-parity']);
	const tests = readJsonValidated(path.join(dir, 'tests.json'), TestsSchema, gates['1-schema-and-parity']);
	const stmtMd = readTextIfPresent(path.join(dir, 'statement.md'), gates['1-schema-and-parity']);
	const edMd = readTextIfPresent(path.join(dir, 'editorial.md'), gates['1-schema-and-parity']);
	const starterPath = path.join(dir, 'starter.py');
	const refPath = path.join(dir, 'reference.py');

	assert(existsSync(refPath), gates['1-schema-and-parity'], `${slug}: missing reference.py`);
	assert(existsSync(starterPath), gates['4-starter-code'], `${slug}: missing starter.py`);
	if (existsSync(starterPath)) {
		const starterCode = readFileSync(starterPath, 'utf8');
		assert(starterCode.trim().length > 0, gates['4-starter-code'], `${slug}: blank starter.py`);
	}
	if (!pJson || !figs || !tests || stmtMd === null || edMd === null) return null;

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

	const isSet = isLearningPool(pJson.pools);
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

	assert(figs.length >= 1, gates['1-schema-and-parity'], `${slug}: editorial must have >= 1 figure`);
	const edFigIds = extractDirectiveIds(edTree, 'figure');
	const wantFigIds = figs.map(f => f.id);
	assert(new Set(wantFigIds).size === wantFigIds.length, gates['1-schema-and-parity'], `${slug}: duplicate figure IDs`);
	assert(
		JSON.stringify(edFigIds) === JSON.stringify(wantFigIds),
		gates['7-editorial-pedagogy'],
		`${slug}: ::figure IDs ${JSON.stringify(edFigIds)} != figures.json ${JSON.stringify(wantFigIds)}`,
	);

	checkSpoilerTeaser(pJson.teaser, `problems/${slug}/problem.json`, gates['2-spoiler-teaser']);
	checkRelativeCitations(edSegments, `problems/${slug}/editorial.md`, gates['3-citation-clarity']);
	checkStatementBannedTokens(stmtSegments, `problems/${slug}/statement.md`, gates['5-statement-vs-spec']);

	gates['6-katex-csp'].push(...validateKatexInMarkdown(stmtTree, `problems/${slug}/statement.md`));
	gates['6-katex-csp'].push(...validateKatexInMarkdown(edTree, `problems/${slug}/editorial.md`));
	gates['6-katex-csp'].push(...validateMarkdownHtmlSafety(stmtTree, `problems/${slug}/statement.md`));
	gates['6-katex-csp'].push(...validateMarkdownHtmlSafety(edTree, `problems/${slug}/editorial.md`));
	gates['6-katex-csp'].push(...validateKatexInText(pJson.teaser, `problems/${slug}/problem.json#teaser`));
	if (pJson.complexityNote) {
		gates['6-katex-csp'].push(
			...validateKatexInText(pJson.complexityNote, `problems/${slug}/problem.json#complexityNote`),
		);
	}
	for (let hi = 0; hi < pJson.hints.length; hi++) {
		gates['6-katex-csp'].push(...validateKatexInText(pJson.hints[hi], `problems/${slug}/problem.json#hints[${hi}]`));
	}
	for (const entry of figureTextEntries(figs)) {
		gates['6-katex-csp'].push(...validateKatexInText(entry.text, `problems/${slug}/figures.json#${entry.label}`));
	}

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
	const timeCount = countOccurrences(edMd, 'Время:');
	const memCount = countOccurrences(edMd, 'Дополнительная память:');
	assert(
		timeCount >= edCodeBlocks.length && memCount >= edCodeBlocks.length && edMd.includes('O('),
		gates['7-editorial-pedagogy'],
		`${slug}: missing Время:/Дополнительная память:/O(`,
	);
	if (hasDashOrDollar(edMd) || hasDashOrDollar(JSON.stringify(figs))) {
		gates['7-editorial-pedagogy'].push(`${slug}: editorial or figures contain $, en-dash, or em-dash`);
	}
	assert(
		edHeadings.some(h => h.depth === 3 && h.text === 'Типичные ошибки'),
		gates['7-editorial-pedagogy'],
		`${slug}: editorial.md missing ### Типичные ошибки`,
	);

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

	checkFormalSegments(stmtSegments, `problems/${slug}/statement.md`, gates['10-informal-register']);
	checkFormalSegments(edSegments, `problems/${slug}/editorial.md`, gates['10-informal-register']);
	const metaText = stripMathFromText([pJson.teaser, pJson.complexityNote ?? '', ...pJson.hints].join('\n'));
	checkFormalText(metaText, `problems/${slug}/problem.json`, gates['10-informal-register']);

	const seenInputs = new Set<string>();
	const allCases: TestCaseJson[] = [];
	for (const tc of [...tests.examples, ...tests.standard, ...tests.hidden]) {
		if (!seenInputs.has(tc.input)) {
			seenInputs.add(tc.input);
			allCases.push(tc);
		}
	}

	return {
		loaded: { json: pJson, tests, editorialProse: edProse },
		pythonTask: {
			slug,
			spec: pJson.spec,
			starterPath,
			referencePath: refPath,
			editorialBlocks: edCodeBlocks,
			cases: allCases,
			isSet,
			checkerPath,
		},
	};
}

function validateProblems(
	canonicalTopics: Set<string>,
	glossary: GlossaryFile | null,
	gates: GateErrors,
): { problemsBySlug: Map<string, LoadedProblem>; pythonTasks: Record<string, unknown>[] } {
	const problemsRoot = path.join(contentDir, 'problems');
	const problemDirs = readdirSync(problemsRoot, { withFileTypes: true })
		.filter(d => d.isDirectory())
		.map(d => d.name)
		.sort();
	assert(
		problemDirs.length >= 1,
		gates['1-schema-and-parity'],
		`expected at least 1 problem directory, found ${problemDirs.length}`,
	);

	const problemsBySlug = new Map<string, LoadedProblem>();
	const pythonTasks: Record<string, unknown>[] = [];
	for (const slug of problemDirs) {
		const res = validateOneProblem(slug, problemsRoot, canonicalTopics, glossary, gates);
		if (!res) continue;
		problemsBySlug.set(slug, res.loaded);
		pythonTasks.push(res.pythonTask);
	}
	return { problemsBySlug, pythonTasks };
}

interface SetValidationState {
	track: 'set' | 'topka';
	contentFolder: 'sets' | 'topka';
	validSetTitles: Set<string>;
	earlierChapters: Set<string>;
	seenTaskOwner: Map<string, string>;
	seenCardIds: Set<string>;
	seenLessonFigIds: Set<string>;
	quizzesByDeck: Map<string, QuizJson>;
	lessonFiguresByDeck: Map<string, FigureJson[]>;
	glossary: GlossaryFile | null;
	problemsBySlug: Map<string, LoadedProblem>;
	gates: GateErrors;
}

interface ChapterValidationTarget {
	set: SetJson;
	setDir: string;
	chapter: SetChapter;
	index: number;
	setUrls: Set<string>;
	seenChapSlugs: Set<string>;
}

function validateOneChapter(target: ChapterValidationTarget, state: SetValidationState): void {
	const { set, setDir, chapter: ch, index: cIdx, setUrls, seenChapSlugs } = target;
	const { glossary, problemsBySlug, gates } = state;
	const deck = `${set.slug}-${ch.number}`;
	assert(ch.number === cIdx + 1, gates['1-schema-and-parity'], `${deck}: non-sequential chapter number`);
	assert(!seenChapSlugs.has(ch.slug), gates['1-schema-and-parity'], `${deck}: duplicate chapter slug ${ch.slug}`);
	seenChapSlugs.add(ch.slug);

	const seenPrereq = new Set<string>();
	for (const pr of ch.prerequisites) {
		const prKey = `${pr.set}/${pr.chapter}`;
		assert(
			state.earlierChapters.has(prKey),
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
	state.earlierChapters.add(`${set.slug}/${ch.number}`);

	for (const link of ch.links) {
		assert(!setUrls.has(link.url), gates['1-schema-and-parity'], `${deck}: duplicate link URL ${link.url}`);
		setUrls.add(link.url);
	}

	const lessonMd = readTextIfPresent(path.join(setDir, ch.file), gates['1-schema-and-parity']);
	const figs = readJsonValidated(path.join(setDir, ch.figures), FiguresFileSchema, gates['1-schema-and-parity']);
	const quiz = readJsonValidated(path.join(setDir, ch.quiz), QuizSchema, gates['1-schema-and-parity']);
	if (lessonMd === null || !figs || !quiz) return;

	state.quizzesByDeck.set(deck, quiz);
	state.lessonFiguresByDeck.set(deck, figs);

	const lessonTree = parseMarkdown(lessonMd);
	const folder = state.contentFolder;
	gates['6-katex-csp'].push(...validateMarkdownHtmlSafety(lessonTree, `${folder}/${set.slug}/${ch.file}`));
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
			prob !== undefined && prob.json.pools.includes(state.track),
			gates['1-schema-and-parity'],
			`${deck}: unknown or non-${state.track} task ${taskSlug}`,
		);
		assert(
			!state.seenTaskOwner.has(taskSlug),
			gates['1-schema-and-parity'],
			`${deck}: task ${taskSlug} already owned by ${state.seenTaskOwner.get(taskSlug)}`,
		);
		state.seenTaskOwner.set(taskSlug, deck);
	}

	const figPlaceholders = extractDirectiveIds(lessonTree, 'figure');
	assert(
		JSON.stringify(figPlaceholders) === JSON.stringify(figs.map(f => f.id)),
		gates['1-schema-and-parity'],
		`${deck}: lesson ::figure mismatch`,
	);
	for (const fig of figs) {
		assert(!state.seenLessonFigIds.has(fig.id), gates['1-schema-and-parity'], `${deck}: duplicate lesson figure ID ${fig.id}`);
		state.seenLessonFigIds.add(fig.id);
	}

	const exPlaceholders = extractDirectiveIds(lessonTree, 'exercise');
	const exercises = quiz.exercises ?? [];
	const exIds = exercises.map(e => e.id);
	assert(JSON.stringify(exPlaceholders) === JSON.stringify(exIds), gates['1-schema-and-parity'], `${deck}: ::exercise IDs mismatch`);

	for (const card of quiz.cards) {
		assert(!state.seenCardIds.has(card.id), gates['1-schema-and-parity'], `${deck}: duplicate card ID ${card.id}`);
		state.seenCardIds.add(card.id);
	}

	checkRelativeCitations(lessonSegments, `${folder}/${set.slug}/${ch.file}`, gates['3-citation-clarity']);
	for (const cited of extractExplicitCitations(lessonProse)) {
		assert(
			state.validSetTitles.has(cited),
			gates['3-citation-clarity'],
			`${deck}: citation «${cited}» does not match any ${state.track} set title`,
		);
	}

	gates['6-katex-csp'].push(...validateKatexInMarkdown(lessonTree, `${folder}/${set.slug}/${ch.file}`));
	for (const entry of figureTextEntries(figs)) {
		gates['6-katex-csp'].push(...validateKatexInText(entry.text, `${folder}/${set.slug}/${ch.figures}#${entry.label}`));
	}
	for (const card of quiz.cards) {
		for (const text of quizCardTexts(card)) {
			if (text) gates['6-katex-csp'].push(...validateKatexInText(text, `${deck}/${card.id}`));
		}
	}
	for (const ex of exercises) {
		for (const { field, text } of exerciseTextEntries(ex)) {
			const where = `${deck}/exercise/${ex.id}.${field}`;
			gates['6-katex-csp'].push(...validateKatexInText(text, where));
			const plain = stripMathFromText(text);
			if (glossary) {
				checkUntippedHardWords(plain, where, glossary, gates['9-glossary-and-ds']);
			}
			checkRussianDsNames(plain, where, gates['9-glossary-and-ds']);
			checkFormalText(plain, where, gates['10-informal-register']);
		}
	}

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
		`${state.track}/${deck}`,
		gates['9-glossary-and-ds'],
	);

	checkFormalSegments(lessonSegments, `${state.contentFolder}/${set.slug}/${ch.file}`, gates['10-informal-register']);
	checkFormalText(stripMathFromText(allCardText), `quiz/${deck}`, gates['10-informal-register']);
}

function validateSets(
	canonicalTopics: Set<string>,
	glossary: GlossaryFile | null,
	problemsBySlug: Map<string, LoadedProblem>,
	gates: GateErrors,
): {
	sets: SetJson[];
	seenSetSlugs: Set<string>;
	quizzesByDeck: Map<string, QuizJson>;
	lessonFiguresByDeck: Map<string, FigureJson[]>;
	seenCardIds: Set<string>;
	seenLessonFigIds: Set<string>;
	totalCards: number;
	totalLessonFigures: number;
} {
	const setsRoot = path.join(contentDir, 'sets');
	const setDirs = readdirSync(setsRoot, { withFileTypes: true })
		.filter(d => d.isDirectory())
		.map(d => d.name)
		.sort();

	const sets: SetJson[] = [];
	const seenSetSlugs = new Set<string>();
	for (const dir of setDirs) {
		const parsed = readJsonValidated(path.join(setsRoot, dir, 'set.json'), SetSchema, gates['1-schema-and-parity']);
		if (parsed) {
			assert(parsed.slug === dir, gates['1-schema-and-parity'], `set ${dir}: set.json slug ${parsed.slug} != directory`);
			assert(!seenSetSlugs.has(parsed.slug), gates['1-schema-and-parity'], `set ${parsed.slug}: duplicate set slug`);
			seenSetSlugs.add(parsed.slug);
			sets.push(parsed);
		}
	}
	sets.sort((a, b) => a.order - b.order);
	assert(sets.length >= 1, gates['1-schema-and-parity'], `expected at least 1 set, found ${sets.length}`);

	const state: SetValidationState = {
		track: 'set',
		contentFolder: 'sets',
		validSetTitles: new Set(sets.map(s => s.title)),
		earlierChapters: new Set<string>(),
		seenTaskOwner: new Map<string, string>(),
		seenCardIds: new Set<string>(),
		seenLessonFigIds: new Set<string>(),
		quizzesByDeck: new Map<string, QuizJson>(),
		lessonFiguresByDeck: new Map<string, FigureJson[]>(),
		glossary,
		problemsBySlug,
		gates,
	};
	const seenGroups = new Set<string>();
	let prevGroup = '';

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
			validateOneChapter(
				{ set, setDir, chapter: set.chapters[cIdx], index: cIdx, setUrls, seenChapSlugs },
				state,
			);
		}
	}

	for (const [slug, data] of problemsBySlug) {
		if (data.json.pools.includes('topka')) continue;
		for (const cited of extractExplicitCitations(data.editorialProse)) {
			assert(
				state.validSetTitles.has(cited),
				gates['3-citation-clarity'],
				`editorial/${slug}: citation «${cited}» does not match any set title`,
			);
		}
	}

	return {
		sets,
		seenSetSlugs,
		quizzesByDeck: state.quizzesByDeck,
		lessonFiguresByDeck: state.lessonFiguresByDeck,
		seenCardIds: state.seenCardIds,
		seenLessonFigIds: state.seenLessonFigIds,
		totalCards: state.seenCardIds.size,
		totalLessonFigures: state.seenLessonFigIds.size,
	};
}

function validateTopka(
	canonicalTopics: Set<string>,
	glossary: GlossaryFile | null,
	problemsBySlug: Map<string, LoadedProblem>,
	tourProblemSlugs: Set<string>,
	mainSetSlugs: Set<string>,
	mainDeckSlugs: Set<string>,
	seenCardIds: Set<string>,
	seenLessonFigIds: Set<string>,
	gates: GateErrors,
): { sets: TopkaSetJson[]; deckCount: number } {
	const topkaRoot = path.join(contentDir, 'topka');
	const setDirs = existsSync(topkaRoot)
		? readdirSync(topkaRoot, { withFileTypes: true })
				.filter(d => d.isDirectory())
				.map(d => d.name)
				.sort()
		: [];

	const sets: TopkaSetJson[] = [];
	const seenTopkaSlugs = new Set<string>();
	for (const dir of setDirs) {
		const parsed = readJsonValidated(path.join(topkaRoot, dir, 'set.json'), TopkaSetSchema, gates['1-schema-and-parity']);
		if (parsed) {
			assert(parsed.slug === dir, gates['1-schema-and-parity'], `topka ${dir}: set.json slug ${parsed.slug} != directory`);
			assert(!mainSetSlugs.has(parsed.slug), gates['1-schema-and-parity'], `topka ${parsed.slug}: collides with learning set slug`);
			assert(!seenTopkaSlugs.has(parsed.slug), gates['1-schema-and-parity'], `topka ${parsed.slug}: duplicate topka set slug`);
			seenTopkaSlugs.add(parsed.slug);
			sets.push(parsed);
		}
	}
	sets.sort((a, b) => a.order - b.order);

	const state: SetValidationState = {
		track: 'topka',
		contentFolder: 'topka',
		validSetTitles: new Set(sets.map(s => s.title)),
		earlierChapters: new Set<string>(),
		seenTaskOwner: new Map<string, string>(),
		seenCardIds,
		seenLessonFigIds,
		quizzesByDeck: new Map<string, QuizJson>(),
		lessonFiguresByDeck: new Map<string, FigureJson[]>(),
		glossary,
		problemsBySlug,
		gates,
	};
	const seenGroups = new Set<string>();
	let prevGroup = '';

	for (let sIdx = 0; sIdx < sets.length; sIdx++) {
		const set = sets[sIdx];
		const setDir = path.join(topkaRoot, set.slug);
		assert(set.order === sIdx + 1, gates['1-schema-and-parity'], `topka ${set.slug}: order ${set.order} != ${sIdx + 1}`);
		if (set.group !== prevGroup && seenGroups.has(set.group)) {
			gates['1-schema-and-parity'].push(`topka ${set.slug}: non-contiguous repeated group ${set.group}`);
		}
		seenGroups.add(set.group);
		prevGroup = set.group;

		for (const topic of set.topics) {
			assert(canonicalTopics.has(topic), gates['1-schema-and-parity'], `topka ${set.slug}: unknown topic ${topic}`);
		}
		if (glossary) {
			checkUntippedHardWords(stripMathFromText(set.summary), `topka/${set.slug} summary`, glossary, gates['9-glossary-and-ds']);
		}
		checkRussianDsNames(`${set.summary}\n${set.title}`, `topka/${set.slug}`, gates['9-glossary-and-ds']);
		checkFormalText(stripMathFromText(set.summary), `topka/${set.slug} summary`, gates['10-informal-register']);

		const setUrls = new Set<string>();
		const seenChapSlugs = new Set<string>();
		for (let cIdx = 0; cIdx < set.chapters.length; cIdx++) {
			const ch = set.chapters[cIdx];
			const deck = `${set.slug}-${ch.number}`;
			assert(!mainDeckSlugs.has(deck), gates['1-schema-and-parity'], `topka ${deck}: collides with learning set deck`);
			for (const polenoSlug of ch.polenoTasks) {
				assert(
					tourProblemSlugs.has(polenoSlug),
					gates['1-schema-and-parity'],
					`topka ${deck}: unknown poleno task ${polenoSlug}`,
				);
			}
			validateOneChapter(
				{ set, setDir, chapter: ch, index: cIdx, setUrls, seenChapSlugs },
				state,
			);
		}
	}

	for (const [slug, data] of problemsBySlug) {
		if (!data.json.pools.includes('topka')) continue;
		assert(
			state.seenTaskOwner.has(slug),
			gates['1-schema-and-parity'],
			`topka problem ${slug} is not assigned to any topka chapter`,
		);
		for (const cited of extractExplicitCitations(data.editorialProse)) {
			assert(
				state.validSetTitles.has(cited),
				gates['3-citation-clarity'],
				`editorial/${slug}: citation «${cited}» does not match any topka set title`,
			);
		}
	}

	return { sets, deckCount: state.quizzesByDeck.size };
}

function validateTours(problemsBySlug: Map<string, LoadedProblem>, gates: GateErrors): TourJson[] {
	const toursRoot = path.join(contentDir, 'tours');
	const tourFiles = readdirSync(toursRoot)
		.filter(f => f.endsWith('.json'))
		.sort();
	const tours: TourJson[] = [];
	const seenTourSlugs = new Set<string>();
	for (const file of tourFiles) {
		const parsed = readJsonValidated(path.join(toursRoot, file), TourSchema, gates['1-schema-and-parity']);
		if (parsed) {
			assert(
				file === `${parsed.slug}.json`,
				gates['1-schema-and-parity'],
				`tour ${file}: slug ${parsed.slug} does not match filename`,
			);
			assert(
				!seenTourSlugs.has(parsed.slug),
				gates['1-schema-and-parity'],
				`tour ${parsed.slug}: duplicate tour slug`,
			);
			seenTourSlugs.add(parsed.slug);
			tours.push(parsed);
		}
	}
	tours.sort((a, b) => a.order - b.order);
	assert(tours.length >= 1, gates['1-schema-and-parity'], `expected at least 1 tour, found ${tours.length}`);

	const seenTourProblems = new Map<string, string>();
	let prevYear = '';
	let prevStartYear = Number.POSITIVE_INFINITY;
	for (let i = 0; i < tours.length; i++) {
		const t = tours[i];
		assert(t.order === i + 1, gates['1-schema-and-parity'], `tour ${t.slug}: order ${t.order} != ${i + 1}`);
		const startYear = Number(t.year.slice(0, 4));
		assert(
			startYear <= prevStartYear,
			gates['1-schema-and-parity'],
			`tour ${t.slug}: year ${t.year} appears after older year ${prevYear}`,
		);
		prevYear = t.year;
		prevStartYear = startYear;
		const seenLetters = new Set<string>();
		for (const ref of t.problems) {
			assert(ref.slug !== 'topka', gates['1-schema-and-parity'], `tour ${t.slug}: reserved problem slug "topka"`);
			assert(
				!seenLetters.has(ref.letter),
				gates['1-schema-and-parity'],
				`tour ${t.slug}: duplicate problem letter ${ref.letter}`,
			);
			seenLetters.add(ref.letter);
			const existingTour = seenTourProblems.get(ref.slug);
			assert(
				existingTour === undefined,
				gates['1-schema-and-parity'],
				`tour ${t.slug}: problem ${ref.slug} already listed in tour ${existingTour}`,
			);
			seenTourProblems.set(ref.slug, t.slug);
			const prob = problemsBySlug.get(ref.slug);
			assert(
				prob !== undefined && prob.json.pools.includes('poleno'),
				gates['1-schema-and-parity'],
				`tour ${t.slug}: unknown or non-poleno problem ${ref.slug}`,
			);
		}
	}
	for (const [slug, data] of problemsBySlug) {
		if (data.json.pools.includes('poleno')) {
			assert(
				seenTourProblems.has(slug),
				gates['1-schema-and-parity'],
				`poleno problem ${slug} is not listed in any tour`,
			);
		}
	}
	return tours;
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

function main(): void {
	if (isCi && skipExec) {
		console.error('FAIL: --skip-exec is not allowed when CI is set');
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

	assertContentFileSizeCap(contentDir, gates['1-schema-and-parity']);
	const canonicalTopics = validateTopics(gates);
	const glossary = validateGlossary(gates);
	const { problemsBySlug, pythonTasks } = validateProblems(canonicalTopics, glossary, gates);
	const { sets, seenSetSlugs, quizzesByDeck, seenCardIds, seenLessonFigIds, totalCards, totalLessonFigures } = validateSets(
		canonicalTopics,
		glossary,
		problemsBySlug,
		gates,
	);
	const tours = validateTours(problemsBySlug, gates);
	const tourProblemSlugs = new Set(tours.flatMap(t => t.problems.map(p => p.slug)));
	const topkaResult = validateTopka(
		canonicalTopics,
		glossary,
		problemsBySlug,
		tourProblemSlugs,
		seenSetSlugs,
		new Set(quizzesByDeck.keys()),
		seenCardIds,
		seenLessonFigIds,
		gates,
	);

	const bankCount = [...problemsBySlug.values()].filter(p => p.json.pools.includes('contest')).length;
	assert(quizzesByDeck.size >= 1, gates['1-schema-and-parity'], `expected at least 1 quiz deck, found ${quizzesByDeck.size}`);
	assert(totalCards >= 1, gates['1-schema-and-parity'], `expected at least 1 quiz card, found ${totalCards}`);
	assert(totalLessonFigures >= 1, gates['1-schema-and-parity'], `expected at least 1 lesson figure, found ${totalLessonFigures}`);
	assert(bankCount >= 1, gates['1-schema-and-parity'], `expected at least 1 bank problem, found ${bankCount}`);

	const pyStats = runPythonChecks(pythonTasks, gates);

	console.log('check-content summary:');
	console.log(
		`  problems=${problemsBySlug.size} sets=${sets.length} chapters=${quizzesByDeck.size} topkaSets=${topkaResult.sets.length} topkaChapters=${topkaResult.deckCount} cards=${seenCardIds.size} lessonFigures=${seenLessonFigIds.size} tours=${tours.length} bank=${bankCount}`,
	);
	console.log(
		`  python=${pyStats.pythonVersion} parity=${pyStats.problemsPassed}/${problemsBySlug.size} editorialBlocks=${pyStats.editorialBlocks} uniqueCases=${pyStats.totalCases} generatedCases=${pyStats.generatedCases} constraintsTest=${skipExec ? 'SKIP' : pyStats.constraintsPassed ? 'PASS' : 'FAIL'}`,
	);

	const skippedGates = new Set<GateName>();
	if (skipExec) {
		skippedGates.add('4-starter-code');
		skippedGates.add('8-python-3.14-exec');
	}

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
