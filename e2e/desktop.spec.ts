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

test('BreadRun accepts keyboard controls and pauses when another window takes focus', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Поход за хлебом', exact: true }).click();
	const win = page.locator('#win-breadrun');
	const status = win.locator('[data-game-status]');
	await expect(status).toContainText('Уровень 1');
	await page.keyboard.press('h');
	await expect(status).toContainText('Как играть');
	await page.keyboard.press('Escape');
	await page.keyboard.press('Enter');
	await expect(win.locator('.bread-canvas')).toHaveCSS('cursor', /^url\(.*\) 16 16, crosshair$/);
	await page.keyboard.down('Space');
	await page.keyboard.down('d');
	await expect(page.locator('#live-status')).toHaveText('Котята: 1 из 3');
	await page.getByRole('button', { name: 'Сапёр', exact: true }).click();
	await page.keyboard.up('d');
	await page.keyboard.up('Space');
	await expect(status).toContainText('Пауза');
	await expect(win.locator('.bread-canvas')).toHaveCSS('cursor', 'pointer');
	await page.locator('#win-minesweeper [data-win-action="close"]').click();
	await win.getByRole('button', { name: 'Продолжить (P)' }).click();
	await expect(win.locator('.bread-canvas')).toHaveAttribute('data-playing', '');
});

test('BreadRun music continues between video frames and stops on pause', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Поход за хлебом', exact: true }).click();
	await expect(page.locator('#win-breadrun [data-game-status]')).toContainText('Уровень 1');
	const meter = await page.evaluateHandle(() => {
		let analyser: AnalyserNode;
		const create = AudioContext.prototype.createDynamicsCompressor;
		AudioContext.prototype.createDynamicsCompressor = function () {
			const limiter = create.call(this);
			analyser = this.createAnalyser();
			analyser.fftSize = 8192;
			limiter.connect(analyser);
			return limiter;
		};
		return () => {
			const samples = new Float32Array(analyser.fftSize);
			analyser.getFloatTimeDomainData(samples);
			return { time: analyser.context.currentTime, audible: samples.some(v => Math.abs(v) > .001) };
		};
	});
	// Only the audio clock advances after the first few frames.
	await page.clock.install();
	await page.clock.pauseAt(Date.now() + 1_000);
	await page.keyboard.press('Enter');
	await page.clock.runFor(64);
	const read = () => meter.evaluate(sample => sample());
	await expect.poll(async () => (await read()).audible).toBe(true);
	const start = (await read()).time;
	await expect.poll(async () => (await read()).time).toBeGreaterThan(start + 1);
	expect((await read()).audible).toBe(true);
	await page.keyboard.press('p');
	await expect.poll(async () => (await read()).audible).toBe(false);
	await page.keyboard.press('p');
	await page.clock.runFor(64);
	await expect.poll(async () => (await read()).audible).toBe(true);
});

test.describe('BreadRun touch controls', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test('keeps the portrait controls below the action and clears held inputs on pause', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'Поход за хлебом', exact: true }).tap();
		const win = page.locator('#win-breadrun');
		const canvas = win.locator('.bread-canvas');
		await expect(win.locator('[data-game-status]')).toContainText('Уровень 1');
		await canvas.tap();
		const pad = win.getByRole('group', { name: 'Сенсорное управление' });
		for (const viewport of [{ width: 375, height: 667 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
			await page.setViewportSize(viewport);
			await expect(pad).toBeInViewport({ ratio: 1 });
			await expect(pad.getByRole('button')).toHaveCount(7);
			const box = (await canvas.boundingBox())!;
			expect((await pad.boundingBox())!.y).toBeGreaterThan(box.y + box.height);
		}
		const right = pad.getByRole('button', { name: 'Вправо' });
		const button = (await right.boundingBox())!;
		const touch = await page.context().newCDPSession(page);
		await touch.send('Input.dispatchTouchEvent', {
			type: 'touchStart', touchPoints: [{ x: button.x + button.width / 2, y: button.y + button.height / 2, id: 1 }],
		});
		await expect(page.locator('#live-status')).toHaveText('Котята: 1 из 3');
		await page.keyboard.press('p');
		await expect(pad).toBeHidden();
		await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await canvas.tap();
		await expect(right).not.toHaveAttribute('data-held', '');
		await pad.getByRole('button', { name: 'Рывок' }).tap();
		await expect(page.locator('#live-status')).toHaveText('Рывок!');
	});

	test('selects a mission, dashes with a second finger and rescues a kitten in fullscreen', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'Поход за хлебом', exact: true }).tap();
		const win = page.locator('#win-breadrun');
		const canvas = win.locator('.bread-canvas');
		const status = win.locator('[data-game-status]');
		await expect(status).toContainText('Уровень 1');
		await win.getByRole('button', { name: 'На весь экран' }).tap();
		await expect(win.locator('.bread-stage:fullscreen')).toBeVisible();
		const box = (await canvas.boundingBox())!;
		const at = (x: number, y: number) => ({ x: box.x + x * box.width / 768, y: box.y + y * box.height / 480 });
		const tap = async (x: number, y: number) => {
			const point = at(x, y);
			await page.touchscreen.tap(point.x, point.y);
		};
		await tap(630, 320);
		await expect(status).toContainText('Уровень 3');
		await tap(132, 320);
		await expect(status).toContainText('Уровень 1');
		await tap(384, 434);
		await expect(canvas).toHaveAttribute('data-playing', '');
		const touch = await page.context().newCDPSession(page);
		const kitten = { ...at(600, 398), id: 1 };
		await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [kitten] });
		await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [kitten, { ...at(84, 356), id: 2 }] });
		await expect(page.locator('#live-status')).toHaveText('Рывок!');
		await expect(page.locator('#live-status')).toHaveText('Котята: 1 из 3');
		await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await win.getByRole('button', { name: 'Пауза (P)' }).tap();
		await expect(status).toContainText('Пауза');
		await win.getByRole('button', { name: 'Выйти из полноэкранного режима' }).tap();
		await expect(win.locator('.bread-stage:fullscreen')).toHaveCount(0);
	});
});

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
	await page.clock.setFixedTime(new Date(2026, 11, 26, 12, 0, 0));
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

