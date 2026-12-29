import type { Page, Request, Response } from '@playwright/test';
import { test, expect, signIn, createGate, loadTourJsons, watchSiteCSP } from './fixtures';

const waitForCodePut = (page: Page, status?: number) => page.waitForResponse(response => new URL(response.url()).pathname === '/leetcode/api/poleno/ro26-1a/code' && response.request().method() === 'PUT' && (status === undefined ? response.ok() : response.status() === status));
const seedRecovery = (page: Page, key: string, code: string, base: string, token: string) => page.evaluate(({ key, code, base, token }) => {
	sessionStorage.setItem(key, JSON.stringify({ code, base, token }));
}, { key, code, base, token });

const sol1a = `import sys
def solve():
    data = list(map(int, sys.stdin.buffer.read().split()))
    q = data[0]; idx = 1; out = []
    for _ in range(q):
        h, w = data[idx], data[idx + 1]; idx += 2
        grid = [data[idx + r * w:idx + (r + 1) * w] for r in range(h)]
        idx += h * w
        rsum = [sum(r) for r in grid]
        csum = [sum(grid[r][c] for r in range(h)) for c in range(w)]
        total = sum(rsum)
        if h != w:
            out.append("YES\\n1 1\\n1 1" if total == 0 else "NO")
            continue
        if total % h != 0:
            out.append("NO")
            continue
        t = total // h
        br = [r for r in range(h) if rsum[r] != t]
        bc = [c for c in range(w) if csum[c] != t]
        if not br and not bc:
            out.append(f"YES\\n{h} {w}\\n{h} {w}")
        elif len(br) == 2 and len(bc) == 2:
            r1, r2 = br; c1, c2 = bc
            dr = rsum[r1] - t
            if dr == -(rsum[r2] - t) == csum[c1] - t == -(csum[c2] - t) and grid[r1][c1] - grid[r2][c2] == dr:
                out.append(f"YES\\n{r2 + 1} {c2 + 1}\\n{r1 + 1} {c1 + 1}")
            elif dr == -(rsum[r2] - t) == csum[c2] - t == -(csum[c1] - t) and grid[r1][c2] - grid[r2][c1] == dr:
                out.append(f"YES\\n{r2 + 1} {c1 + 1}\\n{r1 + 1} {c2 + 1}")
            else:
                out.append("NO")
        elif len(br) == 2 and not bc:
            r1, r2 = br; dr = rsum[r1] - t
            c = next((c for c in range(w) if dr == -(rsum[r2] - t) and grid[r1][c] - grid[r2][c] == dr), -1)
            out.append(f"YES\\n{r1 + 1} {c + 1}\\n{r2 + 1} {c + 1}" if c >= 0 else "NO")
        elif not br and len(bc) == 2:
            c1, c2 = bc; dc = csum[c1] - t
            r = next((r for r in range(h) if dc == -(csum[c2] - t) and grid[r][c1] - grid[r][c2] == dc), -1)
            out.append(f"YES\\n{r + 1} {c1 + 1}\\n{r + 1} {c2 + 1}" if r >= 0 else "NO")
        else:
            out.append("NO")
    sys.stdout.write("\\n".join(out) + "\\n")
solve()
`;

test('Полено sits after Мясорубка and lists all Olympiad tours and problems', async ({ page }) => {
	const tours = loadTourJsons();
	const totalProblems = tours.reduce((sum, tour) => sum + tour.problems.length, 0);
	const years: { year: string; count: number }[] = [];
	for (const tour of tours) {
		const last = years.at(-1);
		if (last && last.year === tour.year) {
			last.count += tour.problems.length;
		} else {
			years.push({ year: tour.year, count: tour.problems.length });
		}
	}
	await signIn(page);
	await page.goto('/leetcode/poleno');
	const links = await page.locator('nav[aria-label="Тетрадь"] a').allTextContents();
	expect(links.indexOf('Полено')).toBe(links.indexOf('Мясорубка') + 1);
	await expect(page.getByRole('heading', { name: 'Полено', exact: true })).toBeVisible();
	await expect(page.locator('section[aria-labelledby^="poleno-year-"] h2')).toHaveText(years.map(y => `${y.year} учебный год`));
	for (const { year, count } of years) {
		const yearSection = page.locator(`section[aria-labelledby="poleno-year-${year.replace('/', '-')}"]`);
		await expect(yearSection.getByText(`Решено: 0 из ${count}`, { exact: true })).toBeVisible();
	}
	await expect(page.locator('#poleno-tour-ro26-day1')).toHaveText(/2025\/2026 - 1 тур/);
	await expect(page.locator('#poleno-tour-ro26-day2')).toHaveText(/2025\/2026 - 2 тур/);
	for (const tour of tours) {
		await expect(page.locator(`#poleno-tour-${tour.slug}`)).toHaveText(tour.title);
	}
	await expect(page.getByRole('link', { name: /Садовник с Марса/ })).toBeVisible();
	await expect(page.getByRole('link', { name: /Безвремение/ })).toBeVisible();
	await expect(page.locator('tbody tr')).toHaveCount(totalProblems);
});

