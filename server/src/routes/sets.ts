import type { Context, Hono } from 'hono';
import type {
	ChapterRef,
	LearningSetDetails,
	LearningSetSummary,
	QuizDeck,
	SetTaskRow,
} from '../../../shared/leetcode.ts';
import type { AppEnv } from '../context.ts';
import { notFound, requireRole } from '../errors.ts';
import { assertUuid } from '../http.ts';
import { getProblem, methodNotAllowed, SOLVED_SQL } from './problems.ts';
import { loadQuizDecks } from './quiz.ts';

function parseChapterNumber(raw: string): number | null {
	if (raw.length !== 1 && raw.length !== 2) return null;
	const first = raw.charCodeAt(0);
	if (first < 49 || first > 57) return null;
	if (raw.length === 2) {
		const second = raw.charCodeAt(1);
		if (second < 48 || second > 57) return null;
	}
	return Number(raw);
}

async function listSets(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const allSlugs: string[] = [];
	for (const set of ctx.content.sets) {
		for (const chapter of set.chapters) {
			for (const task of chapter.tasks) {
				allSlugs.push(task.slug);
			}
		}
	}
	const acceptedSet = new Set<string>();
	if (allSlugs.length > 0) {
		const res = await ctx.db.query<{ slug: string }>(
			`SELECT p.slug FROM problems p WHERE p.slug = ANY($1::text[]) AND ${SOLVED_SQL}`,
			[allSlugs],
		);
		for (const row of res.rows) {
			acceptedSet.add(row.slug);
		}
	}

	const summaries: LearningSetSummary[] = ctx.content.sets.map(set => {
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
	return c.json(summaries, 200);
}

async function getSetDetails(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const set = ctx.content.getSet(c.req.param('slug') ?? '');
	if (!set) {
		throw notFound('Такого набора нет.');
	}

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

	const decks = await loadQuizDecks(ctx, ctx.db);
	const deckByChapter = new Map<number, QuizDeck>();
	for (const deck of decks) {
		if (deck.chapter.set === set.slug) {
			deckByChapter.set(deck.chapter.number, deck);
		}
	}

	const details: LearningSetDetails = {
		slug: set.slug,
		title: set.title,
		group: set.group,
		summary: set.summary,
		topics: [...set.topics],
		chapters: set.chapters.map((chapter, idx) => {
			const chapterNum = idx + 1;
			const prerequisites: ChapterRef[] = chapter.prerequisites.map(need => {
				const otherSet = ctx.content.getSet(need.set);
				const otherChapter = ctx.content.getChapter(need.set, need.chapter);
				return {
					set: need.set,
					setTitle: otherSet?.title ?? '',
					number: need.chapter,
					title: otherChapter?.title ?? '',
				};
			});
			const tasks: SetTaskRow[] = chapter.tasks.map(task => {
				const lib = library.get(task.slug);
				return {
					...task,
					problemId: lib?.problemId ?? null,
					accepted: lib?.accepted ?? false,
				};
			});
			const quiz = deckByChapter.get(chapterNum) ?? {
				slug: chapter.deckSlug,
				title: `${set.title}, глава ${String(chapterNum)}`,
				chapter: { set: set.slug, setTitle: set.title, number: chapterNum, title: chapter.title },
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
	return c.json(details, 200);
}

function getLesson(c: Context<AppEnv>): Response {
	const ctx = c.get('ctx');
	const set = ctx.content.getSet(c.req.param('slug') ?? '');
	if (!set) {
		throw notFound('Такого набора нет.');
	}
	const num = parseChapterNumber(c.req.param('number') ?? '');
	if (num === null) {
		throw notFound('Такой главы нет.');
	}
	const chapter = ctx.content.getChapter(set.slug, num);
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

	return c.json({ chapters, sets }, 200);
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

	api.get('/sets/:slug/lesson/:number', getLesson);
	api.all('/sets/:slug/lesson/:number', methodNotAllowed(['GET']));

	api.get('/problems/:id/sets', getProblemSets);
	api.all('/problems/:id/sets', methodNotAllowed(['GET']));

	api.put('/problems/:id/sets/:slug', c => mutateProblemSetLink(c, true));
	api.delete('/problems/:id/sets/:slug', c => mutateProblemSetLink(c, false));
	api.all('/problems/:id/sets/:slug', methodNotAllowed(['PUT', 'DELETE']));
}
