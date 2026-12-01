import { readFileSync } from 'node:fs';
import { test, expect, signIn } from './fixtures';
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

async function openWinampUnderCSP(page: Page) {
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
	await page.goto('/');
	await page.getByRole('button', { name: 'Winamp', exact: true }).click();
	const win = page.locator('#win-winamp');
	await expect(win).toHaveAttribute('data-open', 'true');
	await expect(win.locator('.wa-deck')).toBeVisible();
	return {
		win,
		audio: win.locator('audio'),
		pageErrors,
		violations: () => page.evaluate(() => (window as ViolationWindow).__cspViolations ?? []),
	};
}

const trackCases = [
	{ name: 'plays Жирчевня, seeks to 50%, toggles remaining time, pauses, and stops', option: /Жирчевня/, elapsed: '01:32', remaining: '-01:32', fullRemaining: '-03:04', marquee: '1. Bibik - Жирчевня (3:04)' },
	{ name: 'plays Бомжарня, seeks to 50%, toggles remaining time, pauses, and stops', option: /Бомжарня/, elapsed: '00:11', remaining: '-00:12', fullRemaining: '-00:23', marquee: '2. Bibik - Бомжарня (0:23)' },
];

for (const row of trackCases) {
	test(row.name, async ({ page }) => {
		const { win, audio, pageErrors, violations } = await openWinampUnderCSP(page);
		const paused = () => audio.evaluate((el: HTMLAudioElement) => el.paused);

		await win.getByRole('option', { name: row.option }).click();
		await expect.poll(paused).toBe(false);
		await expect(win.locator('.wa-marquee-text')).toHaveText(row.marquee);

		await win.getByRole('button', { name: 'Пауза', exact: true }).click();
		await expect.poll(paused).toBe(true);

		const seek = win.getByLabel('Позиция в мелодии', { exact: true });
		await seek.fill('500');
		await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => Math.round(el.currentTime / el.duration * 100))).toBe(50);
		await expect(win.locator('.wa-time-btn')).toHaveText(row.elapsed);

		await win.locator('.wa-time-btn').click();
		await expect(win.locator('.wa-time-btn')).toHaveText(row.remaining);

		await win.getByRole('button', { name: 'Стоп', exact: true }).click();
		await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => Math.round(el.currentTime))).toBe(0);
		await expect(win.locator('.wa-time-btn')).toHaveText(row.fullRemaining);
		await win.locator('.wa-time-btn').click();
		await expect(win.locator('.wa-time-btn')).toHaveText('00:00');
		expect(pageErrors).toEqual([]);
		expect(await violations()).toEqual([]);
	});
}

test('switches tracks with playlist and transport buttons and toggles playlist and shade modes', async ({ page }) => {
	const { win, audio } = await openWinampUnderCSP(page);
	const paused = () => audio.evaluate((el: HTMLAudioElement) => el.paused);

	await win.getByRole('button', { name: 'Воспроизвести', exact: true }).click();
	await expect.poll(paused).toBe(false);
	await expect(win.getByRole('option', { name: /Жирчевня/ })).toHaveAttribute('aria-selected', 'true');

	await win.getByRole('button', { name: 'Следующий трек', exact: true }).click();
	await expect.poll(paused).toBe(false);
	await expect(win.getByRole('option', { name: /Бомжарня/ })).toHaveAttribute('aria-selected', 'true');

	await win.getByRole('button', { name: 'Предыдущий трек', exact: true }).click();
	await expect.poll(paused).toBe(false);
	await expect(win.getByRole('option', { name: /Жирчевня/ })).toHaveAttribute('aria-selected', 'true');

	await win.getByRole('button', { name: 'Плейлист', exact: true }).click();
	await expect(win.locator('.wa-playlist')).toBeHidden();
	await win.getByRole('button', { name: 'Плейлист', exact: true }).click();
	await expect(win.locator('.wa-playlist')).toBeVisible();

	await win.getByRole('button', { name: 'Компактный режим Winamp', exact: true }).click();
	await expect(win).toHaveAttribute('data-shade', 'true');
	await expect(win.locator('.wa-playlist')).toBeHidden();
	await win.getByRole('button', { name: 'Компактный режим Winamp', exact: true }).click();
	await expect(win).toHaveAttribute('data-shade', 'false');
});

