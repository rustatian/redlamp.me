import { test, expect, signIn, watchSiteCSP } from './fixtures';
import type { Page } from '@playwright/test';

async function openWinampUnderCSP(page: Page) {
	const audit = await watchSiteCSP(page);
	await page.goto('/');
	await page.getByRole('button', { name: 'Winamp', exact: true }).click();
	const win = page.locator('#win-winamp');
	await expect(win).toHaveAttribute('data-open', 'true');
	await expect(win.locator('.wa-deck')).toBeVisible();
	return {
		win,
		audio: win.locator('audio'),
		audit,
	};
}

const trackCases = [
	{ name: 'plays Жирчевня, seeks to 50%, toggles remaining time, pauses, and stops', option: /Жирчевня/, elapsed: '01:32', remaining: '-01:32', fullRemaining: '-03:04', marquee: '1. Bibik - Жирчевня (3:04)' },
	{ name: 'plays Бомжарня, seeks to 50%, toggles remaining time, pauses, and stops', option: /Бомжарня/, elapsed: '00:11', remaining: '-00:12', fullRemaining: '-00:23', marquee: '2. Bibik - Бомжарня (0:23)' },
];

for (const row of trackCases) {
	test(row.name, async ({ page }) => {
		const { win, audio, audit } = await openWinampUnderCSP(page);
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
		audit.assertHeaders();
		expect(audit.pageErrors).toEqual([]);
		expect(await audit.violations()).toEqual([]);
	});
}

test('switches tracks with playlist and transport buttons and toggles playlist and shade modes', async ({ page }) => {
	const { win, audio, audit } = await openWinampUnderCSP(page);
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
	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('keeps playing when minimized across Desktop, Tools, LeetCode login and logout, and stops when closed', async ({ page }) => {
	const { win, audio, audit } = await openWinampUnderCSP(page);
	const paused = () => audio.evaluate((el: HTMLAudioElement) => el.paused);

	await win.getByRole('option', { name: /Бомжарня/ }).click();
	await expect.poll(paused).toBe(false);

	await win.locator('.w95-titlebar button[data-win-action="minimize"]').click();
	await expect(win).toHaveAttribute('data-minimized', 'true');
	await expect(page.locator('.taskbar-winamp-pill')).toBeVisible();
	expect(await paused()).toBe(false);

	await page.getByRole('button', { name: 'Word Ladder', exact: true }).click();
	await expect(page).toHaveURL('/tools/word-ladder');
	expect(await paused()).toBe(false);

	await page.locator('#start-btn').click();
	await page.locator('#start-menu').getByRole('button', { name: 'Тетрадь LeetCode', exact: true }).click();
	await expect(page).toHaveURL('/leetcode/login?return=%2Fleetcode');
	await expect(page.locator('iframe')).toHaveCount(0);
	expect(await paused()).toBe(false);

	await page.getByLabel('Имя пользователя').fill('student-test');
	await page.getByLabel('Пароль').fill('student-test-password-01');
	await page.getByRole('button', { name: 'Войти', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible();
	await expect(page.locator('.music-players')).toHaveCount(0);
	expect(await paused()).toBe(false);

	await page.getByRole('button', { name: 'Выйти', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Тетрадь LeetCode', exact: true })).toBeVisible();
	expect(await paused()).toBe(false);

	await page.locator('#taskbar-tasks button[data-task-window="win-winamp"]').click();
	await win.locator('.w95-titlebar button[data-win-action="close"]').click();
	await expect.poll(paused).toBe(true);
	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('keeps the latest selection when an earlier track download finishes', async ({ page }) => {
	const { win, audio, audit } = await openWinampUnderCSP(page);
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
	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('reports error when audio fails to load and handles rapid double click during load', async ({ page }) => {
	const { win, audio, audit } = await openWinampUnderCSP(page);
	await page.route('**/music/melody.mp3', route => route.fulfill({ status: 404 }));
	await win.getByRole('option', { name: /Бомжарня/ }).click();
	await expect(win.locator('.wa-marquee-text')).toHaveText('Мелодия не включилась');
	await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);

	await page.unroute('**/music/melody.mp3');
	let release!: () => void;
	const held = new Promise<void>(resolve => { release = resolve; });
	await page.route('**/music/melody.mp3', async route => {
		await held;
		await route.continue();
	});
	try {
		await Promise.all([
			page.waitForRequest('**/music/melody.mp3'),
			win.getByRole('option', { name: /Бомжарня/ }).dblclick(),
		]);
		release();
		await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(false);
		await expect(win.locator('.wa-marquee-text')).toHaveText('2. Bibik - Бомжарня (0:23)');
	} finally { release(); }
	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('switches tracks while stopped, resetting seek bar and displaying 00:00 with the selected track duration', async ({ page }) => {
	const { win, audio, audit } = await openWinampUnderCSP(page);
	const paused = () => audio.evaluate((el: HTMLAudioElement) => el.paused);
	const seek = win.getByLabel('Позиция в мелодии', { exact: true });

	await win.getByRole('option', { name: /Жирчевня/ }).click();
	await expect.poll(paused).toBe(false);
	await win.getByRole('button', { name: 'Пауза', exact: true }).click();
	await expect.poll(paused).toBe(true);

	await seek.fill('500');
	await expect(win.locator('.wa-time-btn')).toHaveText('01:32');
	await expect(win.locator('.wa-pl-clock')).toHaveText('1:32 / 3:04');

	await win.getByRole('button', { name: 'Стоп', exact: true }).click();
	await expect.poll(paused).toBe(true);
	await expect(seek).toHaveValue('0');
	await expect(win.locator('.wa-time-btn')).toHaveText('00:00');
	await expect(win.locator('.wa-pl-clock')).toHaveText('0:00 / 3:04');

	await win.getByRole('button', { name: 'Следующий трек', exact: true }).click();
	expect(await paused()).toBe(true);
	await expect(win.getByRole('option', { name: /Бомжарня/ })).toHaveAttribute('aria-selected', 'true');
	await expect(win.locator('.wa-marquee-text')).toHaveText('2. Bibik - Бомжарня (0:23)');
	await expect(seek).toHaveValue('0');
	await expect(win.locator('.wa-time-btn')).toHaveText('00:00');
	await expect(win.locator('.wa-pl-clock')).toHaveText('0:00 / 0:23');

	await win.locator('.wa-time-btn').click();
	await expect(win.locator('.wa-time-btn')).toHaveText('-00:23');
	await win.locator('.wa-time-btn').click();
	await expect(win.locator('.wa-time-btn')).toHaveText('00:00');

	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('removes the old music player cards from standalone /leetcode', async ({ page }) => {
	await signIn(page);
	await expect(page.locator('.music-players')).toHaveCount(0);
});
