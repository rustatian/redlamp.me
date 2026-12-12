import { test, expect, watchSiteCSP } from './fixtures';

test('desktop shell renders under server CSP with zero scrollbars and clean initial state', async ({ page }) => {
	const audit = await watchSiteCSP(page);
	await page.goto('/');
	await expect(page.locator('#taskbar-penalties')).toHaveCount(0);
	await expect(page.locator('#win-penalties')).toHaveCount(0);
	await expect(page.locator('#start-menu').getByRole('button', { name: 'Штрафы', exact: true })).toHaveCount(0);
	const icons = page.locator('.desktop-icons button[data-desktop-icon] > span');
	await expect(icons).toHaveText(['Тетрадь LeetCode', 'Word Ladder', 'Простые множители', 'Winamp', 'Игры', 'Сапёр', 'Косынка', 'SkiFree', 'Поход за хлебом']);
	await expect(page.locator('.w95-window[data-open="true"]')).toHaveCount(0);
	expect(await page.evaluate(() => ({
		noXScroll: document.documentElement.scrollWidth <= window.innerWidth,
		noYScroll: document.documentElement.scrollHeight <= window.innerHeight,
	}))).toEqual({ noXScroll: true, noYScroll: true });
	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('clicking LeetCode icon opens password-protected app in a maximized window and syncs themes', async ({ page }) => {
	const audit = await watchSiteCSP(page);
	await page.goto('/');
	await page.getByRole('button', { name: 'Тетрадь LeetCode', exact: true }).click();
	const win = page.locator('#win-leetcode');
	await expect(win).toHaveAttribute('data-open', 'true');
	await expect(win).toHaveAttribute('data-maximized', 'true');
	await expect(win.getByRole('link', { name: 'Открыть Тетрадь LeetCode в полной вкладке', exact: true })).toHaveAttribute('href', '/leetcode');

	const frame = page.frameLocator('#win-leetcode iframe');
	await expect(frame.getByRole('heading', { name: 'Тетрадь LeetCode', exact: true })).toBeVisible();
	await expect(frame.locator('html')).toHaveAttribute('data-appearance', 'light');

	await frame.getByLabel('Имя пользователя').fill('student-test');
	await frame.getByLabel('Пароль').fill('student-test-password-01');
	await frame.getByRole('button', { name: 'Войти', exact: true }).click();
	await expect(frame.getByRole('button', { name: 'Выйти' })).toBeVisible();
	await expect(frame.locator('html')).toHaveAttribute('data-appearance', 'light');

	await page.locator('.tray-theme-btn').click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(frame.locator('html')).toHaveAttribute('data-appearance', 'dark');

	await frame.getByRole('button', { name: 'Светлая тема', exact: true }).click();
	await expect(frame.locator('html')).toHaveAttribute('data-appearance', 'light');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

const toolCases = [
	{
		name: 'Word Ladder window builds graph and finds BFS path under server CSP',
		icon: 'Word Ladder',
		winId: 'win-wordladder',
		popoutHref: '/word_ladder_visualizer',
		actionButton: 'Короткий набор',
		runButton: '▶ Запустить BFS',
		resultSelector: '#resultBox .path-step',
		expectedTexts: ['hit', 'hot', 'dot', 'dog', 'cog'],
	},
	{
		name: 'Prime Factorization window factors 360 under server CSP',
		icon: 'Простые множители',
		winId: 'win-prime',
		popoutHref: '/mathtools/primefactorization',
		actionButton: '360',
		runButton: null as string | null,
		resultSelector: '#operationCounts td',
		expectedTexts: ['2', '9', '5'],
	},
];

for (const row of toolCases) {
	test(row.name, async ({ page }) => {
		const audit = await watchSiteCSP(page);
		await page.goto('/');
		await page.getByRole('button', { name: row.icon, exact: true }).click();
		const win = page.locator(`#${row.winId}`);
		await expect(win).toHaveAttribute('data-open', 'true');
		await expect(win.locator('.w95-win-controls a')).toHaveAttribute('href', row.popoutHref);
		const frame = page.frameLocator(`#${row.winId} iframe`);
		await frame.getByRole('button', { name: row.actionButton, exact: true }).click();
		if (row.runButton) await frame.getByRole('button', { name: row.runButton, exact: true }).click();
		await expect(frame.locator(row.resultSelector)).toHaveText(row.expectedTexts);
		audit.assertHeaders();
		expect(audit.pageErrors).toEqual([]);
		expect(await audit.violations()).toEqual([]);
		expect(await audit.violations(`#${row.winId} iframe`)).toEqual([]);
	});
}

const gameCases = [
	{ name: 'Minesweeper lazy-loads board inside its Win95 window', icon: 'Сапёр', winId: 'win-minesweeper', readySelector: '.mine-board' },
	{ name: 'Solitaire lazy-loads card table inside its Win95 window', icon: 'Косынка', winId: 'win-solitaire', readySelector: '.sol-table' },
	{ name: 'SkiFree lazy-loads slope canvas inside its Win95 window', icon: 'SkiFree', winId: 'win-skifree', readySelector: '.ski-canvas' },
	{ name: 'BreadRun (Поход за хлебом) lazy-loads pixel canvas inside its Win95 window', icon: 'Поход за хлебом', winId: 'win-breadrun', readySelector: '.bread-canvas' },
];

for (const row of gameCases) {
	test(row.name, async ({ page }) => {
		const audit = await watchSiteCSP(page);
		await page.goto('/');
		await page.getByRole('button', { name: row.icon, exact: true }).click();
		const win = page.locator(`#${row.winId}`);
		await expect(win).toHaveAttribute('data-open', 'true');
		await expect(win.locator(row.readySelector)).toBeVisible();
		await win.locator('button[data-win-action="minimize"]').click();
		await expect(win).toHaveAttribute('data-minimized', 'true');
		await page.locator(`#taskbar-tasks button[data-task-window="${row.winId}"]`).click();
		await expect(win).toHaveAttribute('data-minimized', 'false');
		await win.locator('button[data-win-action="close"]').click();
		await expect(win).toHaveAttribute('data-open', 'false');
		await expect(page.locator(`#taskbar-tasks button[data-task-window="${row.winId}"]`)).toHaveCount(0);
		audit.assertHeaders();
		expect(audit.pageErrors).toEqual([]);
		expect(await audit.violations()).toEqual([]);
	});
}

test('Start menu cascading submenu opens Games folder with four games', async ({ page }) => {
	await page.goto('/');
	await page.locator('#start-btn').click();
	await expect(page.locator('#start-menu')).toBeVisible();
	await page.locator('[data-submenu-toggle="programs-sub"]').click();
	await expect(page.locator('#programs-sub')).toBeVisible();
	await page.locator('#programs-sub').getByRole('button', { name: 'Папка «Игры»', exact: true }).click();
	await expect(page.locator('#start-menu')).toBeHidden();
	await expect(page.locator('#win-games')).toHaveAttribute('data-open', 'true');
	await expect(page.locator('#games-count')).toHaveText('Объектов: 4');
});

test('404 page renders Russian Win95 dialog under server CSP with desktop link', async ({ page }) => {
	const audit = await watchSiteCSP(page);
	const res404 = await page.goto('/404');
	expect(res404?.status()).toBe(200);
	await expect(page.getByRole('heading', { name: '404 - Страница не найдена', exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'ОК (На рабочий стол)', exact: true })).toHaveAttribute('href', '/');

	const missing = await page.goto('/nonexistent-page');
	expect(missing?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: '404 - Страница не найдена', exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'ОК (На рабочий стол)', exact: true })).toHaveAttribute('href', '/');

	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('New Year decorations render under server CSP, respond to tree and snowman clicks, and persist toggle across reload and iframe', async ({ page }) => {
	const audit = await watchSiteCSP(page);
	await page.goto('/');

	await expect(page.locator('#ny-scene')).toBeVisible();
	await expect(page.locator('.ny-garland')).toBeVisible();
	await expect(page.locator('#ny-tree')).toBeVisible();
	await expect(page.locator('#ny-snowman')).toBeVisible();
	await expect(page.locator('#snow-canvas')).toBeVisible();
	await expect(page.locator('#tray-holiday-btn')).toHaveAttribute('aria-pressed', 'true');

	const tree = page.locator('#ny-tree');
	await expect(tree).toHaveAttribute('data-lights', 'twinkle');
	await tree.click();
	await expect(tree).toHaveAttribute('data-lights', 'festive');
	await tree.click();
	await expect(tree).toHaveAttribute('data-lights', 'steady');
	await tree.click();
	await expect(tree).toHaveAttribute('data-lights', 'twinkle');

	const snowman = page.locator('#ny-snowman');
	await snowman.click();
	await expect(snowman).toHaveAttribute('data-waving', 'true');

	await page.getByRole('button', { name: 'Тетрадь LeetCode', exact: true }).click();
	const frame = page.frameLocator('#win-leetcode iframe');
	await expect(frame.locator('.login-garland')).toBeVisible();

	await page.locator('#tray-holiday-btn').click();
	await expect(page.locator('html')).toHaveAttribute('data-holiday', 'off');
	await expect(page.locator('#tray-holiday-btn')).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('#ny-scene')).toBeHidden();
	await expect(page.locator('#snow-canvas')).toBeHidden();
	await expect(frame.locator('.login-garland')).toBeHidden();

	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-holiday', 'off');
	await expect(page.locator('#ny-scene')).toBeHidden();

	await page.locator('#tray-holiday-btn').click();
	await expect(page.locator('html')).toHaveAttribute('data-holiday', 'on');
	await expect(page.locator('#ny-scene')).toBeVisible();
	await expect(page.locator('#snow-canvas')).toBeVisible();

	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});
