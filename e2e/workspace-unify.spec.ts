import type { Request } from '@playwright/test';
import { test, expect, signIn } from './fixtures';

const twoSumCall = 'class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n';

test('parent inspects Contest submission code and diff while student own tests persist across reloads', async ({ page, db }) => {
	const contestId = crypto.randomUUID();
	const now = Date.now();
	const startedAt = new Date(now - 5 * 60_000).toISOString();
	const endsAt = new Date(now + 85 * 60_000).toISOString();
	const firstCode = 'n, k = map(int, input().split())\nprint(n + k)\n';
	const secondCode = 'n, k = map(int, input().split())\nprint((n // k + 1) * k)\n';

	await db.query('INSERT INTO contests (id,started_at,ends_at) VALUES ($1,$2,$3)', [contestId, startedAt, endsAt]);
	await db.query(
		"INSERT INTO contest_problems (contest_id,position,slug,title,rating,topic,difficulty,points,code) VALUES ($1,1,'cf-678-a','Johny Likes Numbers',800,'Implementation','easy',3,$2)",
		[contestId, secondCode],
	);
	await db.query(
		"INSERT INTO contest_submissions (id,contest_id,position,verdict,failed_test,code,created_at) VALUES ($1,$2,1,'wrong',1,$3,$4)",
		[crypto.randomUUID(), contestId, firstCode, new Date(now - 4 * 60_000).toISOString()],
	);
	await db.query(
		"INSERT INTO contest_submissions (id,contest_id,position,verdict,code,created_at) VALUES ($1,$2,1,'accepted',$3,$4)",
		[crypto.randomUUID(), contestId, secondCode, new Date(now - 2 * 60_000).toISOString()],
	);

	// Student own test persists in scoped_own_tests across reload on Contest.
	await signIn(page, 'student');
	await page.goto(`/leetcode/contests/${contestId}/1`);
	await page.getByLabel('Ввод', { exact: true }).fill('10 4');
	await page.getByRole('button', { name: 'Добавить тест', exact: true }).click();
	const ownList = page.getByRole('list', { name: 'Мои тесты' }).getByRole('listitem');
	await expect(ownList).toHaveCount(1);
	await page.reload();
	await expect(ownList).toHaveCount(1);
	await expect(ownList.first()).toContainText('10 4');

	// Parent views Contest problem read-only and expands submission code and line diff.
	await signIn(page, 'parent');
	await page.goto(`/leetcode/contests/${contestId}/1`);
	await expect(page.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0);
	await expect(page.getByLabel('Код решения', { exact: true })).not.toBeEditable();

	const submissions = page.getByRole('list', { name: 'Отправки' }).getByRole('listitem');
	await expect(submissions).toHaveCount(2);
	await submissions.nth(1).getByRole('button').first().click();
	const codeBox = submissions.nth(1).locator('.submission-code');
	await expect(codeBox).toBeVisible();
	await expect(codeBox).toContainText('print((n // k + 1) * k)');
	await codeBox.getByRole('button', { name: 'Сравнить с прошлой', exact: true }).click();
	await expect(codeBox.locator('.diff-del')).toContainText('print(n + k)');
	await expect(codeBox.locator('.diff-add')).toContainText('print((n // k + 1) * k)');
});

