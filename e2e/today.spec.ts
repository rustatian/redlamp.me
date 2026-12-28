import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, signIn } from './fixtures';
import { localDate } from '../shared/dates';
import type { SetJson } from '../shared/schemas';

const content = readdirSync('content/sets')
	.map(slug => JSON.parse(readFileSync(path.join('content', 'sets', slug, 'set.json'), 'utf8')) as SetJson)
	.sort((a, b) => a.order - b.order);

test('counts each solved problem once across legacy Hash Table topics', async ({ page, db }) => {
	const problems = [
		{ name: 'canonical', topics: ['Hash Table'], understanding: 'independent', archived: 0, accepted: 1 },
		{ name: 'joined alias', topics: ['HashTable'], understanding: 'independent', archived: 0, accepted: 2 },
		{ name: 'Russian alias', topics: ['Хеш-таблица'], understanding: 'with_help', archived: 0, accepted: 1 },
		{ name: 'all aliases', topics: ['Hash Table', 'HashTable', 'Хеш-таблица'], understanding: 'independent', archived: 0, accepted: 1 },
		{ name: 'archived', topics: ['HashTable'], understanding: 'independent', archived: 1, accepted: 1 },
		{ name: 'not accepted', topics: ['Хеш-таблица'], understanding: 'independent', archived: 0, accepted: 0 },
	];
	for (const row of problems) {
		const id = crypto.randomUUID();
		await db.query("INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,understanding,archived_at,created_at,updated_at) VALUES ($1,$2,$3,'easy',$4,'','',$5,$6,'now','now')", [id, id, row.name, row.topics, row.understanding, row.archived ? 'now' : null]);
		for (let i = 0; i < row.accepted; i++) await db.query("INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,saved_at,created_at,updated_at) VALUES ($1,$2,'saved','{}','','accepted',$3,'now','now','now')", [crypto.randomUUID(), id, row.understanding]);
	}
	const stored = await db.query('SELECT id,problem_id,document,acceptance,understanding FROM attempts ORDER BY id');
	await signIn(page);
	const progress = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Понимание тем', exact: true }) });
	await expect(progress.getByRole('progressbar')).toHaveCount(1);
	const hashTable = progress.getByRole('progressbar', { name: 'Hash Table: решено самостоятельно', exact: true });
	await expect(hashTable).toHaveAttribute('value', '3');
	await expect(hashTable).toHaveAttribute('max', '4');
	await expect(progress.getByText('3 / 4', { exact: true })).toBeVisible();
	expect((await db.query('SELECT id,problem_id,document,acceptance,understanding FROM attempts ORDER BY id')).rows).toEqual(stored.rows);
});