test('keeps playing when minimized while using LeetCode and stops when closed', async ({ page }) => {
	const { win, audio, pageErrors } = await openWinampUnderCSP(page);
	const paused = () => audio.evaluate((el: HTMLAudioElement) => el.paused);

	await win.getByRole('option', { name: /Бомжарня/ }).click();
	await expect.poll(paused).toBe(false);

	await win.locator('.w95-titlebar button[data-win-action="minimize"]').click();
	await expect(win).toHaveAttribute('data-minimized', 'true');
	expect(await paused()).toBe(false);

	await page.getByRole('button', { name: 'Тетрадь LeetCode', exact: true }).click();
	const frame = page.frameLocator('#win-leetcode iframe');
	await frame.getByLabel('Имя пользователя').fill('student-test');
	await frame.getByLabel('Пароль').fill('student-test-password-01');
	await frame.getByRole('button', { name: 'Войти', exact: true }).click();
	await expect(frame.getByRole('button', { name: 'Выйти' })).toBeVisible();
	await expect(frame.locator('.music-players')).toHaveCount(0);
	expect(await paused()).toBe(false);

	await frame.getByRole('button', { name: 'Выйти', exact: true }).click();
	await expect(frame.getByRole('heading', { name: 'Тетрадь LeetCode', exact: true })).toBeVisible();
	expect(await paused()).toBe(false);

	await page.locator('#taskbar-tasks button[data-task-window="win-winamp"]').click();
	await win.locator('.w95-titlebar button[data-win-action="close"]').click();
	await expect.poll(paused).toBe(true);
	expect(pageErrors).toEqual([]);
});

test('keeps the latest selection when an earlier track download finishes', async ({ page }) => {
	const { win, audio } = await openWinampUnderCSP(page);
	let release!: () => void;
	const held = new Promise<void>(resolve => { release = resolve; });
	await page.route('**/music/zhirchevnya.mp3', async route => { await held; await route.continue(); });
	try {
		await Promise.all([
			page.waitForRequest('**/music/zhirchevnya.mp3'),
			win.getByRole('option', { name: /Жирчевня/ }).click(),
		]);
		await win.getByRole('option', { name: /Бомжарня/ }).click();
		await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(false);
		release();
		const time = await audio.evaluate((el: HTMLAudioElement) => el.currentTime);
		await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(time + 0.3);
		await expect(win.getByRole('option', { name: /Бомжарня/ })).toHaveAttribute('aria-selected', 'true');
		await expect(win.locator('.wa-marquee-text')).toHaveText('2. Bibik - Бомжарня (0:23)');
	} finally { release(); }
});

test('reports error when audio fails to load and handles rapid double click during load', async ({ page }) => {
	const { win, audio } = await openWinampUnderCSP(page);
	await page.route('**/music/melody.mp3', route => route.fulfill({ status: 404 }));
	await win.getByRole('option', { name: /Бомжарня/ }).click();
	await expect(win.locator('.wa-marquee-text')).toHaveText('Мелодия не включилась');
	await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);

	await page.unroute('**/music/melody.mp3');
	await page.route('**/music/melody.mp3', async route => {
		await new Promise(resolve => setTimeout(resolve, 250));
		await route.continue();
	});
	await win.getByRole('option', { name: /Бомжарня/ }).dblclick();
	await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(false);
	await expect(win.locator('.wa-marquee-text')).toHaveText('2. Bibik - Бомжарня (0:23)');
});

test('removes the old music player cards from standalone /leetcode', async ({ page }) => {
	await signIn(page);
	await expect(page.locator('.music-players')).toHaveCount(0);
});
