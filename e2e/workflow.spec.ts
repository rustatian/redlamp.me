import { test, expect, signIn } from './fixtures';

test('completes learning with two accounts and a linked set', async ({ page: parent, browser, baseURL }, testInfo) => {
	const studentContext = await browser.newContext({
		...(baseURL !== undefined ? { baseURL } : {}),
		...(testInfo.project.use.viewport !== undefined ? { viewport: testInfo.project.use.viewport } : {}),
	});
	const student = await studentContext.newPage();
	try {
		await signIn(parent, 'parent');
		await parent.getByRole('link', { name: 'Задачи', exact: true }).click();
		await parent.getByRole('button', { name: 'Добавить задачу', exact: true }).click();
		await parent.getByLabel('Ссылка на задачу').fill('https://leetcode.com/problems/sliding-window-median/');
		await parent.getByLabel('Название', { exact: true }).fill('Sliding Window Median');
		await parent.getByRole('dialog').getByRole('combobox', { name: 'Сложность' }).selectOption('hard');
		await parent.getByLabel('Темы', { exact: true }).fill('Sliding window, Hash map');
		await parent.getByRole('button', { name: 'Сохранить задачу', exact: true }).click();
		await expect(parent.getByRole('heading', { name: 'Sliding Window Median', level: 1, exact: true })).toBeVisible();
		const problemId = parent.url().split('/').at(-1)!;
		await parent.getByRole('combobox', { name: 'Набор', exact: true }).selectOption({ label: 'Permutations и Combinations' });
		await parent.getByRole('button', { name: 'Привязать', exact: true }).click();
		await expect(parent.getByRole('link', { name: 'Permutations и Combinations', exact: true })).toBeVisible();
		const problemURL = parent.url();
		await signIn(student);
		await student.goto(problemURL);
		await student.getByRole('link', { name: 'Permutations и Combinations', exact: true }).click();
		await expect(student.getByRole('heading', { name: 'Permutations и Combinations', level: 1 })).toBeVisible();
		await student.goto(problemURL);
		await student.getByLabel('Основная идея', { exact: true }).fill('Shrink only while all target counts are satisfied.');
		await student.getByLabel('Почему это работает', { exact: true }).fill('Each valid left boundary is checked before it is removed.');
		const code = `return sliding_window(source, target) # ${'long_code_line_'.repeat(40)}`;
		await student.getByLabel('Код решения', { exact: true }).fill(code);
		expect(await student.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
		await student.getByRole('button', { name: 'Решено', exact: true }).click();
		await expect(student.getByText('Попытка сохранена.', { exact: true })).toBeVisible();
		await parent.reload();
		await expect(parent.getByLabel('Основная идея', { exact: true })).toHaveValue('Shrink only while all target counts are satisfied.');
		await expect(parent.getByLabel('Почему это работает', { exact: true })).toHaveValue('Each valid left boundary is checked before it is removed.');
		await expect(parent.getByLabel('Код решения', { exact: true })).toHaveText(code);
		expect(await (await parent.request.get(`/leetcode/api/problems/${problemId}`)).json()).toMatchObject({ solved: true, understanding: 'independent' });
		await parent.getByRole('link', { name: 'Сегодня', exact: true }).click();
		const understanding = parent.locator('section.card').filter({ has: parent.getByRole('heading', { name: 'Понимание тем', exact: true }) });
		await expect(understanding.getByRole('heading', { name: 'Понимание тем', exact: true })).toBeVisible();
		const bar = understanding.getByRole('progressbar', { name: 'Sliding Window: решено самостоятельно', exact: true });
		await expect(bar).toHaveAttribute('value', '1');
		await expect(bar).toHaveAttribute('max', '1');
	} finally { await studentContext.close(); }
});

const emptyStates = [
	{ name: 'empty notebook shows the first-problem prompt', path: '/leetcode', text: 'Твоя первая задача начинается здесь.' },
	{ name: 'empty library shows the empty library message', path: '/leetcode/problems', text: 'Ничего не найдено. Добавь задачу или измени фильтры.' },
];
for (const row of emptyStates) {
	test(row.name, async ({ page }) => {
		await signIn(page, 'parent');
		await page.goto(row.path);
		await expect(page.getByText(row.text, { exact: true })).toBeVisible();
	});
}

test('switches the appearance from the top bar and keeps it after a reload', async ({ page }) => {
	await signIn(page, 'parent');
	const bar = page.getByRole('banner');
	await expect(bar.getByText('parent-test', { exact: true })).toBeVisible();
	await expect(bar.getByRole('button', { name: 'Выйти', exact: true })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await bar.getByRole('button', { name: 'Светлая тема', exact: true }).click();
	await expect(bar.getByRole('button', { name: 'Тёмная тема', exact: true })).toBeVisible();
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('opens and closes the problem dialog with the keyboard', async ({ page }) => {
	await signIn(page, 'parent');
	await page.goto('/leetcode/problems');
	await page.getByRole('button', { name: 'Добавить задачу', exact: true }).focus();
	await page.keyboard.press('Enter');
	await expect(page.getByLabel('Ссылка на задачу')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('button', { name: 'Добавить задачу', exact: true })).toBeFocused();
});