test('parent inspects Poleno submission code and diff while student own tests persist across reloads', async ({ page, db }) => {
	const now = Date.now();
	const firstCode = 'print("NO")\n';
	const secondCode = 'print("YES")\n';
	await db.query("INSERT INTO poleno_code (slug,code,updated_at) VALUES ('ro26-1a',$1,'now')", [secondCode]);
	await db.query(
		"INSERT INTO poleno_submissions (id,slug,verdict,failed_test,code,created_at) VALUES ($1,'ro26-1a','wrong',1,$2,$3)",
		[crypto.randomUUID(), firstCode, new Date(now - 120_000).toISOString()],
	);
	await db.query(
		"INSERT INTO poleno_submissions (id,slug,verdict,code,created_at) VALUES ($1,'ro26-1a','accepted',$2,$3)",
		[crypto.randomUUID(), secondCode, new Date(now - 60_000).toISOString()],
	);

	// Student own test persists in scoped_own_tests across reload on Poleno.
	await signIn(page, 'student');
	await page.goto('/leetcode/poleno/ro26-1a');
	await page.getByLabel('Ввод', { exact: true }).fill('1\n2 2\n1 2\n2 1\n');
	await page.getByRole('button', { name: 'Добавить тест', exact: true }).click();
	const ownList = page.getByRole('list', { name: 'Мои тесты' }).getByRole('listitem');
	await expect(ownList).toHaveCount(1);
	await page.reload();
	await expect(ownList).toHaveCount(1);
	await expect(ownList.first()).toContainText('2 2');

	// Parent views Poleno read-only and inspects submitted code and line diff.
	await signIn(page, 'parent');
	await page.goto('/leetcode/poleno/ro26-1a');
	await expect(page.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Мои тесты', exact: true })).toHaveCount(0);
	const submissions = page.getByRole('list', { name: 'Отправки' }).getByRole('listitem');
	await expect(submissions).toHaveCount(2);
	await submissions.nth(1).getByRole('button').first().click();
	const codeBox = submissions.nth(1).locator('.submission-code');
	await expect(codeBox).toContainText('print("YES")');
	await codeBox.getByRole('button', { name: 'Сравнить с прошлой', exact: true }).click();
	await expect(codeBox.locator('.diff-del')).toContainText('print("NO")');
	await expect(codeBox.locator('.diff-add')).toContainText('print("YES")');
});

test('shows line-by-line attempt diff in Practice and Review modes for parent and student', async ({ page, notebook, db }) => {
	const olderId = crypto.randomUUID();
	const newerId = crypto.randomUUID();
	const makeDoc = (code: string) =>
		JSON.stringify({
			notes: '',
			approaches: [
				{
					id: crypto.randomUUID(),
					label: 'Основной',
					idea: '',
					correctness: '',
					timeComplexity: '',
					spaceComplexity: '',
					edgeCases: '',
					mistakes: '',
					language: 'python3',
					code,
				},
			],
		});
	await db.query(
		"INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,created_at,updated_at,saved_at) VALUES ($1,$2,'saved',$3,'','not_submitted','needs_practice','2026-01-01T10:00:00Z','2026-01-01T10:00:00Z','2026-01-01T10:00:00Z')",
		[olderId, notebook.problem.id, makeDoc('def solve():\n    return 1\n')],
	);
	await db.query(
		"INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,created_at,updated_at,saved_at) VALUES ($1,$2,'saved',$3,'','accepted','independent','2026-01-02T10:00:00Z','2026-01-02T10:00:00Z','2026-01-02T10:00:00Z')",
		[newerId, notebook.problem.id, makeDoc('def solve():\n    return 2\n')],
	);

	// Parent opens Practice workspace and expands SavedAttemptsDiff.
	await signIn(page, 'parent');
	await page.goto(`/leetcode/problems/${notebook.problem.id}`);
	await page.getByRole('button', { name: 'Сравнить попытки (2)', exact: true }).click();
	const diffSection = page.getByRole('region', { name: 'Сравнение попыток' });
	await expect(diffSection).toBeVisible();
	await expect(diffSection.locator('.diff-del')).toContainText('return 1');
	await expect(diffSection.locator('.diff-add')).toContainText('return 2');

	// Review page reveals saved attempts and shows the same line diff.
	await page.goto(`/leetcode/problems/${notebook.problem.id}/review`);
	await page.getByRole('button', { name: 'Показать сохранённую работу', exact: true }).click();
	await page.getByRole('button', { name: 'Сравнить с прошлой попыткой', exact: true }).click();
	await expect(page.getByRole('region', { name: 'Сравнение попыток' }).locator('.diff-del')).toContainText('return 1');
	await expect(page.getByRole('region', { name: 'Сравнение попыток' }).locator('.diff-add')).toContainText('return 2');
});

test('reveals progressive hints one by one without leaking spoilers beforehand', async ({ page, db }) => {
	const problemId = crypto.randomUUID();
	await db.query(
		"INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ($1,'two-sum-ii-input-array-is-sorted','Two Sum II - Input Array Is Sorted','medium','{}','','','now','now')",
		[problemId],
	);
	await page.route('**/leetcode/api/problems/*/tests', route =>
		route.fulfill({ json: { spec: { mode: 'call', method: 'twoSum' }, source: 'set', standard: [], own: [], skeleton: '' } }),
	);
	await signIn(page, 'student');
	await page.goto(`/leetcode/problems/${problemId}`);

	const hints = page.getByRole('region', { name: 'Подсказки' });
	await expect(hints).toBeVisible();
	await expect(hints).toContainText('Открыто 0 из 3');
	await expect(hints).not.toContainText('Поставь один указатель');
	await expect(hints).not.toContainText('Если текущая сумма меньше target');

	await hints.getByRole('button', { name: 'Показать подсказку 1 из 3', exact: true }).click();
	await expect(hints).toContainText('Открыто 1 из 3');
	await expect(hints).toContainText('Поставь один указатель');
	await expect(hints).not.toContainText('Если текущая сумма меньше target');

	await hints.getByRole('button', { name: 'Показать подсказку 2 из 3', exact: true }).click();
	await expect(hints).toContainText('Открыто 2 из 3');
	await expect(hints).toContainText('Если текущая сумма меньше target');

	await hints.getByRole('button', { name: 'Скрыть подсказки', exact: true }).click();
	await expect(hints).toContainText('Открыто 0 из 3');
	await expect(hints).not.toContainText('Поставь один указатель');
});

test('renders inline @codemirror/lint markers with zero CSP violations and cancels lint on Run', async ({ page, notebook }) => {
	test.slow();
	await page.addInitScript(() => {
		const win = window as unknown as { violations: string[] };
		win.violations = [];
		document.addEventListener('securitypolicyviolation', event => {
			win.violations.push(`${event.violatedDirective} | ${event.blockedURI} | ${event.sample} | ${event.sourceFile}:${event.lineNumber}`);
		});
	});
	await page.route('**/leetcode/api/problems/*/tests', route =>
		route.fulfill({
			json: {
				spec: { mode: 'call', method: 'twoSum', order: 'any' },
				source: 'set',
				standard: [{ input: '[[2, 7, 11, 15], 9]', expected: '[0, 1]' }],
				own: [],
				skeleton: '',
			},
		}),
	);

	await page.goto(`/leetcode/problems/${notebook.problem.id}`);

	// Contract notices render deterministically from typed problem.spec fields.
	const notices = page.getByRole('note', { name: 'Правила проверки' });
	await expect(notices).toContainText('Порядок элементов в ответе не важен');

	// Debounced @codemirror/lint shows inline underline marker and diagnostics list with 0 CSP violations.
	const code = page.getByLabel('Код решения', { exact: true });
	await code.fill(`${twoSumCall}        return missing_var\n`);
	await expect(page.getByRole('list', { name: 'Замечания к коду' }).getByRole('listitem')).toHaveText(
		['Строка 3: неизвестное имя `missing_var`.'],
		{ timeout: 30_000 },
	);
	await expect(page.locator('.code-field .cm-lintRange')).toHaveCount(1);
	expect(await page.evaluate(() => (window as unknown as { violations: string[] }).violations)).toEqual([]);

	// Alt+Shift+F formats code, and Ctrl+Enter aborts in-flight lint and pauses new lint while /python/run is active.
	let runActive = false;
	let lintCallsDuringRun = 0;
	let lintGateOpen = false;
	let openLintStarted!: () => void;
	const lintStarted = new Promise<void>(resolve => {
		openLintStarted = resolve;
	});
	let openLintGate!: () => void;
	const lintGate = new Promise<void>(resolve => {
		openLintGate = resolve;
	});
	let openRunStarted!: () => void;
	const runStarted = new Promise<void>(resolve => {
		openRunStarted = resolve;
	});
	let openRunGate!: () => void;
	const runGate = new Promise<void>(resolve => {
		openRunGate = resolve;
	});
	let gatedLintRequest: Request | null = null;
	let abortedLint = false;
	const onRequestFailed = (request: Request) => {
		if (request === gatedLintRequest && request.failure()?.errorText.includes('ERR_ABORTED')) {
			abortedLint = true;
		}
	};
	page.on('requestfailed', onRequestFailed);

	await page.route('**/leetcode/api/python/lint', async route => {
		if (runActive) {
			lintCallsDuringRun += 1;
		}
		const payload = route.request().postDataJSON() as { code?: string } | null;
		if (lintGateOpen && (payload?.code?.includes('# edit') ?? false)) {
			gatedLintRequest = route.request();
			openLintStarted();
			await lintGate;
		}
		await route.continue().catch(() => {});
	});
	await page.route('**/leetcode/api/python/run', async route => {
		runActive = true;
		openRunStarted();
		try {
			const response = await route.fetch();
			await runGate;
			await route.fulfill({ response });
		} finally {
			runActive = false;
		}
	});

	try {
		await code.focus();
		await page.keyboard.press('ControlOrMeta+A');
		await page.keyboard.press('Backspace');
		await code.fill('class Solution:\n    def twoSum(self,nums,target):\n        return [1,0]\n');
		await code.focus();
		await page.keyboard.press('Alt+Shift+KeyF');
		await expect.poll(async () => code.locator('.cm-line').allTextContents(), { timeout: 30_000 }).toEqual([
			'class Solution:',
			'    def twoSum(self, nums, target):',
			'        return [1, 0]',
			'',
		]);

		// Trigger a fresh edit so debounced /python/lint starts and stays in-flight, then cancel it with Ctrl+Enter.
		lintGateOpen = true;
		await page.keyboard.press('ControlOrMeta+End');
		await page.keyboard.type('# edit\n');
		await lintStarted;
		expect(abortedLint).toBe(false);
		await page.keyboard.press('Control+Enter');
		await runStarted;
		lintGateOpen = false;
		openLintGate();
		// Assert Control+Enter itself aborted the in-flight lint before making another code edit.
		await expect.poll(() => abortedLint).toBe(true);
		// Keep /python/run gated longer than the 400 ms lint debounce after an edit during the run.
		await page.keyboard.type('# during run\n');
		await page.waitForTimeout(600);
		expect(lintCallsDuringRun).toBe(0);
		openRunGate();
		await expect(page.getByText('Пройдено 1 из 1', { exact: true })).toBeVisible({ timeout: 30_000 });
	} finally {
		openLintGate();
		openRunGate();
		page.off('requestfailed', onRequestFailed);
		await page.unroute('**/leetcode/api/python/lint');
		await page.unroute('**/leetcode/api/python/run');
	}

	// Scratchpad executes code on custom input without checking against expected output.
	await page.locator('details.scratchpad summary').click();
	await page.getByLabel('Ввод для черновика', { exact: true }).fill('[[2, 7, 11, 15], 9]');
	await page.getByRole('button', { name: 'Запустить черновик', exact: true }).click();
	const scratchStatus = page.getByRole('status', { name: 'Результат черновика' });
	await expect(scratchStatus).toContainText('Твой ответ:');
	await expect(scratchStatus).toContainText('[1, 0]');
	await expect(scratchStatus).toContainText('мс');
	expect(await page.evaluate(() => (window as unknown as { violations: string[] }).violations)).toEqual([]);

	// stdio ignoreCase contract notice renders on stdio tasks with ignoreCase: true.
	await page.unroute('**/leetcode/api/problems/*/tests');
	await page.route('**/leetcode/api/problems/*/tests', route =>
		route.fulfill({
			json: {
				spec: { mode: 'stdio', ignoreCase: true },
				source: 'set',
				standard: [{ input: '1\n', expected: 'YES' }],
				own: [],
				skeleton: '',
			},
		}),
	);
	await page.reload();
	await expect(page.getByRole('note', { name: 'Правила проверки' })).toContainText('Регистр букв в ответе не важен');
});

test('preserves unsaved sessionStorage draft when returning to cached tests with starter skeleton', async ({ page, notebook }) => {
	const skeleton = 'class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        pass\n';
	await page.route('**/leetcode/api/problems/*/tests', route =>
		route.fulfill({
			json: {
				spec: { mode: 'call', method: 'twoSum' },
				source: 'set',
				standard: [],
				own: [],
				skeleton,
			},
		}),
	);
	await page.route(`**/leetcode/api/problems/${notebook.problem.id}/attempts/${notebook.attempt.id}`, route =>
		route.request().method() === 'PUT' ? route.fulfill({ status: 500 }) : route.fallback(),
	);

	// Open via Problems list so browser Back returns client-side while QueryClient keeps tests.data cached.
	await page.goto('/leetcode/problems');
	await page.getByRole('link', { name: notebook.problem.title }).first().click();
	await expect.poll(async () => page.getByLabel('Код решения', { exact: true }).locator('.cm-line').allTextContents()).toEqual(
		skeleton.split('\n'),
	);

	// Edit notes and code while PUT fails, keeping unsaved work in sessionStorage while server code remains empty.
	await page.getByLabel('Общие заметки', { exact: true }).fill('keep my note');
	await page.getByLabel('Код решения', { exact: true }).fill('return [0, 1]\n');
	await expect
		.poll(async () =>
			page.evaluate(id => sessionStorage.getItem(`leetcode:draft:student-test:${id}`)?.includes('keep my note') ?? false, notebook.problem.id),
		)
		.toBe(true);

	// Navigate away via Back while keeping the 500 PUT mock active until the popstate flush finishes and recovery renders.
	const attemptPath = `/leetcode/api/problems/${notebook.problem.id}/attempts/${notebook.attempt.id}`;
	const backFlushPut = page.waitForResponse(
		res => res.url().includes(attemptPath) && res.request().method() === 'PUT' && res.status() === 500,
	);
	await page.goBack();
	await expect(page).toHaveURL('/leetcode/problems');
	await backFlushPut;
	await page.getByRole('link', { name: notebook.problem.title }).first().click();

	const recoveryBanner = page.getByRole('region', { name: 'Копия для восстановления' });
	await expect(recoveryBanner).toBeVisible();
	await page.unroute(`**${attemptPath}`);
	await recoveryBanner.getByRole('button', { name: 'Восстановить несохранённую работу', exact: true }).click();
	await expect(page.getByLabel('Общие заметки', { exact: true })).toHaveValue('keep my note');
	await expect(page.getByLabel('Код решения', { exact: true }).locator('.cm-line')).toHaveText(['return [0, 1]', '']);
});

test('clears QueryClient cache when opening /leetcode/login so Back cannot reveal stale private data', async ({ page, db }) => {
	await signIn(page, 'student');
	await page.goto('/leetcode/poleno');
	await expect(page.getByRole('heading', { level: 1, name: 'Полено' })).toBeVisible();

	// Expire session server-side, revisit cached Poleno (401 banner appears), follow Войти снова, and press Back.
	await db.query("DELETE FROM sessions WHERE role='student'");
	await page.getByRole('navigation', { name: 'Тетрадь' }).getByRole('link', { name: 'Задачи', exact: true }).click();
	await page.getByRole('navigation', { name: 'Тетрадь' }).getByRole('link', { name: 'Полено', exact: true }).click();
	await expect(page.getByRole('link', { name: 'Войти снова', exact: true })).toBeVisible();
	await page.getByRole('link', { name: 'Войти снова', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible();

	await page.goBack();
	await expect(page.getByRole('button', { name: 'Войти', exact: true })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1, name: 'Полено' })).toHaveCount(0);
});
