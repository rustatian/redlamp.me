import { readFileSync } from 'node:fs';
import { test, expect, addTask } from './fixtures';
import type { Page } from '@playwright/test';

type Violation = { directive: string; blocked: string; file: string };
type ViolationWindow = Window & { __cspViolations?: Violation[] };

function readSiteCSP(): string {
	const edge = readFileSync('infra/edge.yaml', 'utf8');
	const match = edge.match(/ContentSecurityPolicy:\s*"([^"]+)"/);
	if (!match) throw new Error('SiteHeadersPolicy ContentSecurityPolicy not found in infra/edge.yaml');
	return match[1];
}

const siteCSP = readSiteCSP();

async function attachSiteCSP(page: Page) {
	const pageErrors: string[] = [];
	page.on('pageerror', err => pageErrors.push(err.message));
	await page.addInitScript(() => {
		const w = window as ViolationWindow;
		w.__cspViolations = [];
		document.addEventListener('securitypolicyviolation', event => {
			w.__cspViolations!.push({ directive: event.violatedDirective, blocked: event.blockedURI, file: event.sourceFile });
		});
	});
	await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
	await page.route('**/*', async route => {
		const url = new URL(route.request().url());
		if (route.request().resourceType() !== 'document' || url.pathname === '/leetcode' || url.pathname.startsWith('/leetcode/')) {
			await route.continue();
			return;
		}
		const response = await route.fetch();
		await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': siteCSP } });
	});
	return {
		pageErrors,
		violations: () => page.evaluate(() => (window as ViolationWindow).__cspViolations ?? []),
	};
}

