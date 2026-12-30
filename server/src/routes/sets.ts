import type { Context, Hono } from 'hono';
import {
	parseChapterIndex,
	type ChapterRef,
	type LearningSetDetails,
	type LearningSetSummary,
	type LectureTrack,
	type ProblemSets,
	type QuizDeck,
	type SetTaskRow,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentSet, QueryExecutor } from '../context.ts';
import { notFound, requireRole } from '../errors.ts';
import { assertUuid } from '../http.ts';
import { acceptedSetSlugs } from './game.ts';
import { getProblem, methodNotAllowed, SOLVED_SQL } from './problems.ts';
import { loadQuizDecks } from './quiz.ts';

export function loadTrackSetSummaries(
	sets: readonly ContentSet[],
	acceptedSet: ReadonlySet<string>,
): LearningSetSummary[] {
	return sets.map(set => {
		let taskCount = 0;
		let acceptedCount = 0;
		for (const chapter of set.chapters) {
			for (const task of chapter.tasks) {
				taskCount++;
				if (acceptedSet.has(task.slug)) {
					acceptedCount++;
				}
			}
		}
		return {
			slug: set.slug,
			title: set.title,
			group: set.group,
			summary: set.summary,
			topics: [...set.topics],
			chapterCount: set.chapters.length,
			taskCount,
			acceptedCount,
		};
	});
}

export async function loadSetSummaries(
	ctx: AppContext,
	q: QueryExecutor,
	preloadedAccepted?: ReadonlySet<string>,
): Promise<LearningSetSummary[]> {
	const acceptedSet = preloadedAccepted ?? (await acceptedSetSlugs(ctx, q));
	return loadTrackSetSummaries(ctx.content.sets, acceptedSet);
}

export async function loadTrackSetDetails(
	ctx: AppContext,
	set: ContentSet,
	decks: readonly QuizDeck[],
	track: LectureTrack,
): Promise<LearningSetDetails> {
	const slugs = set.chapters.flatMap(ch => ch.tasks.map(t => t.slug));
	const library = new Map<string, { problemId: string; accepted: boolean }>();
	if (slugs.length > 0) {
		const res = await ctx.db.query<{ slug: string; id: string; accepted: boolean }>(
			`SELECT p.slug, p.id, ${SOLVED_SQL} AS accepted FROM problems p WHERE p.slug = ANY($1::text[])`,
			[slugs],
		);
		for (const row of res.rows) {
			library.set(row.slug, { problemId: row.id, accepted: Boolean(row.accepted) });
		}
	}

	const deckByChapter = new Map<number, QuizDeck>();
	for (const deck of decks) {
		if (deck.chapter.set === set.slug) {
			deckByChapter.set(deck.chapter.number, deck);
		}
	}

	return {
		slug: set.slug,
		title: set.title,
		group: set.group,
		summary: set.summary,
		topics: [...set.topics],
		chapters: set.chapters.map((chapter, idx) => {
			const chapterNum = idx + 1;
			const prerequisites: ChapterRef[] = chapter.prerequisites.map(need => {
				const otherSet = track === 'topka' ? ctx.content.getTopkaSet(need.set) : ctx.content.getSet(need.set);
				const otherChapter =
					track === 'topka' ? ctx.content.getTopkaChapter(need.set, need.chapter) : ctx.content.getChapter(need.set, need.chapter);
				return {
					set: need.set,
					setTitle: otherSet?.title ?? '',
					number: need.chapter,
					title: otherChapter?.title ?? '',
					...(track === 'topka' ? { track: 'topka' as const } : {}),
				};
			});
			const tasks: SetTaskRow[] = chapter.tasks.map(task => {
				const lib = library.get(task.slug);
				return {
					slug: task.slug,
					label: task.label,
					url: task.url,
					...(task.number !== undefined ? { number: task.number } : {}),
					title: task.title,
					difficulty: task.difficulty,
					topics: [...task.topics],
					note: task.note,
					...(task.statement !== undefined ? { statement: task.statement } : {}),
					tests: { ...task.spec, cases: task.cases.map(tc => ({ input: tc.input, expected: tc.expected })) },
					problemId: lib?.problemId ?? null,
					accepted: lib?.accepted ?? false,
				};
			});
			const quiz = deckByChapter.get(chapterNum) ?? {
				slug: chapter.deckSlug,
				title: `${set.title}, глава ${String(chapterNum)}`,
				chapter: {
					set: set.slug,
					setTitle: set.title,
					number: chapterNum,
					title: chapter.title,
					...(track === 'topka' ? { track: 'topka' as const } : {}),
				},
				cardCount: chapter.cards.length,
				best: null,
				bestTotal: null,
				nextAt: null,
			};
			return {
				number: chapterNum,
				title: chapter.title,
				summary: chapter.summary,
				prerequisites,
				links: [...chapter.links],
				quiz,
				tasks,
			};
		}),
	};
}