test('ro26-1a shows editorial before solving, persists code, grades via custom checker, and stays editable', async ({ page }) => {
	test.slow();
	const audit = await watchSiteCSP(page);
	await signIn(page);
	await page.goto('/leetcode/poleno/ro26-1a');

	// Editorial opens immediately before solving with CSP-safe KaTeX math.
	await page.getByRole('button', { name: 'Показать разбор', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Разбор', exact: true })).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);
	expect(await audit.violations()).toEqual([]);

	// Autosave persists across reload.
	const code = page.getByLabel('Код решения', { exact: true });
	const status = page.getByRole('status', { name: 'Состояние сохранения' });
	const saved = waitForCodePut(page);
	await code.fill('print("NO")\n');
	await saved;
	await expect(status).toHaveText('Сохранено');
	await page.reload();
	await expect(code.locator('.cm-line')).toHaveText(['print("NO")', '']);

	// Wrong answer hides test input and expected answer.
	const send = page.getByRole('button', { name: 'Отправить', exact: true });
	const submissions = page.getByRole('list', { name: 'Отправки' }).getByRole('listitem');
	await send.click();
	await expect(page.getByRole('alert', { name: 'Результат проверки' })).toHaveText('Неверный ответ на тесте 1', { timeout: 60_000 });
	await expect(page.getByText(/Верный ответ/)).toHaveCount(0);
	await expect(submissions).toHaveCount(1);

	// Local test runner uses the custom checker for alternate valid answers and runs custom student tests without checking.
	await code.fill(sol1a);
	await page.getByLabel('Ввод', { exact: true }).fill('1\n2 2\n1 2\n2 1\n');
	await page.getByRole('button', { name: 'Добавить тест', exact: true }).click();
	await expect(page.getByRole('list', { name: 'Мои тесты' }).getByRole('listitem')).toHaveCount(1);
	await page.getByRole('button', { name: 'Запустить тесты', exact: true }).click();
	await expect(page.getByText('Пройдено 2 из 2', { exact: true })).toBeVisible({ timeout: 60_000 });
	const test3 = page.getByRole('list', { name: 'Результаты тестов' }).getByRole('listitem', { name: 'Тест 3' });
	await expect(test3).toContainText('без проверки');
	const yourAnswer = test3.locator('span.prose', { hasText: 'Твой ответ:' });
	await expect(yourAnswer).toContainText('YES');
	await expect(yourAnswer).toContainText('2 2');

	// Alternate valid swap passes the custom checker and editor stays editable.
	await send.click();
	await expect(page.getByText('Принято', { exact: true })).toBeVisible({ timeout: 60_000 });
	await expect(code).toBeEditable();
	await expect(send).toBeVisible();
	await expect(submissions).toHaveCount(2);

	// Edit after Принято, confirm autosave, and re-submit.
	const savedV2 = waitForCodePut(page);
	await code.fill(`${sol1a}\n# v2`);
	await savedV2;
	await expect(status).toHaveText('Сохранено');
	await send.click();
	await expect(submissions).toHaveCount(3, { timeout: 60_000 });
	await expect(page.getByText('Принято', { exact: true })).toBeVisible();

	// Submission history and post-accept edit persist across reload.
	await page.reload();
	await expect(code).toContainText('# v2');
	await expect(submissions).toHaveCount(3);
	await expect(submissions.nth(0)).toContainText('Неверный ответ на тесте 1');
	await expect(submissions.nth(1)).toContainText('Принято');
	await expect(submissions.nth(2)).toContainText('Принято');

	// Tour list reflects solved status, wrong submission count, and per-year progress.
	const year2026Total = loadTourJsons()
		.filter(tour => tour.year === '2025/2026')
		.reduce((sum, tour) => sum + tour.problems.length, 0);
	await page.getByRole('link', { name: 'Полено', exact: true }).first().click();
	await expect(
		page.locator('section[aria-labelledby="poleno-year-2025-2026"]').getByText(`Решено: 1 из ${year2026Total}`, { exact: true }),
	).toBeVisible();
	const row = page.getByRole('row', { name: /Садовник с Марса/ });
	await expect(row).toContainText('Решена');
	await expect(row.getByRole('cell').nth(4)).toHaveText('1');
});

test('ro26-1a handles matching recovery, stale recovery, and HTTP 401 on submit', async ({ page }) => {
	await signIn(page);
	await page.goto('/leetcode/poleno/ro26-1a');

	const code = page.getByLabel('Код решения', { exact: true });
	const status = page.getByRole('status', { name: 'Состояние сохранения' });
	const recoveryKey = 'leetcode:draft:student-test:poleno:ro26-1a';

	const savedServer = waitForCodePut(page);
	await code.fill('print("SERVER")\n');
	await savedServer;
	await expect(status).toHaveText('Сохранено');

	// Matching-base recovery restores on reload and Сбросить копию returns server code.
	await seedRecovery(page, recoveryKey, 'print("DRAFT")\n', 'print("SERVER")\n', 'old-session-1');
	await page.reload();
	await expect(page.getByText('Восстановлена несохранённая копия кода.')).toBeVisible();
	await expect(code.locator('.cm-line')).toHaveText(['print("DRAFT")', '']);
	await page.getByRole('button', { name: 'Сбросить копию', exact: true }).click();
	await expect(page.getByText('Восстановлена несохранённая копия кода.')).toHaveCount(0);
	await expect(code.locator('.cm-line')).toHaveText(['print("SERVER")', '']);
	expect(await page.evaluate(key => sessionStorage.getItem(key), recoveryKey)).toBeNull();

	// Stale recovery protects the copy until reset or restore.
	await seedRecovery(page, recoveryKey, 'print("STALE")\n', 'print("OLD_BASE")\n', 'old-session-2');
	await page.reload();
	await expect(page.getByText(/устаревшая несохранённая копия/i)).toBeVisible();
	await expect(code.locator('.cm-line')).toHaveText(['print("SERVER")', '']);
	await expect(code).not.toBeEditable();
	await expect(status).toHaveText('Сохранено');
	await page.getByRole('button', { name: 'Сбросить копию', exact: true }).click();
	await expect(page.getByText(/устаревшая несохранённая копия/i)).toHaveCount(0);
	await expect(code).toBeEditable();
	expect(await page.evaluate(key => sessionStorage.getItem(key), recoveryKey)).toBeNull();

	await seedRecovery(page, recoveryKey, 'print("STALE")\n', 'print("OLD_BASE")\n', 'old-session-3');
	await page.reload();
	await expect(page.getByText(/устаревшая несохранённая копия/i)).toBeVisible();
	const savedStale = waitForCodePut(page);
	await page.getByRole('button', { name: 'Восстановить копию', exact: true }).click();
	await expect(code.locator('.cm-line')).toHaveText(['print("STALE")', '']);
	await savedStale;
	await expect(status).toHaveText('Сохранено');

	// Navigation retries after a failed PUT and waits for success.
	let failNextPut = true;
	await page.route('**/leetcode/api/poleno/ro26-1a/code', route => {
		if (route.request().method() === 'PUT' && failNextPut) {
			failNextPut = false;
			return route.fulfill({
				status: 500,
				contentType: 'application/json',
				body: JSON.stringify({ error: { code: 'internal', message: 'Ошибка записи.' } }),
			});
		}
		return route.continue();
	});
	const failedPut = waitForCodePut(page, 500);
	await code.fill('print("RETRY")\n');
	await failedPut;
	await expect(page.getByRole('alert')).toContainText('Ошибка записи.');
	const retryPut = waitForCodePut(page);
	await page.getByRole('link', { name: 'Полено', exact: true }).first().click();
	await retryPut;
	await expect(page).toHaveURL(/\/leetcode\/poleno$/);
	await page.goto('/leetcode/poleno/ro26-1a');
	await expect(code.locator('.cm-line')).toHaveText(['print("RETRY")', '']);

	// Navigation waits while a PUT is actively in flight.
	await page.unroute('**/leetcode/api/poleno/ro26-1a/code');
	let putCount = 0;
	const putStarted = createGate();
	const putGate = createGate();
	await page.route('**/leetcode/api/poleno/ro26-1a/code', async route => {
		if (route.request().method() === 'PUT') {
			putCount++;
			putStarted.open();
			await putGate.promise;
		}
		await route.continue().catch(() => {});
	});
	try {
		await code.fill('print("INFLIGHT")\n');
		await putStarted.promise;
		await page.getByRole('link', { name: 'Полено', exact: true }).first().click();
		await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
		await expect(page).toHaveURL(/\/leetcode\/poleno\/ro26-1a$/);
		await expect(status).toHaveText('Сохраняем');
		expect(putCount).toBe(1);
		const inFlightDone = waitForCodePut(page);
		putGate.open();
		await inFlightDone;
		await expect(page).toHaveURL(/\/leetcode\/poleno$/);
		expect(putCount).toBe(1);
	} finally {
		putGate.open();
		await page.unroute('**/leetcode/api/poleno/ro26-1a/code');
	}
	await page.goto('/leetcode/poleno/ro26-1a');
	await expect(code.locator('.cm-line')).toHaveText(['print("INFLIGHT")', '']);

	// HTTP 401 from POST /submit displays the Войти снова link inside the submit error alert.
	await page.route('**/leetcode/api/poleno/ro26-1a/code', route => route.fulfill({
		status: 401,
		contentType: 'application/json',
		body: JSON.stringify({ error: { code: 'unauthorized', message: 'Войди снова.' } }),
	}));
	await page.route('**/leetcode/api/poleno/ro26-1a/submit', route => route.fulfill({
		status: 401,
		contentType: 'application/json',
		body: JSON.stringify({ error: { code: 'unauthorized', message: 'Войди снова.' } }),
	}));
	await code.fill('print("RELOGIN_KEEP")\n');
	await page.getByRole('button', { name: 'Отправить', exact: true }).click();
	const alert = page.getByRole('alert');
	await expect(alert).toContainText('Войди снова.');
	const reloginLink = alert.getByRole('link', { name: 'Войти снова' });
	await expect(reloginLink).toBeVisible();

	// Clicking Войти снова navigates to /leetcode/login without discarding sessionStorage recovery.
	let sawDialog = false;
	const onDialog = (dialog: { dismiss: () => Promise<void> }) => {
		sawDialog = true;
		void dialog.dismiss();
	};
	page.on('dialog', onDialog);
	await reloginLink.click();
	await expect(page).toHaveURL(/\/leetcode\/login\?return=%2Fleetcode%2Fpoleno%2Fro26-1a$/);
	page.off('dialog', onDialog);
	expect(sawDialog).toBe(false);
	const keptAfterRelogin = await page.evaluate(key => sessionStorage.getItem(key), recoveryKey);
	expect(keptAfterRelogin).toContain('RELOGIN_KEEP');

	// Return after unrouting 401 and confirm logout clears Poleno recovery keys under leetcode:draft:<username>:.
	await page.unroute('**/leetcode/api/poleno/ro26-1a/code');
	await page.unroute('**/leetcode/api/poleno/ro26-1a/submit');
	await page.goto('/leetcode/poleno/ro26-1a');
	await expect(code.locator('.cm-line')).toHaveText(['print("RELOGIN_KEEP")', '']);
	await seedRecovery(page, recoveryKey, 'print("LOGOUT")\n', 'print("INFLIGHT")\n', 'old-session-4');
	await page.getByRole('button', { name: 'Выйти', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/login$/);
	expect(await page.evaluate(key => sessionStorage.getItem(key), recoveryKey)).toBeNull();
});

test('ro26-1a handles undo during save, unmounted flush, remount supersede, and submit abort', async ({ page }) => {
	test.slow();
	const waitForCodePutBody = (expected: string) => page.waitForResponse(response => {
		if (new URL(response.url()).pathname !== '/leetcode/api/poleno/ro26-1a/code' || response.request().method() !== 'PUT' || !response.ok()) return false;
		const body = response.request().postDataJSON() as { code: string } | null;
		return body?.code === expected;
	});
	await signIn(page);
	await page.goto('/leetcode/poleno');
	await page.getByRole('link', { name: /Садовник с Марса/ }).click();
	await expect(page).toHaveURL(/\/leetcode\/poleno\/ro26-1a$/);

	const code = page.getByLabel('Код решения', { exact: true });
	const status = page.getByRole('status', { name: 'Состояние сохранения' });
	const savedBase = waitForCodePutBody('print("BASE")\n');
	await code.fill('print("BASE")\n');
	await savedBase;
	await expect(status).toHaveText('Сохранено');

	// Undo back to stored.current during an active PUT persists the undone code.
	{
		const bodies: string[] = [];
		const firstStarted = createGate();
		const firstGate = createGate();
		await page.route('**/leetcode/api/poleno/ro26-1a/code', async route => {
			if (route.request().method() === 'PUT') {
				const body = route.request().postDataJSON() as { code: string };
				bodies.push(body.code);
				if (bodies.length === 1) {
					firstStarted.open();
					await firstGate.promise;
				}
			}
			await route.continue().catch(() => {});
		});
		try {
			await code.fill('print("TEMP")\n');
			await firstStarted.promise;
			await code.fill('print("BASE")\n');
			await expect(status).toHaveText('Сохраняем');
			const savedRecovery = await page.evaluate(() => {
				const raw = sessionStorage.getItem('leetcode:draft:student-test:poleno:ro26-1a');
				return raw ? JSON.parse(raw) as { code: string } : null;
			});
			expect(savedRecovery?.code).toBe('print("BASE")\n');
			const firstDone = waitForCodePutBody('print("TEMP")\n');
			const secondDone = waitForCodePutBody('print("BASE")\n');
			firstGate.open();
			await firstDone;
			await secondDone;
			await expect(status).toHaveText('Сохранено');
			expect(bodies).toEqual(['print("TEMP")\n', 'print("BASE")\n']);
		} finally {
			firstGate.open();
			await page.unroute('**/leetcode/api/poleno/ro26-1a/code');
		}
		await page.reload();
		await expect(code.locator('.cm-line')).toHaveText(['print("BASE")', '']);
	}

	// Unmounted flush() after Back sends a follow-up PUT for the queued edit.
	{
		let putCount = 0;
		const firstStarted = createGate();
		const firstGate = createGate();
		await page.route('**/leetcode/api/poleno/ro26-1a/code', async route => {
			if (route.request().method() === 'PUT') {
				putCount++;
				if (putCount === 1) {
					firstStarted.open();
					await firstGate.promise;
				}
			}
			await route.continue().catch(() => {});
		});
		try {
			await code.fill('print("BACK_1")\n');
			await firstStarted.promise;
			await code.fill('print("BACK_2")\n');
			await page.goBack();
			await expect(page).toHaveURL(/\/leetcode\/poleno$/);
			const secondDone = waitForCodePutBody('print("BACK_2")\n');
			firstGate.open();
			await secondDone;
			expect(putCount).toBe(2);
		} finally {
			firstGate.open();
			await page.unroute('**/leetcode/api/poleno/ro26-1a/code');
		}
		await page.goForward();
		await expect(page).toHaveURL(/\/leetcode\/poleno\/ro26-1a$/);
		await expect(code.locator('.cm-line')).toHaveText(['print("BACK_2")', '']);
	}

	// Remount supersede during an unmounted follow-up PUT preserves the newer editor code.
	{
		let old2PutCount = 0;
		let old2Responses = 0;
		let settleOld2!: (outcome: string) => void;
		const old2Settled = new Promise<string>(resolve => { settleOld2 = resolve; });
		const isOld2Put = (request: Request) => {
			if (new URL(request.url()).pathname !== '/leetcode/api/poleno/ro26-1a/code' || request.method() !== 'PUT') return false;
			try {
				const body = request.postDataJSON() as { code: string } | null;
				return body?.code === 'print("OLD_2")\n';
			} catch {
				return false;
			}
		};
		const onOld2Failed = (request: Request) => { if (isOld2Put(request)) settleOld2(request.failure()?.errorText ?? 'failed'); };
		const onOld2Response = (response: Response) => { if (isOld2Put(response.request())) { old2Responses++; settleOld2('responded'); } };
		const old1Started = createGate();
		const old1Gate = createGate();
		const old2Started = createGate();
		const old2Gate = createGate();
		await page.route('**/leetcode/api/poleno/ro26-1a/code', async route => {
			if (route.request().method() === 'PUT') {
				const body = route.request().postDataJSON() as { code: string };
				if (body.code === 'print("OLD_1")\n') {
					old1Started.open();
					await old1Gate.promise;
				} else if (body.code === 'print("OLD_2")\n') {
					old2PutCount++;
					old2Started.open();
					await old2Gate.promise;
				}
			}
			await route.continue().catch(() => {});
		});
		try {
			await code.fill('print("OLD_1")\n');
			await old1Started.promise;
			await code.fill('print("OLD_2")\n');
			await page.goBack();
			await expect(page).toHaveURL(/\/leetcode\/poleno$/);
			old1Gate.open();
			await old2Started.promise;
			page.on('requestfailed', onOld2Failed);
			page.on('response', onOld2Response);
			await page.goForward();
			await expect(page).toHaveURL(/\/leetcode\/poleno\/ro26-1a$/);
			await expect(page.getByText(/устаревшая несохранённая копия/i)).toBeVisible();
			await page.getByRole('button', { name: 'Сбросить копию', exact: true }).click();
			await expect(code).toBeEditable();
			const newDone = waitForCodePutBody('print("NEW")\n');
			await code.fill('print("NEW")\n');
			await newDone;
			await expect(status).toHaveText('Сохранено');
			old2Gate.open();
			expect(await old2Settled).toContain('ERR_ABORTED');
			expect(old2PutCount).toBe(1);
			expect(old2Responses).toBe(0);
		} finally {
			page.off('requestfailed', onOld2Failed);
			page.off('response', onOld2Response);
			old1Gate.open();
			old2Gate.open();
			await page.unroute('**/leetcode/api/poleno/ro26-1a/code');
		}
		await page.reload();
		await expect(code.locator('.cm-line')).toHaveText(['print("NEW")', '']);
	}

	// Leaving during POST /submit aborts the in-flight submission request cleanly.
	{
		const submissions = page.getByRole('list', { name: 'Отправки' }).getByRole('listitem');
		const beforeSubmissions = await submissions.count();
		let submitResponded = false;
		let settleSubmit!: (outcome: string) => void;
		const submitSettled = new Promise<string>(resolve => { settleSubmit = resolve; });
		const isSubmitPost = (request: Request) => new URL(request.url()).pathname === '/leetcode/api/poleno/ro26-1a/submit' && request.method() === 'POST';
		const onSubmitFailed = (request: Request) => { if (isSubmitPost(request)) settleSubmit(request.failure()?.errorText ?? 'failed'); };
		const onSubmitResponse = (response: Response) => { if (isSubmitPost(response.request())) { submitResponded = true; settleSubmit('responded'); } };
		const submitStarted = createGate();
		const submitGate = createGate();
		await page.route('**/leetcode/api/poleno/ro26-1a/submit', async route => {
			submitStarted.open();
			await submitGate.promise;
			await route.continue().catch(() => {});
		});
		try {
			page.on('requestfailed', onSubmitFailed);
			page.on('response', onSubmitResponse);
			await page.getByRole('button', { name: 'Отправить', exact: true }).click();
			await submitStarted.promise;
			await page.goBack();
			await expect(page).toHaveURL(/\/leetcode\/poleno$/);
			await expect(page.getByRole('link', { name: /Садовник с Марса/ })).toBeVisible();
			submitGate.open();
			expect(await submitSettled).toContain('ERR_ABORTED');
			expect(submitResponded).toBe(false);
		} finally {
			page.off('requestfailed', onSubmitFailed);
			page.off('response', onSubmitResponse);
			submitGate.open();
			await page.unroute('**/leetcode/api/poleno/ro26-1a/submit');
		}
		await page.goForward();
		await expect(page).toHaveURL(/\/leetcode\/poleno\/ro26-1a$/);
		await expect(code).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Отправки', exact: true })).toBeVisible();
		await expect(submissions).toHaveCount(beforeSubmissions);
	}
});

test('parent sees Полено read-only with editorial and visible test runner, without Отправить', async ({ page, db }) => {
	test.slow();
	await db.query("INSERT INTO poleno_code (slug,code,updated_at) VALUES ('ro26-1a',$1,'now')", [sol1a]);
	await signIn(page, 'parent');
	await page.goto('/leetcode/poleno/ro26-1a');
	await page.getByRole('button', { name: 'Показать разбор', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Разбор', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Мои тесты', exact: true })).toHaveCount(0);
	await expect(page.getByRole('status', { name: 'Состояние сохранения' })).toHaveCount(0);
	await expect(page.getByLabel('Код решения', { exact: true })).not.toBeEditable();
	await page.getByRole('button', { name: 'Запустить тесты', exact: true }).click();
	await expect(page.getByText('Пройдено 2 из 2', { exact: true })).toBeVisible({ timeout: 30_000 });
});
