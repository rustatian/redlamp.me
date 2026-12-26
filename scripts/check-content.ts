// Unified 10-gate CI content verifier and byte-for-byte metadata parity checker.
// Runs under Node.js 26 or Bun with zero external packages beyond katex.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { parseYaml } from './yaml.mjs';

interface TopicEntry {
	name: string;
	aliases: string[];
}

interface ContextualAlias {
	alias: string;
	slugs: string[];
	canonical: string;
}

interface TopicsFile {
	topics: TopicEntry[];
	contextualAliases: ContextualAlias[];
}

interface GlossaryEntry {
	id: string;
	pattern: string;
	flags: string;
	tip: string;
}

interface GlossaryFile {
	entries: GlossaryEntry[];
	auditPatterns: string[];
}

interface FigureRow {
	label?: string;
	cells: (number | string)[];
	marked?: number[];
	dimmed?: number[];
	pointers?: [string, number][];
	window?: [number, number];
	tree?: true;
}

interface Figure {
	id: string;
	title: string;
	frames: { caption: string; rows: FigureRow[] }[];
}

interface TestCase {
	input: string;
	expected: string;
}

interface TestsFile {
	examples: TestCase[];
	standard: TestCase[];
	hidden: TestCase[];
}

interface ProblemYaml {
	slug: string;
	title: string;
	source: {
		kind: 'leetcode' | 'codeforces' | 'olympiad' | 'custom';
		url?: string;
		number?: number;
		attribution?: string;
	};
	pools: ('set' | 'contest' | 'poleno')[];
	difficulty: 'easy' | 'medium' | 'hard';
	rating?: number;
	ratingBand?: 'easy' | 'medium' | 'hard' | 'olympiad';
	topics: string[];
	teaser: string;
	hints: string[];
	complexityNote?: string;
	spec:
		| { mode: 'call'; method: string; check?: 'return' | 'arg0' | 'prefix'; order?: 'exact' | 'any' | 'any-nested'; checker?: string }
		| { mode: 'stdio'; ignoreCase?: boolean; checker?: string };
	starterCode: string;
	editorialCredit?: string;
}

interface SetChapterYaml {
	number: number;
	slug: string;
	title: string;
	summary: string;
	file: string;
	figures: string;
	quiz: string;
	prerequisites: { set: string; chapter: number }[];
	tasks: string[];
	links: { title: string; url: string; source: string }[];
}

interface SetYaml {
	slug: string;
	order: number;
	group: string;
	title: string;
	summary: string;
	topics: string[];
	chapters: SetChapterYaml[];
}

interface QuizCard {
	id: string;
	type: 'choice' | 'short' | 'code';
	prompt: string;
	language?: string;
	code?: string;
	options?: string[];
	answer: number | string;
	explain: string;
	optionExplains?: string[];
	commonMistakes?: Record<string, string>;
	wrongHint?: string;
}

interface InlineExercise {
	id: string;
	question: string;
	answer: string;
	hint: string;
	explanation: string;
}

interface QuizYaml {
	cards: QuizCard[];
	exercises?: InlineExercise[];
}

interface TourYaml {
	slug: string;
	order: number;
	title: string;
	source: string;
	problems: { letter: string; slug: string }[];
}

