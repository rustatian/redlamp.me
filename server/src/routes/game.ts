import type { Context, Hono } from 'hono';
import { addCalendarDays, isCalendarDate } from '../../../shared/dates.ts';
import type { BadgeId, Game } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentSet, QueryExecutor } from '../context.ts';
import { requireRole } from '../errors.ts';
import { formatDate } from '../http.ts';
import { methodNotAllowed, SOLVED_SQL } from './problems.ts';

export const BADGE_IDS: readonly BadgeId[] = [
	'first-accept',
	'three-day-streak',
	'first-hard',
	'ten-accepted',
	'independent-five',
	'set-cleared',
	'week-no-miss',
	'month-no-miss',
	'twenty-five-accepted',
	'fifty-accepted',
	'fifty-cards',
	'ten-recalls',
	'first-codeforces',
	'first-try',
	'two-sets',
	'level-five',
];

interface GameTotalsRow {
	accepted: string | number;
	hard: string | number;
	accepted_xp: string | number;
	independent: string | number;
	recalls: string | number;
	cards: string | number;
	passed_tests: string | number;
	failed_runs: string | number;
	first_try: string | number;
	codeforces: string | number;
}

interface GameTotals {
	accepted: number;
	hard: number;
	acceptedXp: number;
	independent: number;
	recalls: number;
	cards: number;
	passedTests: number;
	failedRuns: number;
	firstTry: number;
	codeforces: number;
	streak: boolean;
	longest: number;
	cleared: number;
}

function hasStreak(days: readonly string[]): boolean {
	const saved = new Set(days);
	for (const day of days) {
		if (!isCalendarDate(day)) continue;
		const next = addCalendarDays(day, 1);
		const after = addCalendarDays(day, 2);
		if (saved.has(next) && saved.has(after)) {
			return true;
		}
	}
	return false;
}

function gameOf(t: GameTotals): Game {
	const xp = Math.max(
		0,
		t.acceptedXp + 10 * t.independent + 5 * t.recalls + 2 * t.cards + 10 * t.passedTests - 2 * t.failedRuns,
	);
	let level = 1;
	while (xp >= 50 * level * (level + 1)) {
		level++;
	}
	const earned: Record<BadgeId, boolean> = {
		'first-accept': t.accepted >= 1,
		'three-day-streak': t.streak,
		'first-hard': t.hard >= 1,
		'ten-accepted': t.accepted >= 10,
		'independent-five': t.independent >= 5,
		'set-cleared': t.cleared >= 1,
		'week-no-miss': t.longest >= 7,
		'month-no-miss': t.longest >= 30,
		'twenty-five-accepted': t.accepted >= 25,
		'fifty-accepted': t.accepted >= 50,
		'fifty-cards': t.cards >= 50,
		'ten-recalls': t.recalls >= 10,
		'first-codeforces': t.codeforces >= 1,
		'first-try': t.firstTry >= 1,
		'two-sets': t.cleared >= 2,
		'level-five': level >= 5,
	};
	return {
		xp,
		level,
		levelXp: 50 * level * (level - 1),
		nextLevelXp: 50 * level * (level + 1),
		badges: BADGE_IDS.map(id => ({ id, earned: earned[id] })),
	};
}

export async function acceptedTrackSlugs(sets: readonly ContentSet[], q: QueryExecutor): Promise<Set<string>> {
	const allSlugs: string[] = [];
	for (const set of sets) {
		for (const chapter of set.chapters) {
			for (const task of chapter.tasks) {
				allSlugs.push(task.slug);
			}
		}
	}
	if (allSlugs.length === 0) return new Set();
	const res = await q.query<{ slug: string }>(
		`SELECT p.slug FROM problems p WHERE p.slug = ANY($1::text[]) AND ${SOLVED_SQL}`,
		[allSlugs],
	);
	return new Set(res.rows.map(r => r.slug));
}

export function acceptedSetSlugs(ctx: AppContext, q: QueryExecutor): Promise<Set<string>> {
	return acceptedTrackSlugs(ctx.content.sets, q);
}

