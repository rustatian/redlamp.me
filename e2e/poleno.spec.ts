import type { Page } from '@playwright/test';
import { test, expect, signIn } from './fixtures';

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

test('Полено sits after Мясорубка and lists both Olympiad tours with 8 problems', async ({ page }) => {
	await signIn(page);
	await page.goto('/leetcode/poleno');
	const links = await page.locator('nav[aria-label="Тетрадь"] a').allTextContents();
	expect(links.indexOf('Полено')).toBe(links.indexOf('Мясорубка') + 1);
	await expect(page.getByRole('heading', { name: 'Полено', exact: true })).toBeVisible();
	await expect(page.getByRole('heading', { name: /1 тур/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: /2 тур/ })).toBeVisible();
	await expect(page.getByRole('link', { name: /Садовник с Марса/ })).toBeVisible();
	await expect(page.getByRole('link', { name: /Безвремение/ })).toBeVisible();
	await expect(page.locator('tbody tr')).toHaveCount(8);
});

test('ro26-1a shows editorial before solving, persists code, grades via custom checker, and stays editable', async ({ page }) => {
	test.slow();
	await page.addInitScript(() => {
		Object.assign(window, { violations: 0 });
		document.addEventListener('securitypolicyviolation', () => {
			Object.assign(window, { violations: (window as unknown as { violations: number }).violations + 1 });
		});
	});
	await signIn(page);
	await page.goto('/leetcode/poleno/ro26-1a');

	// Editorial opens immediately before solving with CSP-safe KaTeX math.
	await page.getByRole('button', { name: 'Показать разбор', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Разбор', exact: true })).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);
	expect(await page.evaluate(() => (window as unknown as { violations: number }).violations)).toBe(0);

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
	const yourAnswer = test3.locator('span.prose', { hasText: 'Ваш ответ:' });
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

	// Tour list reflects solved status and wrong submission count.
	await page.getByRole('link', { name: 'Полено', exact: true }).first().click();
	const row = page.getByRole('row', { name: /Садовник с Марса/ });
	await expect(row).toContainText('Решена');
	await expect(row.getByRole('cell').nth(4)).toHaveText('1');
});

test('ro26-1a handles matching recovery, stale recovery, and HTTP 401 on check', async ({ page }) => {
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
	let releasePut!: () => void;
	let markStarted!: () => void;
	const putStarted = new Promise<void>(resolve => { markStarted = resolve; });
	const putGate = new Promise<void>(resolve => { releasePut = resolve; });
	await page.route('**/leetcode/api/poleno/ro26-1a/code', async route => {
		if (route.request().method() === 'PUT') {
			markStarted();
			await putGate;
		}
		await route.continue();
	});
	await code.fill('print("INFLIGHT")\n');
	await putStarted;
	await page.getByRole('link', { name: 'Полено', exact: true }).first().click();
	await expect(page).toHaveURL(/\/leetcode\/poleno\/ro26-1a$/);
	const inFlightDone = waitForCodePut(page);
	releasePut();
	await inFlightDone;
	await expect(page).toHaveURL(/\/leetcode\/poleno$/);
	await page.unroute('**/leetcode/api/poleno/ro26-1a/code');
	await page.goto('/leetcode/poleno/ro26-1a');
	await expect(code.locator('.cm-line')).toHaveText(['print("INFLIGHT")', '']);

	// HTTP 401 from POST /check displays the Войти снова link inside the submit error alert.
	await page.route('**/leetcode/api/poleno/ro26-1a/check', route => route.fulfill({
		status: 401,
		contentType: 'application/json',
		body: JSON.stringify({ error: { code: 'unauthorized', message: 'Войдите снова.' } }),
	}));
	await page.getByRole('button', { name: 'Отправить', exact: true }).click();
	const alert = page.getByRole('alert');
	await expect(alert).toContainText('Войдите снова.');
	await expect(alert.getByRole('link', { name: 'Войти снова' })).toBeVisible();

	// Logout clears Poleno recovery keys under leetcode:draft:<username>:.
	await seedRecovery(page, recoveryKey, 'print("LOGOUT")\n', 'print("INFLIGHT")\n', 'old-session-4');
	await page.getByRole('button', { name: 'Выйти', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/login$/);
	expect(await page.evaluate(key => sessionStorage.getItem(key), recoveryKey)).toBeNull();
});

test('parent sees Полено read-only with editorial available and no Отправить button', async ({ page }) => {
	await signIn(page, 'parent');
	await page.goto('/leetcode/poleno/ro26-1a');
	await page.getByRole('button', { name: 'Показать разбор', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Разбор', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Запустить тесты', exact: true })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Мои тесты', exact: true })).toHaveCount(0);
	await expect(page.getByRole('status', { name: 'Состояние сохранения' })).toHaveCount(0);
	await expect(page.getByLabel('Код решения', { exact: true })).not.toBeEditable();
});
