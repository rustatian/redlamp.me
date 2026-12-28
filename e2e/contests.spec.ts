import type { Client } from 'pg';
import type { BankEntry } from '../shared/leetcode';
import { test, expect, signIn } from './fixtures';

// cf-678-a of content/problems/cf-678-a/: the smallest x above n that k divides. Its statement has 3 examples.
const solution = 'n, k = map(int, input().split())\nprint((n // k + 1) * k)\n';
const minute = 60_000, iso = (time: number) => new Date(time).toISOString();

// A contest of 90 minutes with cf-678-a at position 1. With solvedAfter, an accepted submission comes that many milliseconds after the start.
async function addContest(db: Client, startedAt: number, solvedAfter?: number) {
	const id = crypto.randomUUID();
	await db.query('INSERT INTO contests (id,started_at,ends_at) VALUES ($1,$2,$3)', [id, iso(startedAt), iso(startedAt + 90 * minute)]);
	await db.query("INSERT INTO contest_problems (contest_id,position,slug,title,rating,topic,difficulty,points) VALUES ($1,1,'cf-678-a','Johny Likes Numbers',800,'Implementation','easy',3)", [id]);
	if (solvedAfter !== undefined) await db.query("INSERT INTO contest_submissions (id,contest_id,position,verdict,code,created_at) VALUES ($1,$2,1,'accepted',$3,$4)", [crypto.randomUUID(), id, solution, iso(startedAt + solvedAfter)]);
	return id;
}

// The rating starts at 800. One solved 800 problem: E = 0.5, so the change is round(32 × 0.5) = +16. Easy points: 3. Finish: the accepted submission 10 minutes after the start.
const finishedRow = [/Лучший$/, '1 из 1', '3', '10:00', '+16', '816'];