test('New Year decorations default to off outside December 15 through January 15 and honor explicit toggle', async ({ page }) => {
	const audit = await watchSiteCSP(page);
	await page.clock.setFixedTime(new Date(2026, 6, 1, 12, 0, 0));
	await page.goto('/');

	await expect(page.locator('html')).toHaveAttribute('data-holiday', 'off');
	await expect(page.locator('#tray-holiday-btn')).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('#ny-scene')).toBeHidden();
	await expect(page.locator('#snow-canvas')).toBeHidden();

	await page.getByRole('button', { name: 'Тетрадь LeetCode', exact: true }).click();
	const frame = page.frameLocator('#win-leetcode iframe');
	await expect(frame.getByRole('heading', { name: 'Тетрадь LeetCode', exact: true })).toBeVisible();
	await expect(frame.locator('html')).toHaveAttribute('data-holiday', 'off');
	await expect(frame.locator('.login-garland')).toHaveCount(1);
	await expect(frame.locator('.login-garland')).toBeHidden();

	await page.locator('#tray-holiday-btn').click();
	await expect(page.locator('html')).toHaveAttribute('data-holiday', 'on');
	await expect(page.locator('#tray-holiday-btn')).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('#ny-scene')).toBeVisible();
	await expect(frame.locator('.login-garland')).toBeVisible();

	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-holiday', 'on');
	await expect(page.locator('#ny-scene')).toBeVisible();

	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});

