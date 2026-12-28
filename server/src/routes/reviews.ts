import crypto from 'node:crypto';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import type {
	Acceptance,
	AttemptSummary,
	BadgeId,
	ContestClock,
	Dashboard,
	Distribution,
	Game,
	Problem,
	Revision,
	SetTaskRow,
	TodayResponse,
	Understanding,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentSetTask, QueryExecutor } from '../context.ts';
import { invalidInput, requireRole } from '../errors.ts';
import {
	assertCalendarDate,
	assertRowChanged,
	assertUuid,
	formatDate,
	formatTs,
	isCalendarDate,
	makePage,
	MAX_SAFE_INTEGER,
	parsePagination,
	readJsonBody,
} from '../http.ts';
import {
	getProblem,
	mapProblemRow,
	methodNotAllowed,
	parseSafeInteger,
	parseStrictObject,
	parseText,
	PROBLEM_COLUMNS,
	SOLVED_SQL,
} from './problems.ts';
import type { ProblemRow } from './problems.ts';
import { loadQuizDecks } from './quiz.ts';
import { loadSetSummaries } from './sets.ts';
import { problemCanonicalUrl, taskLabel } from './text-utils.ts';

const REVIEW_COLUMNS = 'id, problem_id, result, note, reviewed_on::text AS reviewed_on, next_review_date::text AS next_review_date, created_at';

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

const RECALL_PICK_COUNT = 5;

const UnderstandingSchema = z.enum(['needs_practice', 'with_help', 'independent']);

export interface SpreadProblem {
	id: string;
	nextReviewDate: string | null;
	progressVersion: number;
}

export type { TodayResponse };

interface ReviewRow {
	id: string;
	problem_id: string;
	result: Understanding;
	note: string;
	reviewed_on: string | Date;
	next_review_date: string | Date | null;
	created_at: Date | string;
}

interface DashboardCountsRow {
	recorded: string | number;
	solved: string | number;
	independent: string | number;
	due_reviews: string | number;
}

interface TopicSourceRow {
	slug: string;
	topics: string[] | null;
	understanding: Understanding;
}

interface DraftRow {
	id: string;
	problem_id: string;
	state: 'draft' | 'saved';
	acceptance: Acceptance;
	understanding: Understanding;
	version: string | number;
	created_at: Date | string;
	updated_at: Date | string;
	saved_at: Date | string | null;
	problem_title: string;
}

interface RecallCandidateRow {
	id: string;
	slug: string;
	understanding: Understanding;
	last_activity: string | null;
	skip: boolean;
}

interface RecallLibraryDetailRow {
	id: string;
	slug: string;
	number: string | number | null;
	title: string;
	difficulty: Problem['difficulty'];
	topics: string[] | null;
	summary: string;
}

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

function mapReviewRow(row: ReviewRow): Revision {
	return {
		id: row.id,
		problemId: row.problem_id,
		result: row.result,
		note: row.note,
		reviewedOn: formatDate(row.reviewed_on),
		nextReviewDate: row.next_review_date === null ? null : formatDate(row.next_review_date),
		createdAt: formatTs(row.created_at),
	};
}

/** Add days to a valid YYYY-MM-DD UTC calendar date. */
export function addCalendarDays(date: string, days: number): string {
	if (!isCalendarDate(date)) {
		throw invalidInput('Укажи правильную дату.');
	}
	const year = Number(date.slice(0, 4));
	const month = Number(date.slice(5, 7));
	const day = Number(date.slice(8, 10));
	const dt = new Date(Date.UTC(year, month - 1, day + days));
	return dt.toISOString().slice(0, 10);
}

function parseTodayValue(value: unknown): string {
	const day = parseText(value, 10, true);
	const checked = assertCalendarDate(day);
	if (checked === null) {
		throw invalidInput('Укажи правильную дату.');
	}
	return checked;
}

async function readTodayBody(c: Context<AppEnv>): Promise<string> {
	const body = await readJsonBody(c);
	const data = parseStrictObject(body, ['today']);
	return parseTodayValue(data.today);
}