/** Compute live XP, level, badges, and newly earned badges without writing to Postgres. */
export async function computeGame(
	ctx: AppContext,
	q: QueryExecutor,
	preloadedAccepted?: ReadonlySet<string>,
): Promise<{ game: Game; missing: BadgeId[] }> {
	const topkaProblemSlugs = ctx.content.topkaProblemSlugs;
	const topkaDeckSlugs = ctx.content.topkaDeckSlugs;
	const totalsRes = await q.query<GameTotalsRow>(
		`SELECT
		   count(*) AS accepted,
		   count(*) FILTER (WHERE p.difficulty = 'hard') AS hard,
		   coalesce(sum(CASE p.difficulty WHEN 'easy' THEN 10 WHEN 'medium' THEN 20 ELSE 40 END), 0) AS accepted_xp,
		   count(*) FILTER (
		     WHERE EXISTS(SELECT 1 FROM attempts a WHERE a.problem_id = p.id AND a.state = 'saved' AND a.understanding = 'independent')
		        OR EXISTS(SELECT 1 FROM reviews r WHERE r.problem_id = p.id AND r.result = 'independent')
		   ) AS independent,
		   (SELECT count(*) FROM (
		     SELECT DISTINCT r.problem_id, r.reviewed_on
		     FROM reviews r
		     JOIN problems rp ON rp.id = r.problem_id
		     WHERE NOT (rp.slug = ANY($1::text[]))
		   ) recalls) AS recalls,
		   (SELECT count(*) FROM card_answers WHERE correct)
		     + (SELECT coalesce(sum(best), 0)::bigint FROM (
		       SELECT max(correct) AS best
		       FROM quiz_attempts
		       WHERE passed AND NOT (deck = ANY($2::text[]))
		       GROUP BY deck
		     ) decks) AS cards,
		   (SELECT count(DISTINCT tr.problem_id)
		     FROM test_runs tr
		     JOIN problems tp ON tp.id = tr.problem_id
		     WHERE tr.passed = tr.total AND tr.total > 0 AND NOT (tp.slug = ANY($1::text[]))) AS passed_tests,
		   (SELECT coalesce(sum(least(fails, 3)), 0)::bigint FROM (
		     SELECT count(*) AS fails
		     FROM test_runs tr
		     JOIN problems tp ON tp.id = tr.problem_id
		     WHERE tr.passed < tr.total AND NOT (tp.slug = ANY($1::text[]))
		     GROUP BY tr.problem_id, tr.run_on
		   ) days) AS failed_runs,
		   (SELECT count(*) FROM test_runs r
		     JOIN problems tp ON tp.id = r.problem_id
		     WHERE r.passed = r.total AND r.total > 0 AND NOT (tp.slug = ANY($1::text[]))
		       AND NOT EXISTS (
		         SELECT 1 FROM test_runs o
		         WHERE o.problem_id = r.problem_id
		           AND (o.created_at < r.created_at OR (o.created_at = r.created_at AND o.id <> r.id AND (o.passed < o.total OR o.total = 0)))
		       )) AS first_try,
		   count(*) FILTER (WHERE p.slug LIKE 'cf-%') AS codeforces
		 FROM problems p
		 WHERE ${SOLVED_SQL} AND NOT (p.slug = ANY($1::text[]))`,
		[topkaProblemSlugs, topkaDeckSlugs],
	);
	const row = totalsRes.rows[0];

	const saveDaysRes = await q.query<{ day: string }>(
		`SELECT DISTINCT to_char(a.saved_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day
		 FROM attempts a
		 JOIN problems p ON p.id = a.problem_id
		 WHERE a.state = 'saved' AND a.saved_at IS NOT NULL AND NOT (p.slug = ANY($1::text[]))`,
		[topkaProblemSlugs],
	);
	const longestRes = await q.query<{ longest: string | number }>(
		'SELECT coalesce(max(n), 0) AS longest FROM (SELECT count(*) AS n FROM (SELECT day - (row_number() OVER (ORDER BY day))::int AS run FROM visits) runs GROUP BY run) lengths',
	);
	const accepted = preloadedAccepted ?? (await acceptedSetSlugs(ctx, q));

	let cleared = 0;
	for (const set of ctx.content.sets) {
		const slugs = set.chapters.flatMap(ch => ch.tasks.map(t => t.slug));
		if (slugs.length > 0 && slugs.every(slug => accepted.has(slug))) {
			cleared++;
		}
	}

	const result = gameOf({
		accepted: Number(row.accepted),
		hard: Number(row.hard),
		acceptedXp: Number(row.accepted_xp),
		independent: Number(row.independent),
		recalls: Number(row.recalls),
		cards: Number(row.cards),
		passedTests: Number(row.passed_tests),
		failedRuns: Number(row.failed_runs),
		firstTry: Number(row.first_try),
		codeforces: Number(row.codeforces),
		streak: hasStreak(saveDaysRes.rows.map(r => r.day)),
		longest: Number(longestRes.rows[0].longest),
		cleared,
	});

	const storedRes = await q.query<{ id: string }>('SELECT id FROM earned_badges');
	const stored = new Set(storedRes.rows.map(r => r.id));
	const missing: BadgeId[] = [];
	for (const badge of result.badges) {
		if (stored.has(badge.id)) {
			badge.earned = true;
		} else if (badge.earned && badge.id !== 'level-five') {
			missing.push(badge.id);
		}
	}
	return { game: result, missing };
}

/** Persist any newly satisfied badges (excluding live level-five) and return updated Game state. */
export async function refreshGame(ctx: AppContext, q: QueryExecutor): Promise<Game> {
	const { game, missing } = await computeGame(ctx, q);
	if (missing.length > 0) {
		await q.query(
			'INSERT INTO earned_badges (id) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING',
			[missing],
		);
	}
	return game;
}

async function handleGame(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const { game } = await ctx.db.txReadOnly(tx => computeGame(ctx, tx));
	return c.json(game, 200);
}

async function handleVisit(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	requireRole(c.get('user'), 'student');
	const today = formatDate(ctx.now());

	const game = await ctx.db.tx<Game | null>(async tx => {
		const inserted = await tx.query('INSERT INTO visits (day) VALUES ($1) ON CONFLICT DO NOTHING', [today]);
		if (inserted.rowCount === 0) {
			return null;
		}
		return refreshGame(ctx, tx);
	});

	if (game === null) {
		return c.body(null, 204);
	}
	return c.json(game, 200);
}

export function registerGameRoutes(api: Hono<AppEnv>): void {
	api.get('/game', handleGame);
	api.all('/game', methodNotAllowed(['GET']));

	api.post('/visit', handleVisit);
	api.all('/visit', methodNotAllowed(['POST']));
}
