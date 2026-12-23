import { test, expect, signIn } from './fixtures';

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
            out.append("YES\\n2 2\\n2 2" if total == 0 else "NO")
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
	await code.fill('print("NO")\n');
	await expect(status).toHaveText('Не сохранено');
	await expect(status).toHaveText('Сохранено');
	await page.reload();
	await expect(code.locator('.cm-line')).toHaveText(['print("NO")', '']);

	// Wrong answer hides test input and expected answer.
	const send = page.getByRole('button', { name: 'Отправить', exact: true });
	await send.click();
	await expect(page.getByRole('alert', { name: 'Результат проверки' })).toHaveText('Неверный ответ на тесте 1', { timeout: 60_000 });
	await expect(page.getByText(/Верный ответ/)).toHaveCount(0);

	// Alternate valid swap passes the custom checker and editor stays editable.
	await code.fill(sol1a);
	await send.click();
	await expect(page.getByText('Принято', { exact: true })).toBeVisible({ timeout: 60_000 });
	await expect(code).toBeEditable();
	await expect(send).toBeVisible();

	// Tour list reflects solved status.
	await page.getByRole('link', { name: 'Полено', exact: true }).first().click();
	const row = page.getByRole('row', { name: /Садовник с Марса/ });
	await expect(row).toContainText('Решена');
});

test('parent sees Полено read-only with editorial available and no Отправить button', async ({ page }) => {
	await signIn(page, 'parent');
	await page.goto('/leetcode/poleno/ro26-1a');
	await expect(page.getByRole('button', { name: 'Показать разбор', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0);
	await expect(page.getByLabel('Код решения', { exact: true })).not.toBeEditable();
});