/** Assign review dates in [today + 1, today + 30] to problems without a date in that window. */
export function spreadDays(
	today: string,
	problems: readonly SpreadProblem[],
	randomInt: (max: number) => number,
): Map<string, string> {
	const windowDays: string[] = [];
	const uses = new Map<string, number>();
	for (let i = 0; i < 30; i++) {
		const day = addCalendarDays(today, i + 1);
		windowDays.push(day);
		uses.set(day, 0);
	}
	for (const p of problems) {
		if (p.nextReviewDate !== null && uses.has(p.nextReviewDate)) {
			uses.set(p.nextReviewDate, (uses.get(p.nextReviewDate) ?? 0) + 1);
		}
	}
	const result = new Map<string, string>();
	for (const p of problems) {
		if (p.nextReviewDate !== null && uses.has(p.nextReviewDate)) {
			continue;
		}
		let least = uses.get(windowDays[0]) ?? 0;
		for (const day of windowDays) {
			const count = uses.get(day) ?? 0;
			if (count < least) least = count;
		}
		const free: string[] = [];
		for (const day of windowDays) {
			if ((uses.get(day) ?? 0) === least) {
				free.push(day);
			}
		}
		const chosen = free[randomInt(free.length)];
		uses.set(chosen, least + 1);
		result.set(p.id, chosen);
	}
	return result;
}

const utf8Encoder = new TextEncoder();