test('handles Solitaire blur drag cleanup, SkiFree/BreadRun maximized aspect ratios, and BreadRun level reset', async ({ page }) => {
	const audit = await watchSiteCSP(page);
	await page.goto('/');

	// 1. Solitaire drag cleanup on window blur keeps .app-iframe clickable.
	await page.getByRole('button', { name: 'Word Ladder', exact: true }).click();
	const wordLadderWin = page.locator('#win-wordladder');
	await expect(wordLadderWin).toHaveAttribute('data-open', 'true');
	const wordLadderFrame = page.frameLocator('#win-wordladder iframe');
	await expect(wordLadderFrame.getByRole('button', { name: 'Короткий набор', exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'Косынка', exact: true }).click();
	const solWin = page.locator('#win-solitaire');
	await expect(solWin).toHaveAttribute('data-open', 'true');
	const faceUpCard = solWin.locator('.sol-card[data-face="up"]').first();
	await expect(faceUpCard).toBeVisible();
	const cardBox = await faceUpCard.boundingBox();
	expect(cardBox).not.toBeNull();
	if (!cardBox) return;

	await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2);
	await page.mouse.down();
	await page.mouse.move(cardBox.x + cardBox.width / 2 + 24, cardBox.y + cardBox.height / 2 + 24, { steps: 3 });
	await expect(page.locator('body')).toHaveAttribute('data-dragging', 'true');
	await expect(page.locator('.sol-drag-ghost')).toHaveCount(1);
	await expect(wordLadderWin.locator('.app-iframe')).toHaveCSS('pointer-events', 'none');

	await page.evaluate(() => window.dispatchEvent(new Event('blur')));
	await expect(page.locator('body')).not.toHaveAttribute('data-dragging', 'true');
	await expect(page.locator('.sol-drag-ghost')).toHaveCount(0);
	await expect(wordLadderWin.locator('.app-iframe')).not.toHaveCSS('pointer-events', 'none');
	await page.mouse.up();

	await solWin.locator('button[data-win-action="close"]').click();
	await wordLadderFrame.getByRole('button', { name: 'Короткий набор', exact: true }).click();
	await wordLadderFrame.getByRole('button', { name: '▶ Запустить BFS', exact: true }).click();
	await expect(wordLadderFrame.locator('#resultBox .path-step')).toHaveText(['hit', 'hot', 'dot', 'dog', 'cog']);
	expect(await audit.violations('#win-wordladder iframe')).toEqual([]);
	await wordLadderWin.locator('button[data-win-action="close"]').click();

	// 2. Maximizing SkiFree and BreadRun preserves canvas aspect ratio without letterbox mismatch.
	const assertMaximizedCanvasAspect = async (iconName: string, winId: string, stageSel: string, canvasSel: string, aspectW: number, aspectH: number) => {
		await page.getByRole('button', { name: iconName, exact: true }).click();
		const win = page.locator(`#${winId}`);
		await expect(win).toHaveAttribute('data-open', 'true');
		await expect(win.locator(canvasSel)).toBeVisible();
		await win.locator('button[data-win-action="maximize"]').click();
		await expect(win).toHaveAttribute('data-maximized', 'true');

		const stageBox = await win.locator(stageSel).boundingBox();
		const canvasBox = await win.locator(canvasSel).boundingBox();
		expect(stageBox).not.toBeNull();
		expect(canvasBox).not.toBeNull();
		if (!stageBox || !canvasBox) return win;

		expect(canvasBox.width).toBeGreaterThan(0);
		expect(canvasBox.height).toBeGreaterThan(0);
		expect(canvasBox.width).toBeLessThanOrEqual(stageBox.width + 2);
		expect(canvasBox.height).toBeLessThanOrEqual(stageBox.height + 2);
		expect(Math.abs(canvasBox.height - (canvasBox.width * aspectH) / aspectW)).toBeLessThanOrEqual(2);
		expect(Math.abs(canvasBox.width - (canvasBox.height * aspectW) / aspectH)).toBeLessThanOrEqual(2);
		const fillsAxis =
			Math.abs(canvasBox.width - stageBox.width) <= 2 ||
			Math.abs(canvasBox.height - stageBox.height) <= 2;
		expect(fillsAxis).toBe(true);
		return win;
	};

	const skiWin = await assertMaximizedCanvasAspect('SkiFree', 'win-skifree', '.ski-stage', '.ski-canvas', 560, 420);
	await skiWin.locator('button[data-win-action="close"]').click();

	const breadWin = await assertMaximizedCanvasAspect('Поход за хлебом', 'win-breadrun', '.bread-stage', '.bread-canvas', 2304, 1440);
	const breadCanvas = breadWin.locator('.bread-canvas');
	await expect(breadCanvas).toHaveAttribute('width', '2304');
	await expect(breadCanvas).toHaveAttribute('height', '1440');
	const atlas = await breadWin.evaluate(async win => {
		const image = new Image();
		image.src = win.dataset.winterArt!;
		await image.decode();
		return { width: image.naturalWidth, height: image.naturalHeight };
	});
	expect(atlas).toEqual({ width: 4096, height: 3840 });

	// 3. The toolbar returns to the first route after a run starts.
	const breadStatus = breadWin.locator('[data-game-status]');
	await expect(breadStatus).toContainText('Уровень 1 (ДВОР)');
	await breadCanvas.click();
	await expect(breadStatus).toContainText(/Ур\.1 · Папа ХП:/);

	await breadWin.getByRole('button', { name: 'Новая игра', exact: true }).click();
	await expect(breadStatus).toContainText('Уровень 1 (ДВОР)');
	await page.keyboard.press('Digit2');
	await expect(breadStatus).toContainText('Уровень 2 (МЕТРО)');
	await page.keyboard.press('Digit3');
	await expect(breadStatus).toContainText('Уровень 3 (ХЛЕБЗАВОД)');
	await page.keyboard.press('Digit1');
	await expect(breadStatus).toContainText('Уровень 1 (ДВОР)');
	await page.keyboard.press('Digit2');
	await page.keyboard.press('Enter');
	await expect(breadStatus).toContainText(/Ур\.2 · Папа ХП:/);
	await page.keyboard.press('p');
	await expect(breadStatus).toContainText('Пауза');
	await breadCanvas.click();
	await expect(breadStatus).toContainText(/Ур\.2 · Папа ХП:/);
	await breadWin.getByRole('button', { name: 'На весь экран' }).click();
	await expect(page.locator('.bread-stage:fullscreen')).toBeVisible();
	await page.evaluate(() => document.exitFullscreen());
	await expect(breadCanvas).toBeVisible();
	await breadWin.locator('button[data-win-action="close"]').click();

	audit.assertHeaders();
	expect(audit.pageErrors).toEqual([]);
	expect(await audit.violations()).toEqual([]);
});