interface BaselineFile {
	spoilerTeaser: Record<string, number>;
	citationClarity: Record<string, number>;
	statementVsSpec: Record<string, number>;
	editorialMissingMistakes: Record<string, number>;
	editorialMissingExample: Record<string, number>;
	formalRegister: Record<string, number>;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const METHOD_RE = /^[a-z][A-Za-z0-9]*$/;
const INTEGER_RE = /^-?\d+$/;
const MATH_PATTERN = /\\\(((?:\\[\s\S]|[^\\])*?)\\\)|\\\[((?:\\[\s\S]|[^\\])*?)\\\]/g;
const SPOILER_RE = /Время:|Память:|O\(|dp\[|==|\/\/|\+=|C\(|heappush|deque|bisect|формула/i;
const RELATIVE_CITATION_RE = /(?:той|этой|прошлой|предыдущей|соседней)\s+(?:же\s+)?лекци/giu;
const EXPLICIT_CITATION_RE = /лекции\s+«([^»]+)»/gu;
const RUSSIAN_DS_RE = /(?<!\p{L})(?:куч(?:а|и|е|у|ей|ею|ам|ами|ах)?|дек(?:а|е|у|ом|и|ов|ам|ами|ах)?|стек(?:а|е|у|ом|и|ов|ам|ами|ах)?|массив\p{L}*|х[еэ]ш[- ]?таблиц\p{L}*|(?:двоичн|бинарн)\p{L}*\s+поиск\p{L}*|(?:два|двух|двумя)\s+указател\p{L}*|скользящ\p{L}*\s+окн\p{L}*|динамическ\p{L}*\s+программирован\p{L}*|сортировк\p{L}*|перестановк\p{L}*|подмножеств\p{L}*|подмассив\p{L}*|подпоследовательност\p{L}*|факториал\p{L}*)(?!\p{L})/giu;
const FORMAL_REGISTER_RE = /(?<!\p{L})(?:вы|вас|вам|вами|ваш(?:а|е|и|его|ему|им|ем|ей|ю|их|ими)?|введите|проверьте|посчитайте|выберите|посмотрите|сложите|верните|выведите|найдите|определите|сохраняйте|прибавьте|увеличьте|удалите|напишите|сравните|расположите|докажите|решите|делите|уберите|разделите|выпишите|подставьте|оцените|используйте|запишите|продолжите|укажите|вычислите|постройте|разбейте|отсортируйте|переберите|прочитайте|считайте|запомните|проверь?те|возьмите|подсчитайте|замените|перейдите|переместите|выполните|переходите|попробуйте|представьте|сделайте|пропустите|добавьте|ответьте|найди?те|обновите|ищите|держите|читайте|смотрите|берите|сравните)(?!\p{L})/giu;
const ORDER_ANY_RE = /любом порядке|порядок.{0,30}не важен/iu;
const IGNORE_CASE_RE = /регистр/iu;
const RAW_ASCII_CMP_RE = /<=|>=|!=/g;
const MAX_CONTENT_FILE_BYTES = 512 * 1024;

const repoRoot = path.resolve(import.meta.dirname, '..');
const contentDir = path.join(repoRoot, 'content');
const baselinePath = path.join(contentDir, '.lint-baseline.json');

const args = new Set(process.argv.slice(2));
const updateBaseline = args.has('--update-baseline');
const skipExec = args.has('--skip-exec');

function readJson<T>(filePath: string): T {
	return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

function readYaml<T>(filePath: string): T {
	return parseYaml(readFileSync(filePath, 'utf8'), path.relative(repoRoot, filePath)) as unknown as T;
}

function assert(cond: boolean, errors: string[], msg: string): void {
	if (!cond) errors.push(msg);
}

function isObject(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
	return typeof v === 'string' && v.trim().length > 0;
}

function isStringArray(v: unknown): v is string[] {
	return Array.isArray(v) && v.every(item => typeof item === 'string');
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

function stripCodeAndMath(md: string): string {
	return md
		.replace(/```[^\n]*\n[\s\S]*?```/g, ' ')
		.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, ' ')
		.replace(/`[^`\n]+`/g, ' ')
		.replace(MATH_PATTERN, ' ')
		.replace(/:::(?:figure|exercise)\s+[^\n]+/g, ' ')
		.replace(/^:::(?:lead|rule)?\s*$/gm, ' ')
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<[^>]+>/g, ' ');
}

function stripCodeOnly(md: string): string {
	return md
		.replace(/```[^\n]*\n[\s\S]*?```/g, ' ')
		.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, ' ')
		.replace(/`[^`\n]+`/g, ' ');
}

function plainTextUtf16Length(md: string): number {
	const cleaned = md
		.replace(/```[^\n]*\n([\s\S]*?)```/g, '$1')
		.replace(/:::(?:figure|exercise)\s+[^\n]+/g, '')
		.replace(/^:::(?:lead|rule)?\s*$/gm, '')
		.replace(/\{#s\d+\}/g, '')
		.replace(/<[^>]+>/g, '')
		.replace(/\*\*([^*]+)\*\*/g, '$1')
		.replace(/`([^`]+)`/g, '$1');
	return cleaned.length;
}

function extractFencedPythonBlocks(md: string): string[] {
	const blocks: string[] = [];
	const re = /```python(?:\s+no-run)?\n([\s\S]*?)```/g;
	for (const match of md.matchAll(re)) {
		blocks.push(match[1]!);
	}
	return blocks;
}

function extractDirectiveIds(md: string, directive: 'figure' | 'exercise'): string[] {
	const ids: string[] = [];
	const re = new RegExp(`^:::${directive}\\s+([a-z0-9-]+)\\s*$`, 'gm');
	for (const match of md.matchAll(re)) {
		ids.push(match[1]!);
	}
	return ids;
}

function checkFigureSchema(fig: Figure, where: string, errors: string[]): void {
	assert(SLUG_RE.test(fig.id), errors, `${where}: invalid figure id ${JSON.stringify(fig.id)}`);
	assert(isNonEmptyString(fig.title), errors, `${where}/${fig.id}: empty figure title`);
	assert(Array.isArray(fig.frames) && fig.frames.length > 0, errors, `${where}/${fig.id}: missing frames`);
	for (let fi = 0; fi < (fig.frames?.length ?? 0); fi++) {
		const frame = fig.frames[fi]!;
		assert(isNonEmptyString(frame.caption), errors, `${where}/${fig.id} frame ${fi}: empty caption`);
		assert(Array.isArray(frame.rows) && frame.rows.length > 0, errors, `${where}/${fig.id} frame ${fi}: empty rows`);
		for (let ri = 0; ri < (frame.rows?.length ?? 0); ri++) {
			const row = frame.rows[ri]!;
			const len = Array.isArray(row.cells) ? row.cells.length : 0;
			assert(len > 0, errors, `${where}/${fig.id} frame ${fi} row ${ri}: empty cells`);
			if (row.tree) {
				assert(!row.pointers && !row.window, errors, `${where}/${fig.id} frame ${fi} row ${ri}: tree row cannot have pointers or window`);
			}
			if (row.window) {
				assert(
					Array.isArray(row.window) && row.window.length === 2 && row.window[0] <= row.window[1] && row.window[0] >= 0 && row.window[1] < len,
					errors,
					`${where}/${fig.id} frame ${fi} row ${ri}: invalid window`,
				);
			}
			for (const idx of [...(row.marked ?? []), ...(row.dimmed ?? [])]) {
				assert(Number.isInteger(idx) && idx >= 0 && idx < len, errors, `${where}/${fig.id} frame ${fi} row ${ri}: index ${idx} out of bounds`);
			}
			if (row.pointers) {
				assert(Array.isArray(row.pointers), errors, `${where}/${fig.id} frame ${fi} row ${ri}: pointers must be ordered [name, cell] tuples`);
				for (const tuple of row.pointers) {
					assert(
						Array.isArray(tuple) && tuple.length === 2 && typeof tuple[0] === 'string' && Number.isInteger(tuple[1]) && tuple[1] >= 0 && tuple[1] < len,
						errors,
						`${where}/${fig.id} frame ${fi} row ${ri}: invalid pointer tuple`,
					);
				}
			}
		}
	}
}

function formulaProblem(tex: string, displayMode: boolean, macros: Record<string, string>): string | null {
	try {
		const output = katex.renderToString(tex, {
			displayMode,
			throwOnError: true,
			strict: 'error',
			trust: false,
			macros,
		});
		if (/<(?:svg|m[a-z]+)\b[^>]*\sstyle="/.test(output)) return 'a style attribute';
		if (output.includes('color:#cc0000')) return 'a command that needs the trust option';
		return null;
	} catch (err) {
		return (err as Error).message;
	}
}

function checkMathInMarkdown(md: string, where: string, errors: string[]): void {
	const macros: Record<string, string> = {};
	const withoutCode = stripCodeOnly(md);
	for (const part of withoutCode.split(/<\/?(?:[a-z][a-z0-9]*)(?:\s[^>]*)?>/gi)) {
		const text = part.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
		const rest = text.replace(MATH_PATTERN, (_, inline: string | undefined, display: string | undefined) => {
			const tex = inline ?? display!;
			const problem = formulaProblem(tex, display !== undefined, macros);
			if (problem !== null) {
				errors.push(`${where}: KaTeX error in ${JSON.stringify(tex.slice(0, 60))}: ${problem}`);
			}
			return ' ';
		});
		if (/\\[()[\]]/.test(rest)) {
			errors.push(`${where}: unpaired KaTeX delimiter in ${JSON.stringify(rest.trim().slice(0, 80))}`);
		}
	}
}

function checkBaselineBucket(
	bucketName: keyof BaselineFile,
	actual: Record<string, number>,
	baseline: BaselineFile,
	errors: string[],
	shrinkable: string[],
): void {
	const allowed = baseline[bucketName] ?? {};
	for (const key of Object.keys(actual).sort()) {
		const count = actual[key]!;
		const limit = allowed[key] ?? 0;
		if (count > limit) {
			errors.push(`[${bucketName}] ${key}: ${count} violation(s) exceeds baseline ${limit}`);
		}
	}
	for (const key of Object.keys(allowed).sort()) {
		const count = actual[key] ?? 0;
		const limit = allowed[key]!;
		if (count < limit) {
			shrinkable.push(`[${bucketName}] ${key}: ${limit} -> ${count}`);
		}
	}
}

function sortRecord(rec: Record<string, number>): Record<string, number> {
	const out: Record<string, number> = {};
	for (const key of Object.keys(rec).sort()) {
		if (rec[key]! > 0) out[key] = rec[key]!;
	}
	return out;
}

function countFormalRegister(md: string): number {
	// Skip lines annotated with <!-- allow-plural: dialogue -->.
	const lines = stripCodeAndMath(md).split('\n');
	let count = 0;
	for (const line of lines) {
		if (line.includes('allow-plural: dialogue')) continue;
		const matches = line.match(FORMAL_REGISTER_RE);
		if (matches) count += matches.length;
	}
	return count;
}

function untippedHardWords(text: string, hardWordRe: RegExp, patterns: RegExp[]): string[] {
	const missing: string[] = [];
	for (const word of text.matchAll(hardWordRe)) {
		const covered = patterns.some(pat =>
			[...text.matchAll(pat)].some(m => m.index <= word.index && word.index < m.index + m[0].length),
		);
		if (!covered) missing.push(word[0]);
	}
	return missing;
}

function expectedRatingBand(rating: number): 'easy' | 'medium' | 'hard' | 'olympiad' {
	if (rating === 800) return 'easy';
	if (rating <= 1100) return 'medium';
	if (rating <= 1500) return 'hard';
	return 'olympiad';
}

function hasConcreteExampleBeforeFirstCode(editorialMd: string): boolean {
	const idx = editorialMd.indexOf('```python');
	const before = idx >= 0 ? editorialMd.slice(0, idx) : editorialMd;
	const prose = stripCodeOnly(before);
	// Check for small concrete numbers/examples (lists, assignments, example mentions, or digits).
	return /пример|\[[^\]]*\d[^\]]*\]|=\s*-?\d|\b\d+\s*[+−\-·×*/=<>≤≥]\s*\d+|\b(?:n|k|m|a|b|x|s)\s*=\s*\d+/iu.test(prose);
}

// ---------- Parity Verification Against Existing Go Golden Files ----------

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
		cards: QuizCard[];
		links: { title: string; url: string; source: string }[];
		figures?: {
			id: string;
			title: string;
			frames: {
				caption: string;
				rows: {
					label?: string;
					cells: (number | string)[];
					marked?: number[];
					dimmed?: number[];
					pointers?: Record<string, number>;
					window?: [number, number];
					tree?: boolean;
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
	source?: string;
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
		topics: string[];
		source: string;
		checker?: string;
		ignoreCase: boolean;
		examples: { input: string; output: string }[];
		tests: { input: string; output: string }[];
	}[];
}

function goSlugFromUrl(url: string): string {
	const lc = /leetcode\.com\/problems\/([a-z0-9]+(?:-[a-z0-9]+)*)/.exec(url);
	if (lc) return lc[1]!;
	const cf = /codeforces\.com\/(?:problemset\/problem\/(\d+)|contest\/(\d+)\/problem)\/([A-Za-z]\d?)/.exec(url);
	if (cf) return `cf-${cf[1] ?? cf[2]}-${cf[3]!.toLowerCase()}`;
	throw new Error(`cannot derive slug from ${url}`);
}

function verifyByteParity(
	sets: SetYaml[],
	quizzesByDeck: Map<string, QuizYaml>,
	lessonFiguresByDeck: Map<string, Figure[]>,
	problemsBySlug: Map<string, { yaml: ProblemYaml; tests: TestsFile }>,
	tours: TourYaml[],
	errors: string[],
): void {
	const setsJsonPath = path.join(repoRoot, 'backend', 'internal', 'sets', 'settest', 'sets.json');
	if (!existsSync(setsJsonPath)) return;

	const goldenSets = readJson<GoldenSet[]>(setsJsonPath);
	assert(sets.length === goldenSets.length, errors, `parity: sets count ${sets.length} != ${goldenSets.length}`);

	let totalCards = 0;
	let totalLessonFigs = 0;
	for (let i = 0; i < Math.min(sets.length, goldenSets.length); i++) {
		const got = sets[i]!;
		const want = goldenSets[i]!;
		assert(got.slug === want.slug, errors, `parity: set[${i}] slug ${got.slug} != ${want.slug}`);
		assert(got.title === want.title, errors, `parity: set ${got.slug} title mismatch`);
		assert(got.group === want.group, errors, `parity: set ${got.slug} group mismatch`);
		assert(got.summary === want.summary, errors, `parity: set ${got.slug} summary mismatch`);
		assert(JSON.stringify(got.topics) === JSON.stringify(want.topics), errors, `parity: set ${got.slug} topics mismatch`);
		assert(got.chapters.length === want.chapters.length, errors, `parity: set ${got.slug} chapters length mismatch`);

		for (let c = 0; c < Math.min(got.chapters.length, want.chapters.length); c++) {
			const gCh = got.chapters[c]!;
			const wCh = want.chapters[c]!;
			const deck = `${got.slug}-${c + 1}`;
			assert(gCh.number === c + 1, errors, `parity: ${deck} chapter number ${gCh.number} != ${c + 1}`);
			assert(gCh.title === wCh.title, errors, `parity: ${deck} title mismatch`);
			assert(gCh.summary === wCh.summary, errors, `parity: ${deck} summary mismatch`);
			assert(JSON.stringify(gCh.prerequisites ?? []) === JSON.stringify(wCh.prerequisites ?? []), errors, `parity: ${deck} prerequisites mismatch`);
			assert(JSON.stringify(gCh.links) === JSON.stringify(wCh.links), errors, `parity: ${deck} links mismatch`);

			const wantSlugs = wCh.tasks.map(t => goSlugFromUrl(t.url));
			assert(JSON.stringify(gCh.tasks) === JSON.stringify(wantSlugs), errors, `parity: ${deck} task slugs mismatch`);

			for (const wTask of wCh.tasks) {
				const slug = goSlugFromUrl(wTask.url);
				const exported = problemsBySlug.get(slug);
				assert(exported !== undefined, errors, `parity: missing exported set task ${slug}`);
				if (!exported) continue;
				const p = exported.yaml;
				assert(p.title === wTask.title, errors, `parity: ${slug} title mismatch`);
				assert(p.difficulty === wTask.difficulty, errors, `parity: ${slug} difficulty mismatch`);
				assert(p.source.url === wTask.url, errors, `parity: ${slug} url mismatch`);
				assert((p.source.number ?? null) === (wTask.number ?? null), errors, `parity: ${slug} number mismatch`);
				assert(JSON.stringify(p.topics) === JSON.stringify(wTask.topics), errors, `parity: ${slug} topics mismatch`);
				assert(p.complexityNote === wTask.note, errors, `parity: ${slug} complexityNote does not preserve task.Note byte-for-byte`);
				assert(p.spec.mode === wTask.tests.mode, errors, `parity: ${slug} spec.mode mismatch`);
				if (p.spec.mode === 'call') {
					assert(p.spec.method === wTask.tests.method, errors, `parity: ${slug} spec.method mismatch`);
					assert((p.spec.check ?? '') === (wTask.tests.check ?? ''), errors, `parity: ${slug} spec.check mismatch`);
					assert((p.spec.order ?? '') === (wTask.tests.order ?? ''), errors, `parity: ${slug} spec.order mismatch`);
				} else {
					assert(Boolean(p.spec.ignoreCase) === Boolean(wTask.tests.ignoreCase), errors, `parity: ${slug} spec.ignoreCase mismatch`);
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
					const gc = quiz.cards[k]!;
					const wc = wCh.cards[k]!;
					assert(gc.id === wc.id, errors, `parity: ${deck} card[${k}] id mismatch`);
					assert(gc.type === wc.type, errors, `parity: ${deck}/${gc.id} type mismatch`);
					assert(gc.prompt === wc.prompt, errors, `parity: ${deck}/${gc.id} prompt mismatch`);
					assert(gc.answer === wc.answer, errors, `parity: ${deck}/${gc.id} answer mismatch`);
					assert(gc.explain === wc.explain, errors, `parity: ${deck}/${gc.id} explain mismatch`);
					assert((gc.code ?? '') === (wc.code ?? ''), errors, `parity: ${deck}/${gc.id} code mismatch`);
					assert(JSON.stringify(gc.options ?? []) === JSON.stringify(wc.options ?? []), errors, `parity: ${deck}/${gc.id} options mismatch`);
					assert(JSON.stringify(gc.optionExplains ?? []) === JSON.stringify(wc.optionExplains ?? []), errors, `parity: ${deck}/${gc.id} optionExplains mismatch`);
					assert(JSON.stringify(gc.commonMistakes ?? {}) === JSON.stringify(wc.commonMistakes ?? {}), errors, `parity: ${deck}/${gc.id} commonMistakes mismatch`);
					assert((gc.wrongHint ?? '') === (wc.wrongHint ?? ''), errors, `parity: ${deck}/${gc.id} wrongHint mismatch`);
				}
			}

			const figs = lessonFiguresByDeck.get(deck) ?? [];
			const wFigs = wCh.figures ?? [];
			totalLessonFigs += figs.length;
			assert(figs.length === wFigs.length, errors, `parity: ${deck} figure count ${figs.length} != ${wFigs.length}`);
			for (let f = 0; f < Math.min(figs.length, wFigs.length); f++) {
				const gf = figs[f]!;
				const wf = wFigs[f]!;
				assert(gf.id === wf.id, errors, `parity: ${deck} figure[${f}] id mismatch`);
				assert(gf.title === wf.title, errors, `parity: ${deck}/${gf.id} title mismatch`);
				assert(gf.frames.length === wf.frames.length, errors, `parity: ${deck}/${gf.id} frame count mismatch`);
				for (let fr = 0; fr < Math.min(gf.frames.length, wf.frames.length); fr++) {
					assert(gf.frames[fr]!.caption === wf.frames[fr]!.caption, errors, `parity: ${deck}/${gf.id} frame[${fr}] caption mismatch`);
					const gRows = gf.frames[fr]!.rows;
					const wRows = wf.frames[fr]!.rows;
					assert(gRows.length === wRows.length, errors, `parity: ${deck}/${gf.id} frame[${fr}] row count mismatch`);
					for (let r = 0; r < Math.min(gRows.length, wRows.length); r++) {
						const wPtrs = wRows[r]!.pointers ? Object.entries(wRows[r]!.pointers!) : undefined;
						assert(JSON.stringify(gRows[r]!.pointers ?? null) === JSON.stringify(wPtrs ?? null), errors, `parity: ${deck}/${gf.id} frame[${fr}] row[${r}] pointer order mismatch`);
						assert(JSON.stringify(gRows[r]!.cells) === JSON.stringify(wRows[r]!.cells), errors, `parity: ${deck}/${gf.id} frame[${fr}] row[${r}] cells mismatch`);
					}
				}
			}
		}
	}
	assert(totalCards === 376, errors, `parity: total quiz cards ${totalCards} != 376`);
	assert(totalLessonFigs === 117, errors, `parity: total lesson figures ${totalLessonFigs} != 117`);

	// Verify 48 quiz deck entries against backend/internal/notebook/quiz_test.go TestQuizDecks.
	const quizTestPath = path.join(repoRoot, 'backend', 'internal', 'notebook', 'quiz_test.go');
	if (existsSync(quizTestPath)) {
		const qtSrc = readFileSync(quizTestPath, 'utf8');
		const deckRe = /"slug":\s*(quizSlug|"([a-z0-9-]+)"),\s*"title":\s*"([^"]+)",\s*"chapter":\s*map\[string\]any\{"set":\s*"([^"]+)",\s*"setTitle":\s*"([^"]+)",\s*"number":\s*(\d+),\s*"title":\s*"([^"]+)"\},\s*"cardCount":\s*(\d+)/g;
		const seenDecks: string[] = [];
		for (const m of qtSrc.matchAll(deckRe)) {
			const slug = m[1] === 'quizSlug' ? 'permutations-and-combinations-1' : m[2]!;
			const wantCount = Number(m[8]);
			const wantSet = m[4]!;
			const wantNum = Number(m[6]);
			const wantChTitle = m[7]!;
			seenDecks.push(slug);
			const quiz = quizzesByDeck.get(slug);
			assert(quiz !== undefined, errors, `parity(quiz_test.go): missing deck ${slug}`);
			if (quiz) {
				assert(quiz.cards.length === wantCount, errors, `parity(quiz_test.go): deck ${slug} cardCount ${quiz.cards.length} != ${wantCount}`);
			}
			const setObj = sets.find(s => s.slug === wantSet);
			const chObj = setObj?.chapters.find(c => c.number === wantNum);
			assert(chObj?.title === wantChTitle, errors, `parity(quiz_test.go): deck ${slug} chapter title mismatch`);
		}
		assert(seenDecks.length === 48, errors, `parity(quiz_test.go): parsed ${seenDecks.length} decks, want 48`);
	}

	// Verify 298 bank problems against backend/internal/bank/problems-*.json.
	const bankDir = path.join(repoRoot, 'backend', 'internal', 'bank');
	if (existsSync(bankDir)) {
		const bankFiles = readdirSync(bankDir).filter(f => /^problems-\d+\.json$/.test(f)).sort();
		let bankCount = 0;
		for (const file of bankFiles) {
			const items = readJson<GoBankProblem[]>(path.join(bankDir, file));
			for (const w of items) {
				bankCount++;
				const exp = problemsBySlug.get(w.slug);
				assert(exp !== undefined, errors, `parity(bank): missing ${w.slug}`);
				if (!exp) continue;
				assert(exp.yaml.title === w.title, errors, `parity(bank): ${w.slug} title mismatch`);
				assert(exp.yaml.rating === w.rating, errors, `parity(bank): ${w.slug} rating mismatch`);
				assert(JSON.stringify(exp.yaml.topics) === JSON.stringify(w.topics), errors, `parity(bank): ${w.slug} topics mismatch`);
				assert(
					exp.yaml.spec.mode === 'stdio' && Boolean(exp.yaml.spec.ignoreCase) === w.ignoreCase,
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

	// Verify 2 Poleno tours and 8 problems against backend/internal/poleno/tours-001.json.
	const polenoPath = path.join(repoRoot, 'backend', 'internal', 'poleno', 'tours-001.json');
	if (existsSync(polenoPath)) {
		const wantTours = readJson<GoPolenoTour[]>(polenoPath);
		assert(tours.length === wantTours.length, errors, `parity(poleno): tours count ${tours.length} != ${wantTours.length}`);
		for (let i = 0; i < Math.min(tours.length, wantTours.length); i++) {
			const gt = tours[i]!;
			const wt = wantTours[i]!;
			assert(gt.slug === wt.slug && gt.title === wt.title && gt.source === wt.source, errors, `parity(poleno): tour ${gt.slug} metadata mismatch`);
			assert(gt.problems.length === wt.problems.length, errors, `parity(poleno): tour ${gt.slug} problem count mismatch`);
			for (let j = 0; j < Math.min(gt.problems.length, wt.problems.length); j++) {
				const gp = gt.problems[j]!;
				const wp = wt.problems[j]!;
				assert(gp.slug === wp.slug && gp.letter === wp.letter, errors, `parity(poleno): tour ${gt.slug} problem[${j}] mismatch`);
				const exp = problemsBySlug.get(wp.slug);
				assert(exp !== undefined, errors, `parity(poleno): missing problem ${wp.slug}`);
				if (!exp) continue;
				assert(exp.yaml.title === wp.title && exp.yaml.rating === wp.rating, errors, `parity(poleno): ${wp.slug} title/rating mismatch`);
				assert((exp.yaml.spec.checker ?? '') === (wp.checker ?? ''), errors, `parity(poleno): ${wp.slug} checker mismatch`);
				const wantEx = wp.examples.map(e => ({ input: e.input, expected: e.output }));
				const wantHid = wp.tests.map(t => ({ input: t.input, expected: t.output }));
				assert(JSON.stringify(exp.tests.examples) === JSON.stringify(wantEx), errors, `parity(poleno): ${wp.slug} examples mismatch`);
				assert(JSON.stringify(exp.tests.hidden) === JSON.stringify(wantHid), errors, `parity(poleno): ${wp.slug} hidden mismatch`);
			}
		}
	}
}

function assertContentFileSizeCap(rootDir: string, errors: string[]): void {
	const stack = [rootDir];
	while (stack.length > 0) {
		const dir = stack.pop()!;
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

function main(): void {
	const gateErrors: Record<string, string[]> = {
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
		editorialMissingExample: {},
		formalRegister: {},
	};

	// --- Enforce max file size cap across content/ ---
	assertContentFileSizeCap(contentDir, gateErrors['1-schema-and-parity']!);

	// --- Load topics.json ---
	const topicsFile = readJson<TopicsFile>(path.join(contentDir, 'topics.json'));
	const canonicalTopics = new Set<string>();
	const seenTopicKeys = new Set<string>();
	assert(topicsFile.topics.length === 56, gateErrors['1-schema-and-parity']!, `topics.json has ${topicsFile.topics.length} topics, want 56`);
	for (const topic of topicsFile.topics) {
		assert(isNonEmptyString(topic.name), gateErrors['1-schema-and-parity']!, 'topics.json: empty topic name');
		assert(/^[\x20-\x7e]+$/.test(topic.name), gateErrors['1-schema-and-parity']!, `topics.json: non-ASCII canonical name ${topic.name}`);
		const key = topic.name.toLowerCase();
		assert(!seenTopicKeys.has(key), gateErrors['1-schema-and-parity']!, `topics.json: duplicate name/alias ${topic.name}`);
		seenTopicKeys.add(key);
		canonicalTopics.add(topic.name);
		for (const alias of topic.aliases) {
			const aKey = alias.normalize('NFC').toLowerCase();
			assert(!seenTopicKeys.has(aKey), gateErrors['1-schema-and-parity']!, `topics.json: duplicate alias ${alias}`);
			seenTopicKeys.add(aKey);
		}
	}
	assert(canonicalTopics.has('Breadth-First Search'), gateErrors['1-schema-and-parity']!, 'topics.json: missing Breadth-First Search');
	assert(topicsFile.contextualAliases.length === 3, gateErrors['1-schema-and-parity']!, `topics.json: expected 3 contextualAliases, got ${topicsFile.contextualAliases.length}`);
	for (const rule of topicsFile.contextualAliases) {
		assert(canonicalTopics.has(rule.canonical), gateErrors['1-schema-and-parity']!, `topics.json: contextualAlias ${rule.alias} targets unknown topic ${rule.canonical}`);
	}

	// --- Load glossary.json ---
	const glossaryFile = readJson<GlossaryFile>(path.join(contentDir, 'glossary.json'));
	assert(glossaryFile.entries.length >= 212, gateErrors['1-schema-and-parity']!, `glossary.json has ${glossaryFile.entries.length} entries, want >= 212`);
	assert(glossaryFile.auditPatterns.length >= 1, gateErrors['1-schema-and-parity']!, 'glossary.json missing auditPatterns');
	const glossaryRegexes: RegExp[] = [];
	const seenGlossaryIds = new Set<string>();
	const hardWordRe = new RegExp(glossaryFile.auditPatterns[0]!, 'giu');

	for (const entry of glossaryFile.entries) {
		assert(SLUG_RE.test(entry.id) && !seenGlossaryIds.has(entry.id), gateErrors['1-schema-and-parity']!, `glossary.json: invalid or duplicate id ${entry.id}`);
		seenGlossaryIds.add(entry.id);
		assert(entry.flags === 'gu' || entry.flags === 'giu', gateErrors['1-schema-and-parity']!, `glossary.json/${entry.id}: invalid flags ${entry.flags}`);
		let compiled: RegExp;
		try {
			compiled = new RegExp(entry.pattern, entry.flags);
		} catch (err) {
			gateErrors['1-schema-and-parity']!.push(`glossary.json/${entry.id}: invalid regex: ${(err as Error).message}`);
			continue;
		}
		glossaryRegexes.push(compiled);
		if (/[\u2013\u2014]/.test(entry.tip)) {
			gateErrors['9-glossary-and-ds']!.push(`glossary.json/${entry.id}: tip contains en-dash or em-dash`);
		}
		const tipUntipped = untippedHardWords(entry.tip, hardWordRe, [compiled]);
		if (tipUntipped.length > 0) {
			gateErrors['9-glossary-and-ds']!.push(`glossary.json/${entry.id}: tip has untipped hard words: ${tipUntipped.join(', ')}`);
		}
		const formalCount = countFormalRegister(entry.tip);
		if (formalCount > 0) {
			actualBaseline.formalRegister[`glossary:${entry.id}`] = formalCount;
		}
	}

	// --- Load all problems ---
	const problemsRoot = path.join(contentDir, 'problems');
	const problemDirs = readdirSync(problemsRoot, { withFileTypes: true })
		.filter(d => d.isDirectory())
		.map(d => d.name)
		.sort();
	assert(problemDirs.length === 508, gateErrors['1-schema-and-parity']!, `expected 508 problem directories, found ${problemDirs.length}`);

	const problemsBySlug = new Map<string, { yaml: ProblemYaml; tests: TestsFile; statement: string; editorial: string; figures: Figure[] }>();
	const pythonTasks: Record<string, unknown>[] = [];

	for (const slug of problemDirs) {
		const dir = path.join(problemsRoot, slug);
		const pYaml = readYaml<ProblemYaml>(path.join(dir, 'problem.yaml'));
		const stmtMd = readFileSync(path.join(dir, 'statement.md'), 'utf8');
		const edMd = readFileSync(path.join(dir, 'editorial.md'), 'utf8');
		const figs = readJson<Figure[]>(path.join(dir, 'figures.json'));
		const tests = readJson<TestsFile>(path.join(dir, 'tests.json'));
		const refPath = path.join(dir, 'reference.py');
		assert(existsSync(refPath), gateErrors['1-schema-and-parity']!, `${slug}: missing reference.py`);

		// Gate 1: problem.yaml schema
		assert(pYaml.slug === slug && SLUG_RE.test(pYaml.slug), gateErrors['1-schema-and-parity']!, `${slug}: invalid slug`);
		assert(isNonEmptyString(pYaml.title), gateErrors['1-schema-and-parity']!, `${slug}: empty title`);
		assert(isObject(pYaml.source), gateErrors['1-schema-and-parity']!, `${slug}: missing source`);
		if (pYaml.source.kind === 'leetcode' || pYaml.source.kind === 'codeforces') {
			assert(isNonEmptyString(pYaml.source.url) && pYaml.source.url.startsWith('https://'), gateErrors['1-schema-and-parity']!, `${slug}: missing https url`);
		} else if (pYaml.source.kind === 'olympiad' || pYaml.source.kind === 'custom') {
			assert(isNonEmptyString(pYaml.source.attribution), gateErrors['1-schema-and-parity']!, `${slug}: missing attribution`);
		} else {
			gateErrors['1-schema-and-parity']!.push(`${slug}: invalid source.kind ${String(pYaml.source.kind)}`);
		}
		assert(isStringArray(pYaml.pools) && pYaml.pools.length >= 1, gateErrors['1-schema-and-parity']!, `${slug}: empty pools`);
		const poolSet = new Set(pYaml.pools);
		assert(poolSet.size === pYaml.pools.length, gateErrors['1-schema-and-parity']!, `${slug}: duplicate pools`);
		assert(!(poolSet.has('set') && poolSet.has('contest')), gateErrors['1-schema-and-parity']!, `${slug}: set and contest pools must be disjoint`);
		assert(['easy', 'medium', 'hard'].includes(pYaml.difficulty), gateErrors['1-schema-and-parity']!, `${slug}: invalid difficulty`);
		if (poolSet.has('contest') || poolSet.has('poleno')) {
			assert(
				typeof pYaml.rating === 'number' && Number.isInteger(pYaml.rating) && pYaml.rating >= 800 && pYaml.rating <= 2500 && pYaml.rating % 100 === 0,
				gateErrors['1-schema-and-parity']!,
				`${slug}: invalid rating ${String(pYaml.rating)}`,
			);
			if (typeof pYaml.rating === 'number') {
				assert(pYaml.ratingBand === expectedRatingBand(pYaml.rating), gateErrors['1-schema-and-parity']!, `${slug}: ratingBand mismatch`);
			}
		}
		assert(isStringArray(pYaml.topics) && pYaml.topics.length >= 1 && pYaml.topics.length <= 12, gateErrors['1-schema-and-parity']!, `${slug}: invalid topics count`);
		const topicSet = new Set(pYaml.topics);
		assert(topicSet.size === pYaml.topics.length, gateErrors['1-schema-and-parity']!, `${slug}: duplicate topics`);
		for (const topic of pYaml.topics) {
			assert(canonicalTopics.has(topic), gateErrors['1-schema-and-parity']!, `${slug}: unknown topic ${topic}`);
		}
		assert(isNonEmptyString(pYaml.teaser), gateErrors['1-schema-and-parity']!, `${slug}: empty teaser`);
		assert(Array.isArray(pYaml.hints) && pYaml.hints.length <= 4, gateErrors['1-schema-and-parity']!, `${slug}: invalid hints`);
		assert(isNonEmptyString(pYaml.starterCode), gateErrors['4-starter-code']!, `${slug}: blank starterCode`);

		// Spec cross-mode checks
		const specObj = pYaml.spec as Record<string, unknown>;
		if (pYaml.spec.mode === 'call') {
			assert(METHOD_RE.test(pYaml.spec.method), gateErrors['1-schema-and-parity']!, `${slug}: invalid call method`);
			assert(!('ignoreCase' in specObj), gateErrors['1-schema-and-parity']!, `${slug}: call spec cannot set ignoreCase`);
			if (pYaml.spec.check) assert(['return', 'arg0', 'prefix'].includes(pYaml.spec.check), gateErrors['1-schema-and-parity']!, `${slug}: invalid check`);
			if (pYaml.spec.order) assert(['exact', 'any', 'any-nested'].includes(pYaml.spec.order), gateErrors['1-schema-and-parity']!, `${slug}: invalid order`);
		} else if (pYaml.spec.mode === 'stdio') {
			assert(!('method' in specObj) && !('check' in specObj) && !('order' in specObj), gateErrors['1-schema-and-parity']!, `${slug}: stdio spec has call fields`);
		} else {
			gateErrors['1-schema-and-parity']!.push(`${slug}: invalid spec.mode`);
		}

		let checkerPath: string | null = null;
		if (pYaml.spec.checker) {
			checkerPath = path.join(dir, 'checker.py');
			assert(existsSync(checkerPath), gateErrors['1-schema-and-parity']!, `${slug}: missing checker.py for checker ${pYaml.spec.checker}`);
		}

		// tests.json contract
		assert(tests.examples.length >= 1, gateErrors['1-schema-and-parity']!, `${slug}: no examples`);
		for (let ei = 1; ei <= tests.examples.length; ei++) {
			assert(stmtMd.includes(`### Пример ${ei}`), gateErrors['1-schema-and-parity']!, `${slug}: statement.md missing ### Пример ${ei}`);
		}
		assert(stmtMd.includes('### Ограничения'), gateErrors['1-schema-and-parity']!, `${slug}: statement.md missing ### Ограничения`);
		if (pYaml.spec.mode === 'stdio') {
			assert(stmtMd.includes('### Входные данные') && stmtMd.includes('### Выходные данные'), gateErrors['1-schema-and-parity']!, `${slug}: stdio statement missing input/output headings`);
		}
		if (poolSet.has('set')) {
			assert(tests.standard.length >= 4 && tests.standard.length <= 6, gateErrors['1-schema-and-parity']!, `${slug}: set standard tests ${tests.standard.length} not in 4..6`);
			assert(tests.hidden.length === 0, gateErrors['1-schema-and-parity']!, `${slug}: set tests.json hidden must be empty (generated by reference.py generate_hidden)`);
		} else {
			assert(tests.standard.length === tests.examples.length, gateErrors['1-schema-and-parity']!, `${slug}: non-set standard length != examples length`);
			assert(tests.hidden.length >= 5 && tests.hidden.length <= 16, gateErrors['1-schema-and-parity']!, `${slug}: non-set hidden tests ${tests.hidden.length} not in 5..16`);
			for (const tc of tests.hidden) {
				assert(Buffer.byteLength(tc.input, 'utf8') <= 4096 && Buffer.byteLength(tc.expected, 'utf8') <= 4096, gateErrors['1-schema-and-parity']!, `${slug}: hidden test exceeds 4096 bytes`);
			}
		}
		if (pYaml.spec.mode === 'stdio') {
			for (const tc of [...tests.examples, ...tests.standard, ...tests.hidden]) {
				assert(
					tc.input.endsWith('\n') && tc.expected.trim().length > 0,
					gateErrors['1-schema-and-parity']!,
					`${slug}: invalid stdio test input/expected`,
				);
			}
		}

		// figures.json contract
		assert(Array.isArray(figs) && figs.length >= 1, gateErrors['1-schema-and-parity']!, `${slug}: editorial must have >= 1 figure`);
		const edFigIds = extractDirectiveIds(edMd, 'figure');
		const wantFigIds = figs.map(f => f.id);
		assert(new Set(wantFigIds).size === wantFigIds.length, gateErrors['1-schema-and-parity']!, `${slug}: duplicate figure IDs`);
		assert(JSON.stringify(edFigIds) === JSON.stringify(wantFigIds), gateErrors['7-editorial-pedagogy']!, `${slug}: :::figure IDs ${JSON.stringify(edFigIds)} != figures.json ${JSON.stringify(wantFigIds)}`);
		for (const fig of figs) checkFigureSchema(fig, `problems/${slug}/figures.json`, gateErrors['1-schema-and-parity']!);

		// Gate 2: Spoiler gate on teaser
		let spoilerHits = 0;
		if ([...pYaml.teaser].length > 180) spoilerHits++;
		if (SPOILER_RE.test(pYaml.teaser)) spoilerHits++;
		if (spoilerHits > 0) actualBaseline.spoilerTeaser[slug] = spoilerHits;

		// Gate 3: Citation clarity on editorial
		const edRelHits = [...stripCodeOnly(edMd).matchAll(RELATIVE_CITATION_RE)].length;
		if (edRelHits > 0) actualBaseline.citationClarity[`editorial:${slug}`] = edRelHits;

		// Gate 5: Statement vs TestSpec
		let stmtSpecIssues = 0;
		if (pYaml.spec.mode === 'call' && (pYaml.spec.order === 'any' || pYaml.spec.order === 'any-nested')) {
			if (!ORDER_ANY_RE.test(stmtMd)) stmtSpecIssues++;
		}
		if (pYaml.spec.mode === 'stdio' && pYaml.spec.ignoreCase) {
			if (!IGNORE_CASE_RE.test(stmtMd)) stmtSpecIssues++;
		}
		const stmtProse = stripCodeAndMath(stmtMd);
		if (/[$\u2013\u2014]/.test(stmtProse)) stmtSpecIssues += (stmtProse.match(/[$\u2013\u2014]/g) ?? []).length;
		const asciiCmp = stmtProse.match(RAW_ASCII_CMP_RE);
		if (asciiCmp) stmtSpecIssues += asciiCmp.length;
		if (stmtSpecIssues > 0) actualBaseline.statementVsSpec[slug] = stmtSpecIssues;

		// Gate 6: KaTeX strict CSP on statement.md & editorial.md
		checkMathInMarkdown(stmtMd, `problems/${slug}/statement.md`, gateErrors['6-katex-csp']!);
		checkMathInMarkdown(edMd, `problems/${slug}/editorial.md`, gateErrors['6-katex-csp']!);

		// Gate 7: Editorial pedagogy gate
		assert(!/^##\s+/m.test(edMd), gateErrors['7-editorial-pedagogy']!, `${slug}: editorial.md uses ## heading (only ### allowed)`);
		const edLen = plainTextUtf16Length(edMd);
		assert(edLen < 12000, gateErrors['7-editorial-pedagogy']!, `${slug}: editorial length ${edLen} >= 12000 UTF-16 chars`);
		const edCodeBlocks = extractFencedPythonBlocks(edMd);
		assert(edCodeBlocks.length >= 1, gateErrors['7-editorial-pedagogy']!, `${slug}: editorial has 0 python blocks`);
		const timeCount = (edMd.match(/Время:/g) ?? []).length;
		const memCount = (edMd.match(/Дополнительная память:/g) ?? []).length;
		assert(timeCount >= edCodeBlocks.length && memCount >= edCodeBlocks.length && edMd.includes('O('), gateErrors['7-editorial-pedagogy']!, `${slug}: missing Время:/Дополнительная память:/O(`);
		if (/[$\u2013\u2014]/.test(edMd + JSON.stringify(figs))) {
			gateErrors['7-editorial-pedagogy']!.push(`${slug}: editorial or figures contain $, en-dash, or em-dash`);
		}
		if (!edMd.includes('### Типичные ошибки')) {
			actualBaseline.editorialMissingMistakes[slug] = 1;
		}
		if (!hasConcreteExampleBeforeFirstCode(edMd)) {
			actualBaseline.editorialMissingExample[slug] = 1;
		}

		// Gate 9: Glossary coverage & English DS naming
		const edProse = stripCodeAndMath(edMd);
		const edUntipped = untippedHardWords(edProse, hardWordRe, glossaryRegexes);
		if (edUntipped.length > 0) {
			gateErrors['9-glossary-and-ds']!.push(`editorial/${slug}: untipped hard words: ${edUntipped.slice(0, 5).join(', ')}`);
		}
		const edRuDs = [...(edMd + ' ' + JSON.stringify(figs)).matchAll(RUSSIAN_DS_RE)].map(m => m[0]);
		if (edRuDs.length > 0) {
			gateErrors['9-glossary-and-ds']!.push(`editorial/${slug}: Russian DS names: ${edRuDs.slice(0, 5).join(', ')}`);
		}
		if (poolSet.has('set')) {
			const setStmtUntipped = untippedHardWords(stmtProse, hardWordRe, glossaryRegexes);
			if (setStmtUntipped.length > 0) {
				gateErrors['9-glossary-and-ds']!.push(`statement/${slug}: untipped hard words: ${setStmtUntipped.slice(0, 5).join(', ')}`);
			}
			const noteUntipped = untippedHardWords(pYaml.complexityNote ?? '', hardWordRe, glossaryRegexes);
			if (noteUntipped.length > 0) {
				gateErrors['9-glossary-and-ds']!.push(`complexityNote/${slug}: untipped hard words: ${noteUntipped.slice(0, 5).join(', ')}`);
			}
			for (const hint of pYaml.hints) {
				const hUntipped = untippedHardWords(hint, hardWordRe, glossaryRegexes);
				if (hUntipped.length > 0) {
					gateErrors['9-glossary-and-ds']!.push(`hints/${slug}: untipped hard words: ${hUntipped.slice(0, 5).join(', ')}`);
				}
			}
			const setRuDs = [...(stmtMd + ' ' + (pYaml.complexityNote ?? '') + ' ' + pYaml.teaser).matchAll(RUSSIAN_DS_RE)].map(m => m[0]);
			if (setRuDs.length > 0) {
				gateErrors['9-glossary-and-ds']!.push(`set-task/${slug}: Russian DS names: ${setRuDs.slice(0, 5).join(', ')}`);
			}
		}

		// Gate 10: Informal register
		const stmtFormal = countFormalRegister(stmtMd);
		if (stmtFormal > 0) actualBaseline.formalRegister[`statement:${slug}`] = stmtFormal;
		const edFormal = countFormalRegister(edMd);
		if (edFormal > 0) actualBaseline.formalRegister[`editorial:${slug}`] = edFormal;
		const noteFormal = countFormalRegister([pYaml.teaser, pYaml.complexityNote ?? '', ...pYaml.hints].join('\n'));
		if (noteFormal > 0) actualBaseline.formalRegister[`meta:${slug}`] = noteFormal;

		problemsBySlug.set(slug, { yaml: pYaml, tests, statement: stmtMd, editorial: edMd, figures: figs });

		// Prepare Python 3.14 Gate 4 + Gate 8 payload (deduplicated test cases across examples + standard + hidden).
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
			spec: pYaml.spec,
			starterCode: pYaml.starterCode,
			referencePath: refPath,
			editorialBlocks: edCodeBlocks,
			cases: allCases,
			isSet: poolSet.has('set'),
			checkerPath,
			libDir: path.join(contentDir, '_lib'),
		});
	}

	// --- Load and validate all 13 sets ---
	const setsRoot = path.join(contentDir, 'sets');
	const setDirs = readdirSync(setsRoot, { withFileTypes: true })
		.filter(d => d.isDirectory())
		.map(d => d.name)
		.sort();
	const sets = setDirs.map(dir => readYaml<SetYaml>(path.join(setsRoot, dir, 'set.yaml'))).sort((a, b) => a.order - b.order);
	assert(sets.length === 13, gateErrors['1-schema-and-parity']!, `expected 13 sets, found ${sets.length}`);

	const validSetTitles = new Set(sets.map(s => s.title));
	const seenGroups = new Set<string>();
	let prevGroup = '';
	const earlierChapters = new Set<string>();
	const seenTaskOwner = new Map<string, string>();
	const seenCardIds = new Set<string>();
	const seenLessonFigIds = new Set<string>();
	const quizzesByDeck = new Map<string, QuizYaml>();
	const lessonFiguresByDeck = new Map<string, Figure[]>();

	for (let sIdx = 0; sIdx < sets.length; sIdx++) {
		const set = sets[sIdx]!;
		const setDir = path.join(setsRoot, set.slug);
		assert(set.order === sIdx + 1, gateErrors['1-schema-and-parity']!, `set ${set.slug}: order ${set.order} != ${sIdx + 1}`);
		assert(SLUG_RE.test(set.slug), gateErrors['1-schema-and-parity']!, `set ${set.slug}: invalid slug`);
		assert(isNonEmptyString(set.group), gateErrors['1-schema-and-parity']!, `set ${set.slug}: empty group`);
		if (set.group !== prevGroup && seenGroups.has(set.group)) {
			gateErrors['1-schema-and-parity']!.push(`set ${set.slug}: non-contiguous repeated group ${set.group}`);
		}
		seenGroups.add(set.group);
		prevGroup = set.group;

		for (const topic of set.topics) {
			assert(canonicalTopics.has(topic), gateErrors['1-schema-and-parity']!, `set ${set.slug}: unknown topic ${topic}`);
		}
		const sumUntipped = untippedHardWords(set.summary, hardWordRe, glossaryRegexes);
		if (sumUntipped.length > 0) gateErrors['9-glossary-and-ds']!.push(`set/${set.slug} summary: untipped: ${sumUntipped.join(', ')}`);
		const setRuDs = [...(set.summary + ' ' + set.title).matchAll(RUSSIAN_DS_RE)].map(m => m[0]);
		if (setRuDs.length > 0) gateErrors['9-glossary-and-ds']!.push(`set/${set.slug}: Russian DS names: ${setRuDs.join(', ')}`);

		const setUrls = new Set<string>();
		const seenChapSlugs = new Set<string>();
		for (let cIdx = 0; cIdx < set.chapters.length; cIdx++) {
			const ch = set.chapters[cIdx]!;
			const deck = `${set.slug}-${ch.number}`;
			assert(ch.number === cIdx + 1, gateErrors['1-schema-and-parity']!, `${deck}: non-sequential chapter number`);
			assert(SLUG_RE.test(ch.slug) && !seenChapSlugs.has(ch.slug), gateErrors['1-schema-and-parity']!, `${deck}: invalid/duplicate chapter slug ${ch.slug}`);
			seenChapSlugs.add(ch.slug);

			// Prerequisites: earlier only, not previous of same set, no duplicates.
			const seenPrereq = new Set<string>();
			for (const pr of ch.prerequisites ?? []) {
				const prKey = `${pr.set}/${pr.chapter}`;
				assert(earlierChapters.has(prKey), gateErrors['1-schema-and-parity']!, `${deck}: prerequisite ${prKey} is not an earlier chapter`);
				assert(!(pr.set === set.slug && pr.chapter === ch.number - 1), gateErrors['1-schema-and-parity']!, `${deck}: prerequisite cannot name previous chapter of same set`);
				assert(!seenPrereq.has(prKey), gateErrors['1-schema-and-parity']!, `${deck}: duplicate prerequisite ${prKey}`);
				seenPrereq.add(prKey);
			}
			earlierChapters.add(`${set.slug}/${ch.number}`);

			// Links
			assert(ch.links.length >= 3 && ch.links.length <= 5, gateErrors['1-schema-and-parity']!, `${deck}: link count ${ch.links.length} not in 3..5`);
			for (const link of ch.links) {
				assert(isNonEmptyString(link.title) && isNonEmptyString(link.source), gateErrors['1-schema-and-parity']!, `${deck}: empty link title/source`);
				let validHttps = false;
				try {
					const u = new URL(link.url);
					validHttps = u.protocol === 'https:' && u.hostname.length > 0;
				} catch {
					validHttps = false;
				}
				assert(validHttps, gateErrors['1-schema-and-parity']!, `${deck}: invalid https link ${link.url}`);
				assert(!setUrls.has(link.url), gateErrors['1-schema-and-parity']!, `${deck}: duplicate link URL ${link.url}`);
				setUrls.add(link.url);
			}

			// Lesson, figures, quiz files
			const lessonMd = readFileSync(path.join(setDir, ch.file), 'utf8');
			const figs = readJson<Figure[]>(path.join(setDir, ch.figures));
			const quiz = readYaml<QuizYaml>(path.join(setDir, ch.quiz));
			quizzesByDeck.set(deck, quiz);
			lessonFiguresByDeck.set(deck, figs);

			assert(lessonMd.startsWith(':::lead\n'), gateErrors['1-schema-and-parity']!, `${deck}: lesson must start with :::lead`);
			assert(plainTextUtf16Length(lessonMd) < 24000, gateErrors['7-editorial-pedagogy']!, `${deck}: lesson exceeds 24000 UTF-16 chars`);

			// Tasks
			const minTasks = (quiz.exercises?.length ?? 0) > 0 ? 0 : 3;
			assert(ch.tasks.length >= minTasks && ch.tasks.length <= 5, gateErrors['1-schema-and-parity']!, `${deck}: task count ${ch.tasks.length} not in ${minTasks}..5`);
			for (const taskSlug of ch.tasks) {
				const prob = problemsBySlug.get(taskSlug);
				assert(prob !== undefined && prob.yaml.pools.includes('set'), gateErrors['1-schema-and-parity']!, `${deck}: unknown or non-set task ${taskSlug}`);
				assert(!seenTaskOwner.has(taskSlug), gateErrors['1-schema-and-parity']!, `${deck}: task ${taskSlug} already owned by ${seenTaskOwner.get(taskSlug)}`);
				seenTaskOwner.set(taskSlug, deck);
			}

			// Lesson figures
			const figPlaceholders = extractDirectiveIds(lessonMd, 'figure');
			assert(JSON.stringify(figPlaceholders) === JSON.stringify(figs.map(f => f.id)), gateErrors['1-schema-and-parity']!, `${deck}: lesson :::figure mismatch`);
			for (const fig of figs) {
				assert(!seenLessonFigIds.has(fig.id), gateErrors['1-schema-and-parity']!, `${deck}: duplicate lesson figure ID ${fig.id}`);
				seenLessonFigIds.add(fig.id);
				checkFigureSchema(fig, `${deck}/figures`, gateErrors['1-schema-and-parity']!);
			}

			// Inline exercises
			const exPlaceholders = extractDirectiveIds(lessonMd, 'exercise');
			const exIds = (quiz.exercises ?? []).map(e => e.id);
			assert(JSON.stringify(exPlaceholders) === JSON.stringify(exIds), gateErrors['1-schema-and-parity']!, `${deck}: :::exercise IDs mismatch`);

			// Quiz cards
			assert(quiz.cards.length >= 6 && quiz.cards.length <= 8, gateErrors['1-schema-and-parity']!, `${deck}: card count ${quiz.cards.length} not in 6..8`);
			for (const card of quiz.cards) {
				assert(!seenCardIds.has(card.id), gateErrors['1-schema-and-parity']!, `${deck}: duplicate card ID ${card.id}`);
				seenCardIds.add(card.id);
				assert(isNonEmptyString(card.prompt) && isNonEmptyString(card.explain), gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: empty prompt or explain`);
				if (card.type === 'choice' || card.type === 'code') {
					assert(Array.isArray(card.options) && card.options.length >= 2 && new Set(card.options).size === card.options.length, gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: invalid options`);
					assert(typeof card.answer === 'number' && Number.isInteger(card.answer) && card.answer >= 0 && card.answer < (card.options?.length ?? 0), gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: invalid answer index`);
					assert(Array.isArray(card.optionExplains) && card.optionExplains.length === card.options?.length, gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: invalid optionExplains`);
					if (typeof card.answer === 'number' && Array.isArray(card.optionExplains)) {
						assert(card.optionExplains[card.answer] === '', gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: right option must have empty optionExplain`);
						for (let oi = 0; oi < card.optionExplains.length; oi++) {
							if (oi !== card.answer) assert(isNonEmptyString(card.optionExplains[oi]), gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: empty optionExplains[${oi}]`);
						}
					}
					if (card.type === 'code') {
						assert(isNonEmptyString(card.code) && isNonEmptyString(card.language), gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: missing code/language`);
						assert((card.code?.match(/___/g) ?? []).length <= 1, gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: more than one blank`);
					}
				} else if (card.type === 'short') {
					assert(typeof card.answer === 'string' && INTEGER_RE.test(card.answer), gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: short answer must be an integer string`);
					assert(isNonEmptyString(card.wrongHint), gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: missing wrongHint`);
					for (const [k, v] of Object.entries(card.commonMistakes ?? {})) {
						assert(INTEGER_RE.test(k) && k !== card.answer && isNonEmptyString(v), gateErrors['1-schema-and-parity']!, `${deck}/${card.id}: invalid commonMistakes[${k}]`);
					}
				} else {
					gateErrors['1-schema-and-parity']!.push(`${deck}/${card.id}: unknown card type`);
				}
			}

			// Gate 3: Citation clarity on lessons
			const lessonRel = [...stripCodeOnly(lessonMd).matchAll(RELATIVE_CITATION_RE)].length;
			if (lessonRel > 0) actualBaseline.citationClarity[`lesson:${deck}`] = lessonRel;
			for (const m of lessonMd.matchAll(EXPLICIT_CITATION_RE)) {
				const cited = m[1]!;
				assert(validSetTitles.has(cited), gateErrors['3-citation-clarity']!, `${deck}: citation «${cited}» does not match any set title`);
			}

			// Gate 6: KaTeX strict CSP on lessons & quiz cards
			checkMathInMarkdown(lessonMd, `sets/${set.slug}/${ch.file}`, gateErrors['6-katex-csp']!);
			for (const card of quiz.cards) {
				const texts = [card.prompt, card.explain, ...(card.options ?? []), ...(card.optionExplains ?? []), ...Object.values(card.commonMistakes ?? {}), card.wrongHint ?? ''];
				for (const t of texts) {
					if (t) checkMathInMarkdown(t, `${deck}/${card.id}`, gateErrors['6-katex-csp']!);
				}
			}

			// Gate 9: Glossary & Russian DS names on lessons and quiz cards
			const lessonProse = stripCodeAndMath(lessonMd);
			const lessonUntipped = untippedHardWords(lessonProse, hardWordRe, glossaryRegexes);
			if (lessonUntipped.length > 0) {
				gateErrors['9-glossary-and-ds']!.push(`lesson/${deck}: untipped hard words: ${lessonUntipped.slice(0, 5).join(', ')}`);
			}
			const chSumUntipped = untippedHardWords(ch.summary, hardWordRe, glossaryRegexes);
			if (chSumUntipped.length > 0) {
				gateErrors['9-glossary-and-ds']!.push(`chapter-summary/${deck}: untipped: ${chSumUntipped.join(', ')}`);
			}
			for (const card of quiz.cards) {
				const cardTexts = [card.prompt, ...(card.options ?? []), card.explain, ...(card.optionExplains ?? []), ...Object.values(card.commonMistakes ?? {}), card.wrongHint ?? ''];
				for (const ct of cardTexts) {
					const cu = untippedHardWords(ct, hardWordRe, glossaryRegexes);
					if (cu.length > 0) {
						gateErrors['9-glossary-and-ds']!.push(`quiz/${deck}/${card.id}: untipped: ${cu.slice(0, 5).join(', ')}`);
					}
				}
			}
			const lessonRuDs = [...(lessonMd + ' ' + ch.summary + ' ' + JSON.stringify(quiz.cards) + ' ' + JSON.stringify(figs)).matchAll(RUSSIAN_DS_RE)].map(m => m[0]);
			if (lessonRuDs.length > 0) {
				gateErrors['9-glossary-and-ds']!.push(`set/${deck}: Russian DS names: ${lessonRuDs.slice(0, 5).join(', ')}`);
			}

			// Gate 10: Informal register on lessons and quiz cards
			const lFormal = countFormalRegister(lessonMd);
			if (lFormal > 0) actualBaseline.formalRegister[`lesson:${deck}`] = lFormal;
			const qText = quiz.cards
				.flatMap(c => [c.prompt, c.explain, ...(c.options ?? []), ...(c.optionExplains ?? []), ...Object.values(c.commonMistakes ?? {}), c.wrongHint ?? ''])
				.join('\n');
			const qFormal = countFormalRegister(qText);
			if (qFormal > 0) actualBaseline.formalRegister[`quiz:${deck}`] = qFormal;
		}
	}

	// Verify explicit citations in editorials against validSetTitles (Gate 3)
	for (const [slug, data] of problemsBySlug) {
		for (const m of data.editorial.matchAll(EXPLICIT_CITATION_RE)) {
			const cited = m[1]!;
			assert(validSetTitles.has(cited), gateErrors['3-citation-clarity']!, `editorial/${slug}: citation «${cited}» does not match any set title`);
		}
	}

	// --- Load and validate tours ---
	const toursRoot = path.join(contentDir, 'tours');
	const tourFiles = readdirSync(toursRoot).filter(f => f.endsWith('.yaml')).sort();
	const tours = tourFiles.map(f => readYaml<TourYaml>(path.join(toursRoot, f))).sort((a, b) => a.order - b.order);
	assert(tours.length === 2, gateErrors['1-schema-and-parity']!, `expected 2 tours, found ${tours.length}`);
	for (let i = 0; i < tours.length; i++) {
		const t = tours[i]!;
		assert(t.order === i + 1, gateErrors['1-schema-and-parity']!, `tour ${t.slug}: order ${t.order} != ${i + 1}`);
		assert(isNonEmptyString(t.title) && isNonEmptyString(t.source) && t.problems.length > 0, gateErrors['1-schema-and-parity']!, `tour ${t.slug}: missing metadata/problems`);
		for (const ref of t.problems) {
			const prob = problemsBySlug.get(ref.slug);
			assert(prob !== undefined && prob.yaml.pools.includes('poleno'), gateErrors['1-schema-and-parity']!, `tour ${t.slug}: unknown or non-poleno problem ${ref.slug}`);
		}
	}

	// --- Byte-for-byte metadata parity ---
	verifyByteParity(sets, quizzesByDeck, lessonFiguresByDeck, problemsBySlug, tours, gateErrors['1-schema-and-parity']!);

	// --- Gate 4 & Gate 8: Python 3.14 starterCode AST + 508/508 reference/editorial execution + constraints_test.py ---
	let pyStats = { pythonVersion: 'skipped', problemsPassed: 0, editorialBlocks: 0, totalCases: 0, generatedCases: 0, constraintsPassed: false };
	if (!skipExec) {
		const pythonBin = resolvePython314();
		const verifyPy = path.join(repoRoot, 'scripts', 'verify-python.py');
		const constraintsTestPath = path.join(contentDir, '_lib', 'constraints_test.py');
		const proc = spawnSync(pythonBin, ['-I', '-B', verifyPy], {
			input: JSON.stringify({ tasks: pythonTasks, constraintsTestPath }),
			encoding: 'utf8',
			maxBuffer: 64 * 1024 * 1024,
		});
		if (proc.status !== 0) {
			gateErrors['8-python-3.14-exec']!.push(`verify-python.py exited with ${String(proc.status)}: ${proc.stderr}`);
		} else {
			const pyOut = JSON.parse(proc.stdout) as {
				pythonVersion: string;
				results: { slug: string; starterErrors: string[]; execErrors: string[]; editorialBlockCount: number; caseCount: number; generatedCount: number }[];
				constraintsTest: { exitCode: number; stdout: string; stderr: string };
			};
			pyStats.pythonVersion = pyOut.pythonVersion;
			for (const res of pyOut.results) {
				for (const se of res.starterErrors) gateErrors['4-starter-code']!.push(`${res.slug}: ${se}`);
				for (const ee of res.execErrors) gateErrors['8-python-3.14-exec']!.push(`${res.slug}: ${ee}`);
				if (res.execErrors.length === 0) pyStats.problemsPassed++;
				pyStats.editorialBlocks += res.editorialBlockCount;
				pyStats.totalCases += res.caseCount;
				pyStats.generatedCases += res.generatedCount;
			}
			pyStats.constraintsPassed = pyOut.constraintsTest.exitCode === 0;
			if (!pyStats.constraintsPassed) {
				gateErrors['8-python-3.14-exec']!.push(`constraints_test.py failed:\n${pyOut.constraintsTest.stderr}`);
			}
		}
	}

	// --- Shrink-only baseline handling ---
	const sortedActual: BaselineFile = {
		spoilerTeaser: sortRecord(actualBaseline.spoilerTeaser),
		citationClarity: sortRecord(actualBaseline.citationClarity),
		statementVsSpec: sortRecord(actualBaseline.statementVsSpec),
		editorialMissingMistakes: sortRecord(actualBaseline.editorialMissingMistakes),
		editorialMissingExample: sortRecord(actualBaseline.editorialMissingExample),
		formalRegister: sortRecord(actualBaseline.formalRegister),
	};

	const shrinkable: string[] = [];
	if (updateBaseline) {
		writeFileSync(baselinePath, JSON.stringify(sortedActual, null, 2) + '\n', 'utf8');
	} else {
		if (!existsSync(baselinePath)) {
			gateErrors['1-schema-and-parity']!.push('missing content/.lint-baseline.json (run with --update-baseline to initialize)');
		} else {
			const baseline = readJson<BaselineFile>(baselinePath);
			checkBaselineBucket('spoilerTeaser', sortedActual.spoilerTeaser, baseline, gateErrors['2-spoiler-teaser']!, shrinkable);
			checkBaselineBucket('citationClarity', sortedActual.citationClarity, baseline, gateErrors['3-citation-clarity']!, shrinkable);
			checkBaselineBucket('statementVsSpec', sortedActual.statementVsSpec, baseline, gateErrors['5-statement-vs-spec']!, shrinkable);
			checkBaselineBucket('editorialMissingMistakes', sortedActual.editorialMissingMistakes, baseline, gateErrors['7-editorial-pedagogy']!, shrinkable);
			checkBaselineBucket('editorialMissingExample', sortedActual.editorialMissingExample, baseline, gateErrors['7-editorial-pedagogy']!, shrinkable);
			checkBaselineBucket('formalRegister', sortedActual.formalRegister, baseline, gateErrors['10-informal-register']!, shrinkable);
		}
	}

	// --- Print summary ---
	const sumValues = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
	console.log(`check-content summary:`);
	console.log(`  problems=${problemsBySlug.size} sets=${sets.length} chapters=${quizzesByDeck.size} cards=${seenCardIds.size} lessonFigures=${seenLessonFigIds.size} tours=${tours.length}`);
	console.log(`  python=${pyStats.pythonVersion} parity=${pyStats.problemsPassed}/${problemsBySlug.size} editorialBlocks=${pyStats.editorialBlocks} uniqueCases=${pyStats.totalCases} generatedCases=${pyStats.generatedCases} constraintsTest=${pyStats.constraintsPassed ? 'PASS' : 'FAIL'}`);
	console.log(`  baseline: spoilerTeaser=${Object.keys(sortedActual.spoilerTeaser).length} (${sumValues(sortedActual.spoilerTeaser)}), citationClarity=${Object.keys(sortedActual.citationClarity).length} (${sumValues(sortedActual.citationClarity)}), statementVsSpec=${Object.keys(sortedActual.statementVsSpec).length} (${sumValues(sortedActual.statementVsSpec)}), editorialMissingMistakes=${Object.keys(sortedActual.editorialMissingMistakes).length}, editorialMissingExample=${Object.keys(sortedActual.editorialMissingExample).length}, formalRegister=${Object.keys(sortedActual.formalRegister).length} (${sumValues(sortedActual.formalRegister)})`);

	if (shrinkable.length > 0) {
		console.log(`  note: ${shrinkable.length} baseline entries can be shrunk with --update-baseline`);
	}

	let failed = false;
	for (const [gate, errs] of Object.entries(gateErrors)) {
		if (errs.length > 0) {
			failed = true;
			console.error(`\nFAIL [${gate}] (${errs.length} issue(s)):`);
			for (const err of errs.slice(0, 30)) console.error(`  - ${err}`);
			if (errs.length > 30) console.error(`  ... and ${errs.length - 30} more`);
		} else {
			console.log(`  PASS [${gate}]`);
		}
	}
	if (failed) process.exit(1);
}

main();