async function listSets(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const summaries = await loadSetSummaries(ctx, ctx.db);
	return c.json(summaries, 200);
}

async function getSetDetails(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const set = ctx.content.getSet(c.req.param('slug') ?? '');
	if (!set) {
		throw notFound('Такого набора нет.');
	}
	const decks = await loadQuizDecks(ctx, ctx.db);
	const details = await loadTrackSetDetails(ctx, set, decks, 'set');
	return c.json(details, 200);
}

export function serveTrackLesson(c: Context<AppEnv>, track: LectureTrack): Response {
	const ctx = c.get('ctx');
	const slug = c.req.param('slug') ?? '';
	const set = track === 'topka' ? ctx.content.getTopkaSet(slug) : ctx.content.getSet(slug);
	if (!set) {
		throw notFound('Такого набора нет.');
	}
	const num = parseChapterIndex(c.req.param('number') ?? '');
	if (num === null) {
		throw notFound('Такой главы нет.');
	}
	const chapter = track === 'topka' ? ctx.content.getTopkaChapter(set.slug, num) : ctx.content.getChapter(set.slug, num);
	if (!chapter) {
		throw notFound('Такой главы нет.');
	}
	return c.json({ html: chapter.lessonHtml, figures: [...chapter.figures] }, 200);
}

async function getProblemSets(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	const problem = await getProblem(ctx.db, ctx.content, problemId);
	const res = await ctx.db.query<{ set_slug: string }>(
		'SELECT set_slug FROM problem_sets WHERE problem_id = $1',
		[problemId],
	);
	const linked = new Set(res.rows.map(r => r.set_slug));

	const chapters: ChapterRef[] = [];
	const seen = new Set<string>();
	for (const chapter of ctx.content.getChaptersOf(problem.slug)) {
		const key = `${chapter.set}/${String(chapter.number)}`;
		if (!seen.has(key)) {
			seen.add(key);
			chapters.push(chapter);
		}
	}
	const sets = ctx.content.sets
		.filter(set => linked.has(set.slug))
		.map(set => ({ slug: set.slug, title: set.title }));

	const payload: ProblemSets = { chapters, sets };
	return c.json(payload, 200);
}

async function mutateProblemSetLink(c: Context<AppEnv>, link: boolean): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	const slug = c.req.param('slug') ?? '';
	await getProblem(ctx.db, ctx.content, problemId);
	requireRole(c.get('user'), 'parent');
	if (!ctx.content.getSet(slug)) {
		throw notFound('Такого набора нет.');
	}
	const sql = link
		? 'INSERT INTO problem_sets (problem_id, set_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING'
		: 'DELETE FROM problem_sets WHERE problem_id = $1 AND set_slug = $2';
	await ctx.db.query(sql, [problemId, slug]);
	return c.body(null, 204);
}

export function registerSetsRoutes(api: Hono<AppEnv>): void {
	api.get('/sets', listSets);
	api.all('/sets', methodNotAllowed(['GET']));

	api.get('/sets/:slug', getSetDetails);
	api.all('/sets/:slug', methodNotAllowed(['GET']));

	api.get('/sets/:slug/lesson/:number', c => serveTrackLesson(c, 'set'));
	api.all('/sets/:slug/lesson/:number', methodNotAllowed(['GET']));

	api.get('/problems/:id/sets', getProblemSets);
	api.all('/problems/:id/sets', methodNotAllowed(['GET']));

	api.put('/problems/:id/sets/:slug', c => mutateProblemSetLink(c, true));
	api.delete('/problems/:id/sets/:slug', c => mutateProblemSetLink(c, false));
	api.all('/problems/:id/sets/:slug', methodNotAllowed(['PUT', 'DELETE']));
}