const nextSteps = [
	{ name: 'student with only a saved attempt sees the problem library', accept: false, newDraft: false },
	{ name: 'student with an accepted problem and a newer draft sees the problem library', accept: true, newDraft: true },
];
for (const row of nextSteps) {
	test(row.name, async ({ page, db, notebook }) => {
		await db.query("UPDATE attempts SET state='saved',acceptance=$2,saved_at='now' WHERE id=$1", [notebook.attempt.id, row.accept ? 'accepted' : 'not_submitted']);
		if (row.newDraft) {
			await db.query("INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,created_at,updated_at) VALUES ($1,$2,'draft','{}','','accepted','independent','now','now')", [crypto.randomUUID(), notebook.problem.id]);
		}
		await page.goto('/leetcode');
		await expect(page.getByRole('heading', { name: 'Выбери следующую задачу.' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Открыть библиотеку задач' })).toHaveAttribute('href', '/leetcode/problems');
		await expect(page.getByRole('heading', { name: 'Твоя первая задача начинается здесь.' })).toHaveCount(0);
	});
}

const focus = [
	{ name: 'draft of a library problem opens the problem window for student', role: 'student' as const, label: 'Продолжить работу' },
	{ name: 'draft of a library problem opens the problem window for parent', role: 'parent' as const, label: 'Открыть тетрадь' },
];
for (const row of focus) {
	test(row.name, async ({ page, notebook }) => {
		if (row.role === 'parent') await signIn(page, 'parent');
		else await page.goto('/leetcode');
		await expect(page.getByRole('link', { name: row.label, exact: true })).toHaveAttribute('href', `/leetcode/problems/${notebook.problem.id}`);
	});
}

test('student sees the level and the earned badge after an accepted attempt', async ({ page, db, notebook }) => {
	await db.query("UPDATE attempts SET state='saved',saved_at='now',acceptance='accepted',understanding='with_help' WHERE id=$1", [notebook.attempt.id]);
	await page.goto('/leetcode');
	await expect(page.getByRole('heading', { name: 'Уровень 1', exact: true })).toBeVisible();
	const bar = page.getByRole('main').getByRole('progressbar', { name: 'Прогресс до уровня 2', exact: true });
	await expect(bar).toHaveAttribute('value', '10');
	await expect(bar).toHaveAttribute('max', '100');
	const badges = page.getByRole('list', { name: 'Значки' });
	await expect(badges.getByRole('listitem')).toHaveCount(16);
	await expect(badges.getByRole('listitem').filter({ hasText: 'Первая принятая' })).toBeVisible();
	await expect(badges.getByRole('listitem').filter({ hasText: 'Первая принятая' }).getByRole('img', { name: 'Не получен' })).toHaveCount(0);
	await expect(badges.getByRole('img', { name: 'Не получен' })).toHaveCount(15);
	const chip = page.getByRole('banner').getByRole('progressbar', { name: 'Прогресс до уровня 2', exact: true });
	await expect(chip).toHaveAttribute('value', '10');
	await page.setViewportSize({ width: 1024, height: 1000 });
	expect((await chip.boundingBox())!.width).toBe(96);
});

test('missed visit days incur zero XP penalty', async ({ page, db, notebook }) => {
	await db.query("UPDATE attempts SET state='saved',saved_at='now',acceptance='accepted',understanding='with_help' WHERE id=$1", [notebook.attempt.id]);
	// The first visit was 5 UTC days ago; visiting /leetcode records today with 4 missed days between.
	await db.query("INSERT INTO visits (day) VALUES ((now() AT TIME ZONE 'UTC')::date - 5)");
	await page.goto('/leetcode');
	await expect(page.getByRole('heading', { name: 'Уровень 1', exact: true })).toBeVisible();
	await expect(page.getByText('10 XP. До уровня 2: 90 XP.', { exact: true })).toBeVisible();
	await expect(page.getByRole('main').getByRole('progressbar', { name: 'Прогресс до уровня 2', exact: true })).toHaveAttribute('value', '10');
});

test('updates Today badges when POST /visit completes after initial GET /today in one round-trip', async ({ page, db }) => {
	for (let offset = 1; offset <= 6; offset++) {
		await db.query("INSERT INTO visits (day) VALUES ((now() AT TIME ZONE 'UTC')::date - $1::int)", [offset]);
	}

	let releaseVisit!: () => void;
	const visitReleased = new Promise<void>(resolve => { releaseVisit = resolve; });
	let todayRequests = 0;
	let gameRequests = 0;
	let visitArrived!: () => void;
	const visitSeen = new Promise<void>(resolve => { visitArrived = resolve; });

	await page.route('**/leetcode/api/today*', async route => {
		const response = await route.fetch();
		todayRequests += 1;
		await route.fulfill({ response });
	});
	await page.route('**/leetcode/api/game', async route => {
		gameRequests += 1;
		await route.continue();
	});
	await page.route('**/leetcode/api/visit', async route => {
		visitArrived();
		await visitReleased;
		await route.continue();
	});

	await signIn(page);
	await visitSeen;
	const weekBadge = page.getByRole('list', { name: 'Значки' }).getByRole('listitem').filter({ hasText: 'Неделя без пропусков' });
	await expect(weekBadge).toHaveAttribute('data-earned', 'false');
	expect(todayRequests).toBe(1);
	expect(gameRequests).toBe(0);

	releaseVisit();
	await expect(weekBadge).toHaveAttribute('data-earned', 'true');
	await expect(weekBadge.getByRole('img', { name: 'Не получен' })).toHaveCount(0);
	expect(todayRequests).toBe(1);
	expect(gameRequests).toBe(0);
});

test('shows the lecture progress card and links to lectures', async ({ page, db }) => {
	const problemId = crypto.randomUUID();
	await db.query("INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ($1,'subsets','Subsets','medium','{}','','','now','now')", [problemId]);
	await db.query("INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,saved_at,created_at,updated_at) VALUES ($1,$2,'saved','{}','','accepted','independent','now','now','now')", [crypto.randomUUID(), problemId]);
	for (const deck of ['complexity-1', 'complexity-2', 'permutations-and-combinations-1']) {
		await db.query("INSERT INTO quiz_attempts (id,deck,correct,total,passed,created_at) VALUES ($1,$2,8,8,true,'2026-10-01T10:00:00.000Z')", [crypto.randomUUID(), deck]);
	}
	await signIn(page);
	await expect(page.getByRole('link', { name: 'Открыть лекции', exact: true })).toHaveAttribute('href', '/leetcode/sets');
	const card = page.locator('section.card').filter({ has: page.getByRole('heading', { name: 'Прогресс по лекциям', exact: true }) });
	await expect(card.getByRole('link', { name: 'Все лекции', exact: true })).toHaveAttribute('href', '/leetcode/sets');
	const rows = card.getByRole('article');
	await expect(rows).toHaveCount(content.length);
	await expect(rows.locator('h3 a')).toHaveText(content.map(set => set.title));
	for (const [i, set] of content.entries()) {
		await expect(rows.nth(i).getByRole('link', { name: set.title, exact: true })).toHaveAttribute('href', `/leetcode/sets/${set.slug}`);
	}
	await expect(rows.nth(0)).toContainText('Практика в уроке · Квизов пройдено 2 из 2');
	await expect(rows.nth(0)).toContainText('Пройдена');
	await expect(rows.nth(1)).toContainText('Задач принято 1 из 19 · Квизов пройдено 1 из 4');
	await expect(rows.nth(1)).toContainText('Текущая');
	await expect(rows.nth(2)).toContainText('Задач принято 0 из 14 · Квизов пройдено 0 из 4');
	await expect(rows.nth(2)).toContainText('Впереди');
});

test('distributes accepted problems over 30 days and links due reviews', async ({ page, db, notebook }) => {
	await db.query("UPDATE attempts SET state='saved',saved_at='now',acceptance='accepted',understanding='independent' WHERE id=$1", [notebook.attempt.id]);
	const unsolvedId = crypto.randomUUID();
	await db.query("INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ($1,'3sum','3Sum','medium','{}','','','now','now')", [unsolvedId]);
	await page.goto('/leetcode');
	const due = page.locator('section.card').filter({ has: page.getByRole('heading', { name: 'Пора повторить', exact: true }) });
	const spread = due.getByRole('button', { name: 'Распределить повторения на 30 дней', exact: true });
	await spread.click();
	await expect(due.getByRole('status')).toHaveText(/^1 задача распределена с (\d\d\.\d\d) по \1\.$/);
	await spread.click();
	await expect(due.getByRole('status')).toHaveText('Новые даты повторения не назначены.');
	await db.query('UPDATE problems SET next_review_date=$1 WHERE id=$2', [localDate(), notebook.problem.id]);
	await page.reload();
	await expect(due.getByText('1 к повторению', { exact: true })).toBeVisible();
	const reviewPath = `/leetcode/problems/${notebook.problem.id}/review`;
	await expect(due.getByRole('heading', { level: 3, name: notebook.problem.title }).getByRole('link')).toHaveAttribute('href', reviewPath);
	await expect(due.locator(':scope > article').filter({ hasText: notebook.problem.title }).getByRole('link', { name: 'Повторить', exact: true })).toHaveAttribute('href', reviewPath);
});

const picks = [
	{ name: 'library pick hides the saved work and starts a new attempt', control: 'link' as const, draft: false, states: ['draft', 'saved'] },
	{ name: 'library pick with a draft saves the draft and starts a new attempt', control: 'link' as const, draft: true, states: ['draft', 'saved', 'saved'] },
	{ name: 'set task pick adds the problem and starts a new attempt', control: 'button' as const, draft: false, states: ['draft'] },
];
for (const row of picks) {
	test(row.name, async ({ page, db }) => {
		const work = (code: string) => JSON.stringify({ notes: '', approaches: [{ id: crypto.randomUUID(), label: '', idea: '', correctness: '', timeComplexity: '', spaceComplexity: '', edgeCases: '', mistakes: '', language: 'python', code }] });
		const attempt = (problemId: string, state: string, code: string, savedAt: string | null) => db.query("INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,saved_at,created_at,updated_at) VALUES ($1,$2,$3,$4,'','accepted','with_help',$5,'now','now')", [crypto.randomUUID(), problemId, state, work(code), savedAt]);
		for (const slug of ['sum-of-all-subset-xor-totals', 'letter-case-permutation', 'letter-combinations-of-a-phone-number']) {
			const id = crypto.randomUUID();
			await db.query("INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ($1,$2,$3,'easy','{}','Saved idea.','','now','now')", [id, slug, slug]);
			await attempt(id, 'saved', 'return saved_solution', 'now');
			if (row.draft) await attempt(id, 'draft', 'return draft_solution', null);
		}
		await signIn(page);
		await page.route('**/leetcode/api/problems/*/tests', route => route.fulfill({ json: { spec: null, source: 'none', standard: [], own: [], skeleton: '' } }));
		const recall = page.getByRole('region', { name: 'Случайное повторение' });
		await expect(recall.getByRole('article')).toHaveCount(5);
		await expect(recall.getByRole('link', { name: 'Повторить', exact: true })).toHaveCount(2);
		await expect(recall.getByRole('button', { name: 'Повторить', exact: true })).toHaveCount(3);
		await recall.getByRole(row.control, { name: 'Повторить', exact: true }).first().click();
		await expect(page).toHaveURL(/\/leetcode\/problems\/[a-f0-9-]{36}\/review\?pick=1$/);
		await expect(page.getByText('Реши задачу заново, не подглядывая в старое решение.', { exact: true })).toBeVisible();
		await expect(page.getByText('Saved idea.', { exact: true })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Показать сохранённую работу' })).toHaveCount(0);
		await page.getByRole('button', { name: 'Начать новую попытку', exact: true }).click();
		await expect(page).toHaveURL(/\/leetcode\/problems\/[a-f0-9-]{36}$/);
		await expect(page.getByLabel('Код решения', { exact: true })).toHaveText('');
		const attempts = await (await page.request.get(`/leetcode/api/problems/${page.url().split('/').at(-1)}/attempts`)).json() as { items: { state: string }[] };
		expect(attempts.items.map(attempt => attempt.state)).toEqual(row.states);
	});
}
