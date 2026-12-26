// Temporary Phase 1 byte-for-byte parity checks comparing exported content/ JSON
// against existing Go golden files (backend/internal/sets/settest/sets.json, bank, poleno).
// Removed in Phase 2 once Go content loaders are deleted.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Figure, ProblemJson, QuizJson, SetJson, TestsFile, TourJson } from '../shared/schemas.ts';

export interface LoadedProblem {
	json: ProblemJson;
	tests: TestsFile;
	editorialProse: string;
}

interface GoldenFigureRow {
	label?: string;
	cells: (number | string)[];
	marked?: number[];
	dimmed?: number[];
	pointers?: Record<string, number>;
	window?: [number, number];
	tree?: boolean;
}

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
				rows: GoldenFigureRow[];
			}[];
		}[];
	}[];
}

interface GoStdioTest {
	input: string;
	output: string;
}

interface GoBankProblem {
	slug: string;
	title: string;
	rating: number;
	topics: string[];
	ignoreCase: boolean;
	examples: GoStdioTest[];
	tests: GoStdioTest[];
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
		examples: GoStdioTest[];
		tests: GoStdioTest[];
	}[];
}

function assert(cond: boolean, errors: string[], msg: string): void {
	if (!cond) errors.push(msg);
}

function readRawJson<T>(filePath: string): T {
	return JSON.parse(readFileSync(filePath, 'utf8')) as T;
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

function assertStdioTestsParity(
	prefix: string,
	slug: string,
	gotTests: TestsFile,
	wantExamples: GoStdioTest[],
	wantHidden: GoStdioTest[],
	errors: string[],
): void {
	const wantEx = wantExamples.map(e => ({ input: e.input, expected: e.output }));
	const wantHid = wantHidden.map(t => ({ input: t.input, expected: t.output }));
	assert(JSON.stringify(gotTests.examples) === JSON.stringify(wantEx), errors, `${prefix}: ${slug} examples mismatch`);
	assert(JSON.stringify(gotTests.hidden) === JSON.stringify(wantHid), errors, `${prefix}: ${slug} hidden mismatch`);
}

function assertFigureRowsParity(
	deck: string,
	figId: string,
	frameIdx: number,
	gRows: Figure['frames'][number]['rows'],
	wRows: GoldenFigureRow[],
	errors: string[],
): void {
	assert(gRows.length === wRows.length, errors, `parity: ${deck}/${figId} frame[${frameIdx}] row count mismatch`);
	for (let r = 0; r < Math.min(gRows.length, wRows.length); r++) {
		const gr = gRows[r];
		const wr = wRows[r];
		const where = `parity: ${deck}/${figId} frame[${frameIdx}] row[${r}]`;
		const rawPtrs = wr.pointers;
		const wPtrs = rawPtrs ? Object.entries(rawPtrs) : undefined;
		assert((gr.label ?? '') === (wr.label ?? ''), errors, `${where} label mismatch`);
		assert(JSON.stringify(gr.cells) === JSON.stringify(wr.cells), errors, `${where} cells mismatch`);
		assert(JSON.stringify(gr.marked ?? null) === JSON.stringify(wr.marked ?? null), errors, `${where} marked mismatch`);
		assert(JSON.stringify(gr.dimmed ?? null) === JSON.stringify(wr.dimmed ?? null), errors, `${where} dimmed mismatch`);
		assert(JSON.stringify(gr.pointers ?? null) === JSON.stringify(wPtrs ?? null), errors, `${where} pointer order mismatch`);
		assert(JSON.stringify(gr.window ?? null) === JSON.stringify(wr.window ?? null), errors, `${where} window mismatch`);
		assert(Boolean(gr.tree) === Boolean(wr.tree), errors, `${where} tree flag mismatch`);
	}
}

function assertSetTaskParity(
	wTask: GoldenSet['chapters'][number]['tasks'][number],
	problemsBySlug: Map<string, LoadedProblem>,
	errors: string[],
): void {
	const slug = goSlugFromUrl(wTask.url);
	const exported = problemsBySlug.get(slug);
	assert(exported !== undefined, errors, `parity: missing exported set task ${slug}`);
	if (!exported) return;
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

function assertQuizCardsParity(
	deck: string,
	quiz: QuizJson,
	wantCards: GoldenSet['chapters'][number]['cards'],
	errors: string[],
): void {
	assert(quiz.cards.length === wantCards.length, errors, `parity: ${deck} card count mismatch`);
	for (let k = 0; k < Math.min(quiz.cards.length, wantCards.length); k++) {
		const gc = quiz.cards[k];
		const wc = wantCards[k];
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

function verifySetsGoldenParity(
	repoRoot: string,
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
			totalDecks++;
			assert(gCh.number === c + 1, errors, `parity: ${deck} chapter number ${gCh.number} != ${c + 1}`);
			assert(gCh.title === wCh.title, errors, `parity: ${deck} title mismatch`);
			assert(`${got.title}, глава ${gCh.number}` === `${want.title}, глава ${c + 1}`, errors, `parity: ${deck} deck title mismatch`);
			assert(gCh.summary === wCh.summary, errors, `parity: ${deck} summary mismatch`);
			assert(
				JSON.stringify(gCh.prerequisites) === JSON.stringify(wCh.prerequisites ?? []),
				errors,
				`parity: ${deck} prerequisites mismatch`,
			);
			assert(JSON.stringify(gCh.links) === JSON.stringify(wCh.links), errors, `parity: ${deck} links mismatch`);
			assert(
				JSON.stringify(gCh.tasks) === JSON.stringify(wCh.tasks.map(t => goSlugFromUrl(t.url))),
				errors,
				`parity: ${deck} task slugs mismatch`,
			);

			for (const wTask of wCh.tasks) {
				assertSetTaskParity(wTask, problemsBySlug, errors);
			}

			const quiz = quizzesByDeck.get(deck);
			assert(quiz !== undefined, errors, `parity: missing quiz for ${deck}`);
			if (quiz) {
				totalCards += quiz.cards.length;
				assertQuizCardsParity(deck, quiz, wCh.cards, errors);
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
					assertFigureRowsParity(deck, gf.id, fr, gf.frames[fr].rows, wf.frames[fr].rows, errors);
				}
			}
		}
	}
	assert(totalDecks === 48, errors, `parity: total quiz decks ${totalDecks} != 48`);
	assert(totalCards === 376, errors, `parity: total quiz cards ${totalCards} != 376`);
	assert(totalLessonFigs === 117, errors, `parity: total lesson figures ${totalLessonFigs} != 117`);
}

function verifyBankGoldenParity(
	repoRoot: string,
	problemsBySlug: Map<string, LoadedProblem>,
	errors: string[],
): void {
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
			assertStdioTestsParity('parity(bank)', w.slug, exp.tests, w.examples, w.tests, errors);
		}
	}
	assert(bankCount === 298, errors, `parity(bank): count ${bankCount} != 298`);
}

function verifyPolenoGoldenParity(
	repoRoot: string,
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
			assertStdioTestsParity('parity(poleno)', wp.slug, exp.tests, wp.examples, wp.tests, errors);
		}
	}
}

export function verifyGoldenParity(
	repoRoot: string,
	sets: SetJson[],
	quizzesByDeck: Map<string, QuizJson>,
	lessonFiguresByDeck: Map<string, Figure[]>,
	problemsBySlug: Map<string, LoadedProblem>,
	tours: TourJson[],
	errors: string[],
): void {
	verifySetsGoldenParity(repoRoot, sets, quizzesByDeck, lessonFiguresByDeck, problemsBySlug, errors);
	verifyBankGoldenParity(repoRoot, problemsBySlug, errors);
	verifyPolenoGoldenParity(repoRoot, tours, problemsBySlug, errors);
}