test('desktop shell renders under CloudFront CSP with zero scrollbars and clean initial state', async ({ page }) => {
	const audit = await attachSiteCSP(page);
	await page.goto('/');
	await expect(page.locator('#taskbar-penalties-text')).toHaveText('Штрафы: 0');
	await expect(page.locator('#taskbar-penalties')).toHaveAttribute('data-state', 'ok');
	const icons = page.locator('.desktop-icons button[data-desktop-icon] > span');
	await expect(icons).toHaveText(['Тетрадь LeetCode', 'Word Ladder', 'Простые множители', 'Winamp', 'Игры', 'Сапёр', 'Косынка', 'SkiFree']);
	await expect(page.locator('.w95-window[data-open="true"]')).toHaveCount(0);
	expect(await page.evaluate(() => ({
		noXScroll: document.documentElement.scrollWidth <= window.innerWidth,
		noYScroll: document.documentElement.scrollHeight <= window.innerHeight,
	}))).toEqual({ noXScroll: true, noYScroll: true });
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

const penaltyCases = [
	{
		name: 'empty database displays zero penalties without recording a visit',
		seedLate: 0,
		seedCancelledLate: 0,
		daysAgoVisit: null as number | null,
		trayText: 'Штрафы: 0',
		trayState: 'ok',
		lateText: '0 (−0 XP)',
		missedText: '0 (−0 XP)',
		totalText: '0 XP',
		visitsAfter: 0,
	},
	{
		name: 'overdue homework and missed days show penalties while ignoring cancelled tasks and recording no visit',
		seedLate: 1,
		seedCancelledLate: 1,
		daysAgoVisit: 4,
		trayText: 'Штрафы: ДЗ 1 · Дни 3',
		trayState: 'warn',
		lateText: '1 (−15 XP)',
		missedText: '3 (−15 XP)',
		totalText: '−30 XP',
		visitsAfter: 1,
	},
];

for (const row of penaltyCases) {
	test(row.name, async ({ page, db }) => {
		const lateIds: string[] = [];
		for (let i = 0; i < row.seedLate; i++) {
			const pid = crypto.randomUUID();
			await db.query("INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ($1,$2,$3,'easy','[]','','','now','now')", [pid, `late-${i}`, `Late ${i}`]);
			const { taskId } = await addTask(db, pid, 'assigned', '2020-01-01');
			await db.query("UPDATE homework_tasks SET created_at='2019-12-01T00:00:00.000Z' WHERE id=$1", [taskId]);
			lateIds.push(taskId);
		}
		for (let i = 0; i < row.seedCancelledLate; i++) {
			const pid = crypto.randomUUID();
			await db.query("INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ($1,$2,$3,'easy','[]','','','now','now')", [pid, `cancelled-${i}`, `Cancelled ${i}`]);
			const { taskId } = await addTask(db, pid, 'cancelled', '2020-01-01');
			await db.query("UPDATE homework_tasks SET created_at='2019-12-01T00:00:00.000Z' WHERE id=$1", [taskId]);
		}
		if (row.daysAgoVisit !== null) {
			await db.query("INSERT INTO visits (day) VALUES (to_char((now() AT TIME ZONE 'UTC')::date - $1::int, 'YYYY-MM-DD'))", [row.daysAgoVisit]);
		}
		await page.goto('/');
		await expect(page.locator('#taskbar-penalties-text')).toHaveText(row.trayText);
		await expect(page.locator('#taskbar-penalties')).toHaveAttribute('data-state', row.trayState);
		await page.locator('#taskbar-penalties').click();
		await expect(page.locator('#win-penalties')).toHaveAttribute('data-open', 'true');
		await expect(page.locator('#penalties-late')).toHaveText(row.lateText);
		await expect(page.locator('#penalties-missed')).toHaveText(row.missedText);
		await expect(page.locator('#penalties-total-xp')).toHaveText(row.totalText);
		expect((await db.query('SELECT day FROM visits')).rows).toHaveLength(row.visitsAfter);

		if (lateIds.length > 0) {
			await db.query("UPDATE homework_tasks SET state='cancelled' WHERE id=$1", [lateIds[0]]);
			await page.getByRole('button', { name: 'Обновить', exact: true }).click();
			await expect(page.locator('#taskbar-penalties-text')).toHaveText('Штрафы: ДЗ 0 · Дни 3');
			await expect(page.locator('#penalties-late')).toHaveText('0 (−0 XP)');
			await expect(page.locator('#penalties-total-xp')).toHaveText('−15 XP');
		}
	});
}

test('clicking LeetCode icon opens password-protected app in a maximized window and syncs themes', async ({ page }) => {
	const audit = await attachSiteCSP(page);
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

	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

const toolCases = [
	{
		name: 'Word Ladder window builds graph and finds BFS path under CloudFront CSP',
		icon: 'Word Ladder',
		winId: 'win-wordladder',
		popoutHref: '/word_ladder_visualizer',
		actionButton: 'Короткий набор',
		runButton: '▶ Запустить BFS',
		resultSelector: '#resultBox .path-step',
		expectedTexts: ['hit', 'hot', 'dot', 'dog', 'cog'],
	},
	{
		name: 'Prime Factorization window factors 360 under CloudFront CSP',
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
		const audit = await attachSiteCSP(page);
		await page.goto('/');
		await page.getByRole('button', { name: row.icon, exact: true }).click();
		const win = page.locator(`#${row.winId}`);
		await expect(win).toHaveAttribute('data-open', 'true');
		await expect(win.locator('.w95-win-controls a')).toHaveAttribute('href', row.popoutHref);
		const frame = page.frameLocator(`#${row.winId} iframe`);
		await frame.getByRole('button', { name: row.actionButton, exact: true }).click();
		if (row.runButton) await frame.getByRole('button', { name: row.runButton, exact: true }).click();
		await expect(frame.locator(row.resultSelector)).toHaveText(row.expectedTexts);
		const frameViolations = await frame.locator('html').evaluate(() => (window as ViolationWindow).__cspViolations ?? []);
		expect(audit.pageErrors).toEqual([]);
		expect(await audit.violations()).toEqual([]);
		expect(frameViolations).toEqual([]);
	});
}

const gameCases = [
	{ name: 'Minesweeper lazy-loads board inside its Win95 window', icon: 'Сапёр', winId: 'win-minesweeper', readySelector: '.mine-board' },
	{ name: 'Solitaire lazy-loads card table inside its Win95 window', icon: 'Косынка', winId: 'win-solitaire', readySelector: '.sol-table' },
	{ name: 'SkiFree lazy-loads slope canvas inside its Win95 window', icon: 'SkiFree', winId: 'win-skifree', readySelector: '.ski-canvas' },
];

for (const row of gameCases) {
	test(row.name, async ({ page }) => {
		const audit = await attachSiteCSP(page);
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
		expect(audit.pageErrors).toEqual([]);
		expect(await audit.violations()).toEqual([]);
	});
}

test('Start menu cascading submenu opens Games folder with three games', async ({ page }) => {
	await page.goto('/');
	await page.locator('#start-btn').click();
	await expect(page.locator('#start-menu')).toBeVisible();
	await page.locator('[data-submenu-toggle="programs-sub"]').click();
	await expect(page.locator('#programs-sub')).toBeVisible();
	await page.locator('#programs-sub').getByRole('button', { name: 'Папка «Игры»', exact: true }).click();
	await expect(page.locator('#start-menu')).toBeHidden();
	await expect(page.locator('#win-games')).toHaveAttribute('data-open', 'true');
	await expect(page.locator('#games-count')).toHaveText('Объектов: 3');
});

test('404 page renders Russian Win95 dialog under CloudFront CSP with desktop link', async ({ page }) => {
	const audit = await attachSiteCSP(page);
	await page.goto('/404');
	await expect(page.getByRole('heading', { name: '404 - Страница не найдена', exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'ОК (На рабочий стол)', exact: true })).toHaveAttribute('href', '/');
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('New Year decorations render under CloudFront CSP, respond to tree and snowman clicks, and persist toggle across reload and iframe', async ({ page }) => {
	const audit = await attachSiteCSP(page);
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

	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});