/** Compute 32-bit FNV-1a hash matching RFC 9923 section 2 and Go hash/fnv.New32a. */
function fnv1a32(value: string): number {
	const bytes = utf8Encoder.encode(value);
	let hash = 0x811c9dc5;
	for (let i = 0; i < bytes.length; i++) {
		hash ^= bytes[i];
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return hash >>> 0;
}

interface HashedKey<T> {
	item: T;
	key: string;
	hash: number;
}

function sortByPrecomputedHash<T>(items: readonly T[], today: string, keyOf: (item: T) => string): T[] {
	const keyed: HashedKey<T>[] = items.map(item => {
		const key = keyOf(item);
		return { item, key, hash: fnv1a32(`${today}:${key}`) };
	});
	keyed.sort((a, b) => (a.hash !== b.hash ? (a.hash < b.hash ? -1 : 1) : a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
	return keyed.map(entry => entry.item);
}

type RecallPick = Omit<SetTaskRow, 'accepted'>;

/**
 * Select up to 5 deterministic daily recall picks across saved problems and all loaded learning sets.
 * Excludes archived, due, and reviewed-today problems; prioritizes needs_practice -> with_help -> oldest independent -> unseen set tasks.
 */
export async function recallPicks(
	ctx: AppContext,
	q: QueryExecutor,
	today: string,
): Promise<RecallPick[]> {
	const scanRes = await q.query<RecallCandidateRow>(
		`SELECT p.id, p.slug, p.understanding,
		        CASE
		          WHEN p.understanding = 'independent'
		            AND p.archived_at IS NULL
		            AND (p.next_review_date IS NULL OR p.next_review_date > $1)
		          THEN coalesce(
		            greatest(
		              (SELECT max(r.reviewed_on) FROM reviews r WHERE r.problem_id = p.id),
		              ((SELECT max(a.saved_at) FROM attempts a WHERE a.problem_id = p.id AND a.state = 'saved' AND a.saved_at IS NOT NULL) AT TIME ZONE 'UTC')::date
		            ),
		            (p.updated_at AT TIME ZONE 'UTC')::date
		          )::text
		          ELSE NULL
		        END AS last_activity,
		        coalesce(
		          p.archived_at IS NOT NULL
		          OR p.next_review_date <= $1
		          OR EXISTS(SELECT 1 FROM reviews r WHERE r.problem_id = p.id AND r.reviewed_on = $1),
		          false
		        ) AS skip
		 FROM problems p`,
		[today],
	);

	const needsPractice: RecallCandidateRow[] = [];
	const withHelp: RecallCandidateRow[] = [];
	const independent: RecallCandidateRow[] = [];

	for (const row of scanRes.rows) {
		if (row.skip) continue;
		if (row.understanding === 'needs_practice') {
			needsPractice.push(row);
		} else if (row.understanding === 'with_help') {
			withHelp.push(row);
		} else {
			independent.push(row);
		}
	}

	const chosenLibrary: RecallCandidateRow[] = [];
	if (needsPractice.length > 0) {
		for (const row of sortByPrecomputedHash(needsPractice, today, r => r.slug)) {
			chosenLibrary.push(row);
			if (chosenLibrary.length >= RECALL_PICK_COUNT) break;
		}
	}
	if (chosenLibrary.length < RECALL_PICK_COUNT && withHelp.length > 0) {
		for (const row of sortByPrecomputedHash(withHelp, today, r => r.slug)) {
			chosenLibrary.push(row);
			if (chosenLibrary.length >= RECALL_PICK_COUNT) break;
		}
	}
	if (chosenLibrary.length < RECALL_PICK_COUNT && independent.length > 0) {
		const keyedInd = independent.map(row => ({
			row,
			lastActivity: row.last_activity ?? '',
			hash: fnv1a32(`${today}:${row.slug}`),
		}));
		keyedInd.sort((a, b) => {
			if (a.lastActivity !== b.lastActivity) return a.lastActivity < b.lastActivity ? -1 : 1;
			if (a.hash !== b.hash) return a.hash < b.hash ? -1 : 1;
			return a.row.slug < b.row.slug ? -1 : a.row.slug > b.row.slug ? 1 : 0;
		});
		for (const entry of keyedInd) {
			chosenLibrary.push(entry.row);
			if (chosenLibrary.length >= RECALL_PICK_COUNT) break;
		}
	}

	const picks: RecallPick[] = [];
	if (chosenLibrary.length > 0) {
		const detailRes = await q.query<RecallLibraryDetailRow>(
			`SELECT id, slug, number, title, difficulty, topics, summary
			 FROM problems
			 WHERE id = ANY($1::uuid[])`,
			[chosenLibrary.map(row => row.id)],
		);
		const detailById = new Map<string, RecallLibraryDetailRow>();
		for (const detail of detailRes.rows) {
			detailById.set(detail.id, detail);
		}
		for (const chosen of chosenLibrary) {
			const detail = detailById.get(chosen.id);
			if (!detail) continue;
			const setTask = ctx.content.getSetTask(detail.slug);
			const num = detail.number === null ? (setTask?.number ?? null) : Number(detail.number);
			picks.push({
				url: setTask?.url ?? problemCanonicalUrl(detail.slug),
				...(num !== null ? { number: num } : {}),
				title: detail.title,
				difficulty: detail.difficulty,
				topics: ctx.content.normalizeTopics(detail.topics ?? [], detail.slug),
				note: detail.summary,
				slug: detail.slug,
				label: taskLabel(detail.slug, num),
				problemId: detail.id,
			});
		}
	}

	if (picks.length >= RECALL_PICK_COUNT) {
		return picks;
	}

	const librarySlugs = new Set<string>(scanRes.rows.map(row => row.slug));
	const seenSetSlugs = new Set<string>();
	const unseenBySet: { setSlug: string; tasks: ContentSetTask[]; sorted?: ContentSetTask[] }[] = [];
	for (const set of ctx.content.sets) {
		const unseenTasks: ContentSetTask[] = [];
		for (const chapter of set.chapters) {
			for (const task of chapter.tasks) {
				if (seenSetSlugs.has(task.slug)) continue;
				seenSetSlugs.add(task.slug);
				if (!librarySlugs.has(task.slug)) {
					unseenTasks.push(task);
				}
			}
		}
		if (unseenTasks.length > 0) {
			unseenBySet.push({ setSlug: set.slug, tasks: unseenTasks });
		}
	}

	const orderedSets = sortByPrecomputedHash(unseenBySet, today, group => `set:${group.setSlug}`);
	for (let idx = 0; picks.length < RECALL_PICK_COUNT; idx++) {
		let added = false;
		for (const group of orderedSets) {
			if (picks.length >= RECALL_PICK_COUNT) break;
			if (idx >= group.tasks.length) continue;
			group.sorted ??= sortByPrecomputedHash(group.tasks, today, task => task.slug);
			const task = group.sorted[idx];
			added = true;
			picks.push({
				url: task.url,
				...(task.number !== undefined ? { number: task.number } : {}),
				title: task.title,
				difficulty: task.difficulty,
				topics: ctx.content.normalizeTopics(task.topics, task.slug),
				note: task.note,
				slug: task.slug,
				label: task.label,
				problemId: null,
			});
		}
		if (!added) break;
	}
	return picks;
}

async function readDashboard(ctx: AppContext, q: QueryExecutor, today: string): Promise<Dashboard> {
	const countsRes = await q.query<DashboardCountsRow>(
		`SELECT
		   count(*) AS recorded,
		   count(*) FILTER (WHERE ${SOLVED_SQL}) AS solved,
		   count(*) FILTER (WHERE ${SOLVED_SQL} AND p.understanding = 'independent') AS independent,
		   count(*) FILTER (WHERE p.next_review_date <= $1) AS due_reviews
		 FROM problems p
		 WHERE p.archived_at IS NULL`,
		[today],
	);
	const cRow = countsRes.rows[0];

	const topicRows = await q.query<TopicSourceRow>(
		`SELECT p.slug, p.topics, p.understanding
		 FROM problems p
		 WHERE p.archived_at IS NULL AND ${SOLVED_SQL}`,
	);
	const byTopic = new Map<string, { topic: string; solved: number; independent: number }>();
	for (const row of topicRows.rows) {
		for (const topic of ctx.content.normalizeTopics(row.topics ?? [], row.slug)) {
			let entry = byTopic.get(topic);
			if (!entry) {
				entry = { topic, solved: 0, independent: 0 };
				byTopic.set(topic, entry);
			}
			entry.solved++;
			if (row.understanding === 'independent') {
				entry.independent++;
			}
		}
	}
	const topicNames = [...byTopic.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
	const topics = topicNames.slice(0, 50).map(name => byTopic.get(name)!);

	const draftRows = await q.query<DraftRow>(
		`SELECT a.id, a.problem_id, a.state, a.acceptance, a.understanding, a.version,
		        a.created_at, a.updated_at, a.saved_at, p.title AS problem_title
		 FROM attempts a
		 JOIN problems p ON p.id = a.problem_id
		 WHERE a.state = 'draft' AND p.archived_at IS NULL AND NOT ${SOLVED_SQL}
		 ORDER BY a.updated_at DESC, a.id
		 LIMIT 5`,
	);
	const drafts: (AttemptSummary & { problemTitle: string })[] = draftRows.rows.map(row => ({
		id: row.id,
		problemId: row.problem_id,
		state: row.state,
		acceptance: row.acceptance,
		understanding: row.understanding,
		version: Number(row.version),
		createdAt: formatTs(row.created_at),
		updatedAt: formatTs(row.updated_at),
		savedAt: row.saved_at === null ? null : formatTs(row.saved_at),
		problemTitle: row.problem_title,
	}));

	const dueRows = await q.query<ProblemRow>(
		`SELECT ${PROBLEM_COLUMNS}
		 FROM problems p
		 WHERE p.archived_at IS NULL AND p.next_review_date <= $1
		 ORDER BY p.next_review_date, p.id
		 LIMIT 10`,
		[today],
	);
	const dueReviews = dueRows.rows.map(row => mapProblemRow(row, ctx.content));
	const picks = await recallPicks(ctx, q, today);

	return {
		counts: {
			recorded: Number(cRow.recorded),
			solved: Number(cRow.solved),
			independent: Number(cRow.independent),
			dueReviews: Number(cRow.due_reviews),
		},
		topics,
		drafts,
		dueReviews,
		recallPicks: picks,
	};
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

export async function acceptedSetSlugs(ctx: AppContext, q: QueryExecutor): Promise<Set<string>> {
	const allSlugs: string[] = [];
	for (const set of ctx.content.sets) {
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

/** Compute live XP, level, badges, and newly earned badges without writing to Postgres. */
export async function computeGame(
	ctx: AppContext,
	q: QueryExecutor,
): Promise<{ game: Game; missing: BadgeId[] }> {
	const totalsRes = await q.query<GameTotalsRow>(
		`SELECT
		   count(*) AS accepted,
		   count(*) FILTER (WHERE p.difficulty = 'hard') AS hard,
		   coalesce(sum(CASE p.difficulty WHEN 'easy' THEN 10 WHEN 'medium' THEN 20 ELSE 40 END), 0) AS accepted_xp,
		   count(*) FILTER (
		     WHERE EXISTS(SELECT 1 FROM attempts a WHERE a.problem_id = p.id AND a.state = 'saved' AND a.understanding = 'independent')
		        OR EXISTS(SELECT 1 FROM reviews r WHERE r.problem_id = p.id AND r.result = 'independent')
		   ) AS independent,
		   (SELECT count(*) FROM (SELECT DISTINCT problem_id, reviewed_on FROM reviews) recalls) AS recalls,
		   (SELECT count(*) FROM card_answers WHERE correct)
		     + (SELECT coalesce(sum(best), 0)::bigint FROM (SELECT max(correct) AS best FROM quiz_attempts WHERE passed GROUP BY deck) decks) AS cards,
		   (SELECT count(DISTINCT problem_id) FROM test_runs WHERE passed = total AND total > 0) AS passed_tests,
		   (SELECT coalesce(sum(least(fails, 3)), 0)::bigint FROM (SELECT count(*) AS fails FROM test_runs WHERE passed < total GROUP BY problem_id, run_on) days) AS failed_runs,
		   (SELECT count(*) FROM test_runs r
		     WHERE r.passed = r.total AND r.total > 0
		       AND NOT EXISTS (
		         SELECT 1 FROM test_runs o
		         WHERE o.problem_id = r.problem_id
		           AND (o.created_at < r.created_at OR (o.created_at = r.created_at AND o.id <> r.id AND (o.passed < o.total OR o.total = 0)))
		       )) AS first_try,
		   count(*) FILTER (WHERE p.slug LIKE 'cf-%') AS codeforces
		 FROM problems p
		 WHERE ${SOLVED_SQL}`,
	);
	const row = totalsRes.rows[0];

	const saveDaysRes = await q.query<{ day: string }>(
		"SELECT DISTINCT to_char(saved_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day FROM attempts WHERE state = 'saved' AND saved_at IS NOT NULL",
	);
	const longestRes = await q.query<{ longest: string | number }>(
		'SELECT coalesce(max(n), 0) AS longest FROM (SELECT count(*) AS n FROM (SELECT day - (row_number() OVER (ORDER BY day))::int AS run FROM visits) runs GROUP BY run) lengths',
	);
	const accepted = await acceptedSetSlugs(ctx, q);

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

/** Persist newly satisfied badges inside the caller transaction. */
export async function refreshBadges(ctx: AppContext, q: QueryExecutor): Promise<void> {
	await refreshGame(ctx, q);
}

async function handleDashboard(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const query = new URL(c.req.url).searchParams;
	const today = parseTodayValue(query.has('today') ? query.get('today') : undefined);
	const result = await ctx.db.txReadOnly(tx => readDashboard(ctx, tx, today));
	return c.json(result, 200);
}

async function handleToday(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const query = new URL(c.req.url).searchParams;
	const today = parseTodayValue(query.has('today') ? query.get('today') : undefined);
	const now = new Date(ctx.now().getTime());
	const nowIso = formatTs(now);

	const payload = await ctx.db.txReadOnly<TodayResponse>(async tx => {
		const dashboard = await readDashboard(ctx, tx, today);
		const { game } = await computeGame(ctx, tx);
		const contestRes = await tx.query<{ id: string; ends_at: Date | string }>(
			'SELECT id, ends_at FROM contests WHERE ends_at > $1 ORDER BY started_at DESC, id LIMIT 1',
			[nowIso],
		);
		const activeContest: ContestClock | null =
			contestRes.rows.length > 0
				? { id: contestRes.rows[0].id, endsAt: formatTs(contestRes.rows[0].ends_at), now: nowIso }
				: null;
		const sets = await loadSetSummaries(ctx, tx);
		const decks = await loadQuizDecks(ctx, tx);
		return { dashboard, game, activeContest, sets, decks };
	});
	return c.json(payload, 200);
}

async function handleDistribute(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const today = await readTodayBody(c);
	const acceptedCond = `archived_at IS NULL AND ${SOLVED_SQL}`;
	const rows = await ctx.db.query<{ id: string; next_review_date: string | null; progress_version: string | number }>(
		`SELECT id, next_review_date::text AS next_review_date, progress_version
		 FROM problems p
		 WHERE ${acceptedCond}
		 ORDER BY p.id`,
	);
	const problems: SpreadProblem[] = rows.rows.map(r => ({
		id: r.id,
		nextReviewDate: r.next_review_date === null ? null : formatDate(r.next_review_date),
		progressVersion: Number(r.progress_version),
	}));
	const days = spreadDays(today, problems, ctx.randomInt);
	const now = formatTs(ctx.now());

	const ids: string[] = [];
	const dayVals: string[] = [];
	const versions: number[] = [];
	for (const p of problems) {
		const assigned = days.get(p.id);
		if (assigned !== undefined) {
			ids.push(p.id);
			dayVals.push(assigned);
			versions.push(p.progressVersion);
		}
	}

	let dates: string[] = [];
	if (ids.length > 0) {
		dates = await ctx.db.tx(async tx => {
			await tx.query('SELECT 1 FROM problems WHERE id = ANY($1::uuid[]) ORDER BY id FOR NO KEY UPDATE', [ids]);
			const updated = await tx.query<{ next_review_date: string }>(
				`UPDATE problems p
				 SET next_review_date = u.day, progress_version = p.progress_version + 1, updated_at = $1
				 FROM unnest($2::uuid[], $3::date[], $4::bigint[]) AS u(id, day, ver)
				 WHERE p.id = u.id AND p.progress_version = u.ver AND ${acceptedCond}
				 RETURNING p.next_review_date::text AS next_review_date`,
				[now, ids, dayVals, versions],
			);
			return updated.rows.map(r => r.next_review_date);
		});
	}

	dates.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
	const response: Distribution = {
		count: dates.length,
		from: dates.length > 0 ? dates[0] : null,
		to: dates.length > 0 ? dates[dates.length - 1] : null,
	};
	return c.json(response, 200);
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

async function handleListReviews(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	const { limit, offset } = parsePagination(new URL(c.req.url).searchParams);
	const res = await ctx.db.query<ReviewRow>(
		`SELECT ${REVIEW_COLUMNS}
		 FROM reviews
		 WHERE problem_id = $1
		 ORDER BY created_at DESC, id DESC
		 LIMIT $2 OFFSET $3`,
		[problemId, limit + 1, offset],
	);
	const items = res.rows.map(mapReviewRow);
	return c.json(makePage(items, limit, offset), 200);
}

async function handleCreateReview(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	requireRole(c.get('user'), 'student');

	const body = await readJsonBody(c);
	const data = parseStrictObject(body, ['version', 'result', 'note', 'reviewedOn', 'nextReviewDate']);
	if (!Object.hasOwn(data, 'nextReviewDate')) {
		throw invalidInput('Укажи правильную дату.');
	}
	const rawNext = data.nextReviewDate;
	if (rawNext !== null && typeof rawNext !== 'string') {
		throw invalidInput('Укажи правильную дату.');
	}
	const nextReviewDate = assertCalendarDate(rawNext);
	const version = parseSafeInteger(data.version, 1, MAX_SAFE_INTEGER);
	const resultParsed = UnderstandingSchema.safeParse(data.result);
	if (!resultParsed.success) {
		throw invalidInput('Выбери допустимое значение.');
	}
	const note = parseText(data.note, 8000, false).trim();
	const reviewedOn = parseTodayValue(data.reviewedOn);
	const id = crypto.randomUUID();
	const now = formatTs(ctx.now());

	const created = await ctx.db.tx(async tx => {
		const updated = await tx.query(
			`UPDATE problems
			 SET understanding = $1, next_review_date = $2, progress_version = progress_version + 1, updated_at = $3
			 WHERE id = $4 AND progress_version = $5`,
			[resultParsed.data, nextReviewDate, now, problemId, version],
		);
		assertRowChanged(updated.rowCount);
		const inserted = await tx.query<ReviewRow>(
			`INSERT INTO reviews (id, problem_id, result, note, reviewed_on, next_review_date, created_at)
			 VALUES ($1, $2, $3, $4, $5, $6, $7)
			 RETURNING ${REVIEW_COLUMNS}`,
			[id, problemId, resultParsed.data, note, reviewedOn, nextReviewDate, now],
		);
		await refreshBadges(ctx, tx);
		return mapReviewRow(inserted.rows[0]);
	});
	return c.json(created, 201);
}

async function handlePractice(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	const today = await readTodayBody(c);
	const next = addCalendarDays(today, 15 + ctx.randomInt(31));
	const now = formatTs(ctx.now());
	await ctx.db.query(
		`UPDATE problems
		 SET understanding = 'needs_practice', next_review_date = $1, progress_version = progress_version + 1, updated_at = $2
		 WHERE id = $3`,
		[next, now, problemId],
	);
	return c.json({ nextReviewDate: next }, 200);
}

export function registerReviewsRoutes(api: Hono<AppEnv>): void {
	api.get('/dashboard', handleDashboard);
	api.all('/dashboard', methodNotAllowed(['GET']));

	api.get('/today', handleToday);
	api.all('/today', methodNotAllowed(['GET']));

	api.post('/reviews/distribute', handleDistribute);
	api.all('/reviews/distribute', methodNotAllowed(['POST']));

	api.get('/game', handleGame);
	api.all('/game', methodNotAllowed(['GET']));

	api.post('/visit', handleVisit);
	api.all('/visit', methodNotAllowed(['POST']));

	api.get('/problems/:id/reviews', handleListReviews);
	api.post('/problems/:id/reviews', handleCreateReview);
	api.all('/problems/:id/reviews', methodNotAllowed(['GET', 'POST']));

	api.post('/problems/:id/practice', handlePractice);
	api.all('/problems/:id/practice', methodNotAllowed(['POST']));
}
