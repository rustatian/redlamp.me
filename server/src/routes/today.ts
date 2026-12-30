import type { Context, Hono } from 'hono';
import { isCalendarDate } from '../../../shared/dates.ts';
import type {
	Acceptance,
	AttemptSummary,
	ContestClock,
	Dashboard,
	Problem,
	SetTaskRow,
	TodayResponse,
	Understanding,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentSetTask, QueryExecutor } from '../context.ts';
import { invalidInput } from '../errors.ts';
import { formatTs } from '../http.ts';
import { acceptedSetSlugs, computeGame } from './game.ts';
import { mapProblemRow, methodNotAllowed, PROBLEM_COLUMNS, SOLVED_SQL, type ProblemRow } from './problems.ts';
import { loadQuizDecks } from './quiz.ts';
import { loadSetSummaries } from './sets.ts';
import { resolveProblemUrl, taskLabel } from './text-utils.ts';

const RECALL_PICK_COUNT = 5;
const utf8Encoder = new TextEncoder();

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

/** Compute the unsigned 32-bit FNV-1a hash of the UTF-8 bytes of value. */
function fnv1a32(value: string): number {
	const bytes = utf8Encoder.encode(value);
	let hash = 0x811c9dc5;
	for (let i = 0; i < bytes.length; i++) {
		hash ^= bytes[i];
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return hash >>> 0;
}

function sortByPrecomputedHash<T>(
	items: readonly T[],
	today: string,
	keyOf: (item: T) => string,
	primaryKeyOf?: (item: T) => string,
): T[] {
	const keyed = items.map(item => {
		const key = keyOf(item);
		return { item, key, primary: primaryKeyOf ? primaryKeyOf(item) : '', hash: fnv1a32(`${today}:${key}`) };
	});
	keyed.sort((a, b) => {
		if (a.primary !== b.primary) return a.primary < b.primary ? -1 : 1;
		if (a.hash !== b.hash) return a.hash < b.hash ? -1 : 1;
		return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
	});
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
	const topkaSlugs = ctx.content.topkaProblemSlugs;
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
		 FROM problems p
		 WHERE NOT (p.slug = ANY($2::text[]))`,
		[today, topkaSlugs],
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
	const buckets: { rows: RecallCandidateRow[]; primaryKeyOf?: (row: RecallCandidateRow) => string }[] = [
		{ rows: needsPractice },
		{ rows: withHelp },
		{ rows: independent, primaryKeyOf: row => row.last_activity ?? '' },
	];
	for (const bucket of buckets) {
		const remaining = RECALL_PICK_COUNT - chosenLibrary.length;
		if (remaining <= 0) break;
		if (bucket.rows.length === 0) continue;
		chosenLibrary.push(
			...sortByPrecomputedHash(bucket.rows, today, row => row.slug, bucket.primaryKeyOf).slice(0, remaining),
		);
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
			const contentProblem = ctx.content.getProblem(detail.slug);
			const num = detail.number === null ? (setTask?.number ?? null) : Number(detail.number);
			picks.push({
				url: resolveProblemUrl(ctx.content, detail.slug),
				...(num !== null ? { number: num } : {}),
				title: detail.title,
				difficulty: detail.difficulty,
				topics: ctx.content.normalizeTopics(detail.topics ?? [], detail.slug),
				note: detail.summary,
				slug: detail.slug,
				label: taskLabel(detail.slug, num, contentProblem?.source.kind),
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
	const topkaSlugs = ctx.content.topkaProblemSlugs;
	const countsRes = await q.query<DashboardCountsRow>(
		`SELECT
		   count(*) AS recorded,
		   count(*) FILTER (WHERE ${SOLVED_SQL}) AS solved,
		   count(*) FILTER (WHERE ${SOLVED_SQL} AND p.understanding = 'independent') AS independent,
		   count(*) FILTER (WHERE p.next_review_date <= $1) AS due_reviews
		 FROM problems p
		 WHERE p.archived_at IS NULL AND NOT (p.slug = ANY($2::text[]))`,
		[today, topkaSlugs],
	);
	const cRow = countsRes.rows[0];

	const topicRows = await q.query<TopicSourceRow>(
		`SELECT p.slug, p.topics, p.understanding
		 FROM problems p
		 WHERE p.archived_at IS NULL AND ${SOLVED_SQL} AND NOT (p.slug = ANY($1::text[]))`,
		[topkaSlugs],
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
	const topics = [...byTopic.values()]
		.sort((a, b) => (a.topic < b.topic ? -1 : a.topic > b.topic ? 1 : 0))
		.slice(0, 50);

	const draftRows = await q.query<DraftRow>(
		`SELECT a.id, a.problem_id, a.state, a.acceptance, a.understanding, a.version,
		        a.created_at, a.updated_at, a.saved_at, p.title AS problem_title
		 FROM attempts a
		 JOIN problems p ON p.id = a.problem_id
		 WHERE a.state = 'draft' AND p.archived_at IS NULL AND NOT ${SOLVED_SQL} AND NOT (p.slug = ANY($1::text[]))
		 ORDER BY a.updated_at DESC, a.id
		 LIMIT 5`,
		[topkaSlugs],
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
		 WHERE p.archived_at IS NULL AND p.next_review_date <= $1 AND NOT (p.slug = ANY($2::text[]))
		 ORDER BY p.next_review_date, p.id
		 LIMIT 10`,
		[today, topkaSlugs],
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

async function handleToday(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const today = new URL(c.req.url).searchParams.get('today');
	if (!isCalendarDate(today)) {
		throw invalidInput('Укажи правильную дату.');
	}
	const nowIso = formatTs(new Date(ctx.now().getTime()));

	const payload = await ctx.db.txReadOnly<TodayResponse>(async tx => {
		const accepted = await acceptedSetSlugs(ctx, tx);
		const dashboard = await readDashboard(ctx, tx, today);
		const { game } = await computeGame(ctx, tx, accepted);
		const contestRes = await tx.query<{ id: string; ends_at: Date | string }>(
			'SELECT id, ends_at FROM contests WHERE ends_at > $1 ORDER BY started_at DESC, id LIMIT 1',
			[nowIso],
		);
		const activeContest: ContestClock | null =
			contestRes.rows.length > 0
				? { id: contestRes.rows[0].id, endsAt: formatTs(contestRes.rows[0].ends_at), now: nowIso }
				: null;
		const sets = await loadSetSummaries(ctx, tx, accepted);
		const decks = await loadQuizDecks(ctx, tx);
		return { dashboard, game, activeContest, sets, decks };
	});
	return c.json(payload, 200);
}

export function registerTodayRoutes(api: Hono<AppEnv>): void {
	api.get('/today', handleToday);
	api.all('/today', methodNotAllowed(['GET']));
}