test('the skull window closes with Нет and the setup starts a standard contest calibrated to 1200-1500 hard', async ({ page, db }) => {
	await signIn(page);
	await page.goto('/leetcode/contests');
	const start = page.getByRole('button', { name: 'В мясорубку', exact: true });
	await start.click();
	await expect(page.getByRole('dialog', { name: 'Готов умереть?' })).toBeVisible();
	await page.getByRole('button', { name: 'Нет', exact: true }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await start.click();
	await page.getByRole('button', { name: 'Да', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Выбор задач' }), topics = dialog.getByRole('group', { name: 'Темы' }), topic = topics.getByRole('button', { name: /^Implementation x\d$/ });
	// Olympiad-only topics stay disabled until Olympiad mode is enabled.
	await expect(topics.getByRole('button', { name: /^Meet-in-the-Middle x0$/ })).toBeDisabled();
	await topic.click();
	await expect(topic).toHaveText('Implementation x1');
	await expect(dialog.getByRole('listitem')).toHaveCount(1);
	await dialog.getByRole('button', { name: 'Убрать задачу 1: Implementation', exact: true }).click();
	await expect(topic).toHaveText('Implementation x0');
	await expect(dialog.getByRole('listitem')).toHaveCount(0);
	// Implementation has problems of each difficulty, so 4 presses fill the 4 places: 1 easy, 2 medium and 1 hard (1200-1500).
	for (let i = 0; i < 4; i++) await topic.click();
	await expect(topic).toHaveText('Implementation x4');
	await expect(topics.getByRole('button', { disabled: false })).toHaveCount(0);
	await dialog.getByRole('button', { name: 'Начать', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/contests\/[a-f0-9-]{36}$/);
	await expect(page.getByRole('timer')).toHaveText(/^(89|90):\d\d$/);
	// The setup sends the picks from the easiest, so position 1 is the easy problem.
	await expect(page.getByRole('table').getByText(/^(Легко|Средне|Сложно|Олимпиадная)$/)).toHaveText(['Легко', 'Средне', 'Средне', 'Сложно']);
	const createdId = new URL(page.url()).pathname.split('/').at(-1)!;
	const { rows } = await db.query<{ rating: string | number; difficulty: string; points: string | number }>(
		'SELECT rating, difficulty, points FROM contest_problems WHERE contest_id = $1 ORDER BY position',
		[createdId],
	);
	expect(rows.map(r => r.difficulty)).toEqual(['easy', 'medium', 'medium', 'hard']);
	expect(rows.map(r => Number(r.points))).toEqual([3, 4, 4, 6]);
	expect(Number(rows[3].rating)).toBeGreaterThanOrEqual(1200);
	expect(Number(rows[3].rating)).toBeLessThanOrEqual(1500);
});

test('opt-in Olympiad mode draws a 1600-2500 olympiad problem worth 8 points and shows its badge to student and parent', async ({ page, db }) => {
	await signIn(page);
	await page.goto('/leetcode/contests');
	await page.getByRole('button', { name: 'В мясорубку', exact: true }).click();
	await page.getByRole('button', { name: 'Да', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Выбор задач' });
	const topics = dialog.getByRole('group', { name: 'Темы' });
	const toggle = dialog.getByRole('checkbox', { name: /Олимпиадный режим/ });
	const topic = topics.getByRole('button', { name: /^Implementation x\d$/ });
	await expect(toggle).not.toBeChecked();
	// Picking 4 standard problems and switching to Olympiad mode drops only the incompatible hard pick.
	for (let i = 0; i < 4; i++) await topic.click();
	await expect(dialog.getByRole('listitem')).toHaveCount(4);
	await toggle.check();
	await expect(toggle).toBeChecked();
	await expect(dialog.getByRole('listitem')).toHaveCount(3);
	await topic.click();
	await expect(topic).toHaveText('Implementation x4');
	await expect(dialog.getByRole('listitem')).toHaveCount(4);
	await expect(dialog.getByText('Олимпиадная', { exact: true })).toBeVisible();
	await expect(dialog.getByText('8 очков', { exact: true })).toBeVisible();
	// Switching back from Olympiad mode to standard drops only the incompatible olympiad pick.
	await toggle.uncheck();
	await expect(toggle).not.toBeChecked();
	await expect(dialog.getByRole('listitem')).toHaveCount(3);
	await expect(dialog.getByText('Олимпиадная', { exact: true })).toHaveCount(0);
	await toggle.check();
	await topic.click();
	await expect(topic).toHaveText('Implementation x4');
	await expect(dialog.getByRole('listitem')).toHaveCount(4);
	await expect(dialog.getByText('Олимпиадная', { exact: true })).toBeVisible();
	await expect(dialog.getByText('8 очков', { exact: true })).toBeVisible();
	await dialog.getByRole('button', { name: 'Начать', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/contests\/[a-f0-9-]{36}$/);
	await expect(page.getByRole('table').getByText(/^(Легко|Средне|Сложно|Олимпиадная)$/)).toHaveText(['Легко', 'Средне', 'Средне', 'Олимпиадная']);
	const createdId = new URL(page.url()).pathname.split('/').at(-1)!;
	const { rows } = await db.query<{ rating: string | number; difficulty: string; points: string | number }>(
		'SELECT rating, difficulty, points FROM contest_problems WHERE contest_id = $1 ORDER BY position',
		[createdId],
	);
	expect(rows.map(r => r.difficulty)).toEqual(['easy', 'medium', 'medium', 'olympiad']);
	expect(rows.map(r => Number(r.points))).toEqual([3, 4, 4, 8]);
	expect(Number(rows[3].rating)).toBeGreaterThanOrEqual(1600);
	expect(Number(rows[3].rating)).toBeLessThanOrEqual(2500);
	await page.goto(`/leetcode/contests/${createdId}/4`);
	await expect(page.getByText('Олимпиадная', { exact: true })).toBeVisible();
	await expect(page.getByText('8 очков', { exact: true })).toBeVisible();

	await signIn(page, 'parent');
	await page.goto(`/leetcode/contests/${createdId}`);
	await expect(page.getByRole('table').getByText('Олимпиадная', { exact: true })).toBeVisible();
	await page.goto(`/leetcode/contests/${createdId}/4`);
	await expect(page.getByText('Олимпиадная', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0);
});

test('a wrong submission shows only the test number, a right one is accepted', async ({ page, db }) => {
	test.slow();
	await signIn(page);
	const id = await addContest(db, Date.now());
	await page.goto(`/leetcode/contests/${id}/1`);
	const code = page.getByLabel('Код решения', { exact: true }), send = page.getByRole('button', { name: 'Отправить', exact: true });
	// Each answer is at least k, and k is at least 1, so 0 is wrong on the first hidden test.
	await code.fill('print(0)\n');
	await send.click();
	await expect(page.getByRole('alert', { name: 'Результат проверки' })).toHaveText('Неверный ответ на тесте 1', { timeout: 60_000 });
	await expect(page.getByText(/Верный ответ/)).toHaveCount(0);
	await code.fill(solution);
	await send.click();
	await expect(page.getByText('Принято', { exact: true })).toBeVisible({ timeout: 60_000 });
	await expect(send).toHaveCount(0);
	// A solved problem is read-only, so the autosave never replaces the accepted code.
	await expect(code).not.toBeEditable();
});

test('an accepted submission clears the error of a failed save', async ({ page, db }) => {
	test.slow();
	await signIn(page);
	const id = await addContest(db, Date.now());
	await page.goto(`/leetcode/contests/${id}/1`);
	// Each code save fails. The submission carries the code, so it is accepted.
	await page.route('**/code', route => route.abort());
	await page.getByLabel('Код решения', { exact: true }).fill(solution);
	await page.getByRole('button', { name: 'Отправить', exact: true }).click();
	await expect(page.getByText('Принято', { exact: true })).toBeVisible({ timeout: 60_000 });
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('the contest clock stays on the screen when the page scrolls', async ({ page, db }) => {
	await signIn(page);
	const id = await addContest(db, Date.now());
	// At 900 px and less the panes are one column, so the whole page scrolls.
	await page.setViewportSize({ width: 800, height: 600 });
	await page.goto(`/leetcode/contests/${id}/1`);
	await expect(page.getByLabel('Код решения', { exact: true })).toBeVisible();
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await expect(page.getByRole('timer')).toBeInViewport();
});

test('a reload keeps the code', async ({ page, db }) => {
	await signIn(page);
	const id = await addContest(db, Date.now());
	await page.goto(`/leetcode/contests/${id}/1`);
	const code = page.getByLabel('Код решения', { exact: true }), status = page.getByRole('status', { name: 'Состояние сохранения' });
	await code.fill(solution);
	// The status is Сохранено also before the change, so the check waits for the change first.
	await expect(status).toHaveText('Не сохранено');
	await expect(status).toHaveText('Сохранено');
	await page.reload();
	await expect(code.locator('.cm-line')).toHaveText(['n, k = map(int, input().split())', 'print((n // k + 1) * k)', '']);
});

test('the result and the rating show after the end', async ({ page, db }) => {
	await signIn(page);
	await addContest(db, Date.now() - 120 * minute, 10 * minute);
	await page.goto('/leetcode/contests');
	await expect(page.locator('.stat')).toHaveText(['816 Рейтинг', '816 Лучший рейтинг', '3 Очки лучшего контеста, финиш 10:00', '1 Контестов'], { useInnerText: true });
	await expect(page.getByRole('row').nth(1).getByRole('cell')).toHaveText(finishedRow);
});

test('the parent sees the results without the start button', async ({ page, db }) => {
	await signIn(page, 'parent');
	await addContest(db, Date.now() - 120 * minute, 10 * minute);
	await page.goto('/leetcode/contests');
	await expect(page.getByRole('row').nth(1).getByRole('cell')).toHaveText(finishedRow);
	await expect(page.getByRole('button', { name: 'В мясорубку', exact: true })).toHaveCount(0);
});

test('the problem page turns read-only at the end without a reload', async ({ page, db }) => {
	test.slow();
	await signIn(page);
	const id = await addContest(db, Date.now() + 10_000 - 90 * minute);
	await page.goto(`/leetcode/contests/${id}/1`);
	const code = page.getByLabel('Код решения', { exact: true }), send = page.getByRole('button', { name: 'Отправить', exact: true }), editorial = page.getByRole('button', { name: 'Показать разбор', exact: true });
	await page.getByLabel('Ввод', { exact: true }).fill('10 4');
	await page.getByRole('button', { name: 'Добавить тест', exact: true }).click();
	await code.fill(solution);
	await expect(send).toBeVisible();
	await expect(editorial).toHaveCount(0);
	await expect(code).not.toBeEditable({ timeout: 15_000 });
	await expect(send).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Результат', exact: true })).toHaveAttribute('href', `/leetcode/contests/${id}`);
	// The view loads again at the end, so the Codeforces link and the Editorial show.
	await expect(page.getByRole('link', { name: 'Задача на Codeforces ↗', exact: true })).toBeVisible();
	await expect(editorial).toBeVisible();
	// The clock hides at its end. A remount of the page at that time drops the own tests, because they stay only in the page.
	await expect(page.getByRole('timer')).toHaveCount(0);
	await expect(page.getByRole('list', { name: 'Мои тесты' }).getByRole('listitem')).toHaveText(['Тест 4 Ввод: 10 4 Удалить'], { useInnerText: true });
});

test('the contest page loads the result at the end and the clock hides', async ({ page, db }) => {
	test.slow();
	await signIn(page);
	const id = await addContest(db, Date.now() + 10_000 - 90 * minute);
	await page.goto(`/leetcode/contests/${id}`);
	await expect(page.getByRole('timer')).toBeVisible();
	await expect(page.locator('.stat')).toHaveText(['0 Очки'], { useInnerText: true });
	// No solved problem: the page shows no finish time, and the change is round(32 × (0 - 0.5)) = -16.
	await expect(page.locator('.stat')).toHaveText(['0 Очки', '- Финиш', '-16 Изменение рейтинга'], { useInnerText: true, timeout: 15_000 });
	await expect(page.getByText('Контест закончился.', { exact: true })).toBeVisible();
	await expect(page.getByRole('timer')).toHaveCount(0);
});

test('the contests page loads again at the end', async ({ page, db }) => {
	test.slow();
	await signIn(page);
	await addContest(db, Date.now() + 10_000 - 90 * minute);
	await page.goto('/leetcode/contests');
	await expect(page.getByRole('link', { name: 'Идёт контест', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'В мясорубку', exact: true })).toBeVisible({ timeout: 15_000 });
	// No solved problem: no finish time, and the rating changes from 800 by round(32 × (0 - 0.5)) = -16.
	await expect(page.getByRole('row').nth(1).getByRole('cell')).toHaveText([/Лучший$/, '0 из 1', '0', '-', '-16', '784']);
});

test('own tests of a contest problem show only the output', async ({ page, db }) => {
	test.slow();
	await signIn(page);
	const id = await addContest(db, Date.now());
	await page.goto(`/leetcode/contests/${id}/1`);
	await page.getByLabel('Ввод', { exact: true }).fill('10 4');
	await page.getByRole('button', { name: 'Добавить тест', exact: true }).click();
	await page.getByLabel('Код решения', { exact: true }).fill(solution);
	await page.getByRole('button', { name: 'Запустить тесты', exact: true }).click();
	// The 3 examples have an answer. The own test has none, so the count leaves it out.
	await expect(page.getByText(/^Пройдено/)).toHaveText('Пройдено 3 из 3', { timeout: 30_000 });
	await expect(page.getByRole('list', { name: 'Результаты тестов' }).getByRole('listitem', { name: 'Тест 4' })).toHaveText(/^Тест 4: без проверки\s+\d+ мс\s+Ввод: 10 4\s+Твой ответ: 12\s*$/, { useInnerText: true });
});

test('navigation from a contest problem flushes code edits before leaving', async ({ page, db }) => {
	await signIn(page);
	const id = await addContest(db, Date.now());
	await page.goto(`/leetcode/contests/${id}/1`);
	const code = page.getByLabel('Код решения', { exact: true });
	await expect(code).toBeVisible();

	let release!: () => void, entered!: () => void, putCode = '';
	const held = new Promise<void>(resolve => { release = resolve; });
	const putStarted = new Promise<void>(resolve => { entered = resolve; });
	let dialogShown = false;
	page.on('dialog', dialog => { dialogShown = true; void dialog.dismiss(); });

	await page.route(`**/leetcode/api/contests/${id}/problems/1/code`, async route => {
		if (route.request().method() !== 'PUT') return route.continue();
		putCode = (route.request().postDataJSON() as { code: string }).code;
		entered();
		await held;
		await route.continue();
	});

	try {
		await code.fill(solution);
		await page.getByRole('link', { name: 'Контест', exact: true }).click();
		await putStarted;
		await expect(page).toHaveURL(`/leetcode/contests/${id}/1`);
		expect(putCode).toBe(solution);
	} finally {
		release();
	}

	await expect(page).toHaveURL(`/leetcode/contests/${id}`);
	await expect(page.getByRole('heading', { name: /^Контест / })).toBeVisible();
	expect(dialogShown).toBe(false);
	await page.unrouteAll();
	await page.goto(`/leetcode/contests/${id}/1`);
	await expect(page.getByLabel('Код решения', { exact: true }).locator('.cm-line')).toHaveText(['n, k = map(int, input().split())', 'print((n // k + 1) * k)', '']);
});

test('navigation shows confirmation dialog when flushing contest code fails', async ({ page, db }) => {
	await signIn(page);
	const id = await addContest(db, Date.now());
	await page.goto(`/leetcode/contests/${id}/1`);
	const code = page.getByLabel('Код решения', { exact: true });
	await expect(code).toBeVisible();
	await page.route(`**/leetcode/api/contests/${id}/problems/1/code`, route => route.abort());
	await code.fill(solution);

	const dismissed = new Promise<string>(resolve => page.once('dialog', dialog => { resolve(dialog.message()); void dialog.dismiss(); }));
	await page.getByRole('link', { name: 'Контест', exact: true }).click();
	expect(await dismissed).toBe('Удалить несохранённую работу и уйти с этой страницы?');
	await expect(page).toHaveURL(`/leetcode/contests/${id}/1`);
	await expect(code.locator('.cm-line')).toHaveText(['n, k = map(int, input().split())', 'print((n // k + 1) * k)', '']);

	const accepted = new Promise<string>(resolve => page.once('dialog', dialog => { resolve(dialog.message()); void dialog.accept(); }));
	await page.getByRole('link', { name: 'Контест', exact: true }).click();
	expect(await accepted).toBe('Удалить несохранённую работу и уйти с этой страницы?');
	await expect(page).toHaveURL(`/leetcode/contests/${id}`);
});

test('a finished Olympiad bank problem shows its source and editorial without a Codeforces link', async ({ page, db }) => {
	await signIn(page);
	const id = crypto.randomUUID(), startedAt = Date.now() - 120 * minute;
	await db.query('INSERT INTO contests (id,started_at,ends_at) VALUES ($1,$2,$3)', [id, iso(startedAt), iso(startedAt + 90 * minute)]);
	await db.query("INSERT INTO contest_problems (contest_id,position,slug,title,rating,topic,difficulty,points) VALUES ($1,1,'dus4-i','Лучшая перестановка',1600,'Data Structures','hard',6)", [id]);
	await page.goto(`/leetcode/contests/${id}/1`);
	await expect(page.getByText('Источник: Четвёртая дистанционная учебная смена по информатике, 2026/2027 учебный год', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Задача на Codeforces ↗', exact: true })).toHaveCount(0);
	await page.getByRole('button', { name: 'Показать разбор', exact: true }).click();
	await expect(page.getByRole('heading', { name: /Решение 1\. Square Root Decomposition/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: /Решение 2\. Итеративное Segment Tree/ })).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);
});

test('a problem from an earlier contest can be drawn again when no unseen problem remains in its topic', async ({ page, db }) => {
	await signIn(page);
	const topicName = 'Range Minimum/Maximum Query';
	const bankRes = await page.request.get('/leetcode/api/contests/bank');
	expect(bankRes.status()).toBe(200);
	const { problems } = await bankRes.json() as { problems: BankEntry[] };
	const entries = problems.filter(p => p.topics.includes(topicName));
	expect(entries.map(p => p.slug)).toContain('dus4-i');
	for (const [i, entry] of entries.entries()) {
		const id = crypto.randomUUID(), startedAt = Date.now() - (120 + i * 100) * minute;
		await db.query('INSERT INTO contests (id,started_at,ends_at) VALUES ($1,$2,$3)', [id, iso(startedAt), iso(startedAt + 90 * minute)]);
		await db.query('INSERT INTO contest_problems (contest_id,position,slug,title,rating,topic,difficulty,points) VALUES ($1,1,$2,$2,$3,$4,$5,$6)',
			[id, entry.slug, entry.rating, topicName, entry.difficulty, entry.points]);
	}
	await page.goto('/leetcode/contests');
	await page.getByRole('button', { name: 'В мясорубку', exact: true }).click();
	await page.getByRole('button', { name: 'Да', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Выбор задач' });
	const topic = dialog.getByRole('group', { name: 'Темы' }).getByRole('button', { name: /^Range Minimum\/Maximum Query x\d$/ });
	await expect(topic).toBeDisabled();
	await dialog.getByRole('checkbox', { name: /Олимпиадный режим/ }).check();
	await expect(topic).toBeEnabled();
	await topic.click();
	await expect(topic).toHaveText('Range Minimum/Maximum Query x1');
	await dialog.getByRole('button', { name: 'Начать', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/contests\/[a-f0-9-]{36}$/);
	const createdId = new URL(page.url()).pathname.split('/').at(-1)!;
	const { rows } = await db.query<{ slug: string; difficulty: string; points: string | number }>('SELECT slug, difficulty, points FROM contest_problems WHERE contest_id = $1 ORDER BY position', [createdId]);
	expect(rows).toHaveLength(1);
	expect(entries.map(p => p.slug)).toContain(rows[0].slug);
	expect(rows[0].difficulty).toBe('olympiad');
	expect(Number(rows[0].points)).toBe(8);
	await page.goto(`/leetcode/contests/${createdId}/1`);
	await expect(page.getByRole('button', { name: 'Отправить', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Показать разбор', exact: true })).toHaveCount(0);
});

test('Meet-in-the-Middle requires Olympiad mode in the setup and a finished cf-888-e shows its Codeforces source and editorial', async ({ page, db }) => {
	await page.addInitScript(() => { Object.assign(window, { violations: 0 }); document.addEventListener('securitypolicyviolation', () => { Object.assign(window, { violations: (window as unknown as { violations: number }).violations + 1 }); }); });
	await signIn(page);
	await page.goto('/leetcode/contests');
	await page.getByRole('button', { name: 'В мясорубку', exact: true }).click();
	await page.getByRole('button', { name: 'Да', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'Выбор задач' });
	const topic = dialog.getByRole('group', { name: 'Темы' }).getByRole('button', { name: /^Meet-in-the-Middle x\d$/ });
	await expect(topic).toBeDisabled();
	await dialog.getByRole('checkbox', { name: /Олимпиадный режим/ }).check();
	await expect(topic).toBeEnabled();
	await expect(topic).toHaveText('Meet-in-the-Middle x0');
	await topic.click();
	await expect(topic).toHaveText('Meet-in-the-Middle x1');
	await expect(topic).toBeDisabled();
	await dialog.getByRole('button', { name: 'Начать', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/contests\/[a-f0-9-]{36}$/);
	const createdId = new URL(page.url()).pathname.split('/').at(-1)!;
	const { rows } = await db.query<{ slug: string; difficulty: string; points: string | number }>('SELECT slug, difficulty, points FROM contest_problems WHERE contest_id = $1 ORDER BY position', [createdId]);
	expect(rows).toHaveLength(1);
	expect(['cf-888-e', 'cf-525-e', 'cf-799-d', 'cf-1767-e']).toContain(rows[0].slug);
	expect(rows[0].difficulty).toBe('olympiad');
	expect(Number(rows[0].points)).toBe(8);

	const finishedId = crypto.randomUUID(), startedAt = Date.now() - 120 * minute;
	await db.query('INSERT INTO contests (id,started_at,ends_at) VALUES ($1,$2,$3)', [finishedId, iso(startedAt), iso(startedAt + 90 * minute)]);
	await db.query("INSERT INTO contest_problems (contest_id,position,slug,title,rating,topic,difficulty,points) VALUES ($1,1,'cf-888-e','Maximum Subsequence',1800,'Meet-in-the-Middle','hard',6)", [finishedId]);
	await page.goto(`/leetcode/contests/${finishedId}/1`);
	await expect(page.getByText('Источник: Codeforces, набор open-r1/codeforces (CC BY 4.0)', { exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Задача на Codeforces ↗', exact: true })).toHaveAttribute('href', 'https://codeforces.com/problemset/problem/888/E');
	await page.getByRole('button', { name: 'Показать разбор', exact: true }).click();
	await expect(page.locator('.katex')).not.toHaveCount(0);
	expect(await page.evaluate(() => (window as unknown as { violations: number }).violations)).toBe(0);
});
