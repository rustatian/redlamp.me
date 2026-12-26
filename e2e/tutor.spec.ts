import { test, expect, signIn, addMessages } from './fixtures';
import type { Page, Route } from '@playwright/test';
import type { TutorEvent } from '../shared/leetcode';

const setPath = '/leetcode/sets/permutations-and-combinations', chapterPath = `${setPath}/2`;
const sse = (...events: TutorEvent[]) => events.map(event => `data: ${JSON.stringify(event)}\n\n`).join('');
const fence = (diagram: object) => `\`\`\`diagram\n${JSON.stringify(diagram)}\n\`\`\``;
const answer = [
	'Here is the search tree.',
	fence({ type: 'tree', title: 'Choose 2 of [1,2,3]', root: { label: '[]', hl: true, children: [{ label: '[1]', hl: true, children: [{ label: '[1,2]', kind: 'answer' }, { label: '[1,3]', kind: 'answer' }] }, { label: '[2]', children: [{ label: '[2,3]', kind: 'answer' }] }, { label: '[3]', kind: 'pruned', note: 'too few' }] } }),
	fence({ type: 'array', cells: [2, 7, 11, 15], pointers: { i: 0, j: 3 }, hl: [0, 3] }),
	fence({ type: 'grid', cells: [[1, 0], [0, 1]], rows: ['r0', 'r1'], cols: ['c0', 'c1'], hl: [[1, 1]] }),
	'<img src=x onerror=alert(1)>',
].join('\n\n');
// The POST goes to this handler. The GET goes to the server.
const onSend = (page: Page, handler: (route: Route) => Promise<void>) => page.route(url => url.pathname === '/leetcode/api/tutor/messages', route => route.request().method() === 'POST' ? handler(route) : route.fallback());
const messages = (page: Page) => page.getByRole('dialog', { name: 'ИИ-репетитор' }).getByRole('list', { name: 'Сообщения' }).locator(':scope > li');

test('streams an answer, then shows the stored turn', async ({ page, notebook, db }) => {
	let body: unknown, sent = false, release!: () => void;
	const held = new Promise<void>(resolve => { release = resolve; });
	await page.route(url => url.pathname === '/leetcode/api/tutor/messages', async route => {
		if (route.request().method() !== 'POST') { if (sent) await held; return route.fallback(); }
		body = route.request().postDataJSON(); sent = true;
		await addMessages(db, 'problem', notebook.problem.id, [{ author: 'student', body: 'Where do I start?' }, { author: 'assistant', body: 'Look at the smallest input.' }]);
		await route.fulfill({ contentType: 'text/event-stream', body: sse({ delta: 'Look at the ' }, { delta: 'smallest input.' }, { done: true }) });
	});
	const trigger = page.getByRole('button', { name: 'Спросить ИИ', exact: true });
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await trigger.click();
	const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' }), input = panel.getByRole('textbox', { name: 'Сообщение' });
	await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	await expect(input).toBeFocused();
	await expect(panel.getByText('Спросите об этой странице. Репетитор даёт подсказки, а не полные решения.', { exact: true })).toBeVisible();
	await expect(panel.getByText('Отвечает Gemini от Google. Родитель не может читать этот чат.', { exact: true })).toBeVisible();
	await input.fill('Where do I start?');
	await panel.getByRole('button', { name: 'Отправить', exact: true }).click();
	await expect(panel.locator('[aria-busy="true"]')).toContainText('Look at the smallest input.');
	await expect(panel.getByRole('status')).toHaveText('Репетитор пишет.');
	release();
	await expect(messages(page)).toHaveCount(2);
	await expect(messages(page).nth(0)).toContainText('Вы');
	await expect(messages(page).nth(0)).toContainText('Where do I start?');
	await expect(messages(page).nth(1)).toContainText('Репетитор');
	await expect(messages(page).nth(1)).toContainText('Look at the smallest input.');
	await expect(panel.locator('[aria-busy]')).toHaveCount(0);
	await expect(panel.getByRole('status')).toHaveText('Репетитор ответил.');
	await expect(input).toHaveValue('');
	await expect(input).toBeFocused();
	expect(body).toEqual({ kind: 'problem', id: notebook.problem.id, message: 'Where do I start?', quote: null });
});

const flushes = [
	{ name: 'saves the draft before a send', saveStatus: 0, idea: 'Use a hash map.', draftErrors: 0 },
	{ name: 'sends when the draft save fails', saveStatus: 500, idea: '', draftErrors: 1 },
];
for (const row of flushes) {
	test(row.name, async ({ page, notebook, db }) => {
		let idea: string | undefined;
		if (row.saveStatus) await page.route(`**/attempts/${notebook.attempt.id}`, route => route.request().method() === 'PUT' ? route.fulfill({ status: row.saveStatus }) : route.fallback());
		await onSend(page, async route => {
			idea = JSON.parse((await db.query<{ document: string }>('SELECT document FROM attempts WHERE id=$1', [notebook.attempt.id])).rows[0].document).approaches[0].idea;
			await route.fulfill({ contentType: 'text/event-stream', body: sse({ done: true }) });
		});
		await page.getByLabel('Основная идея', { exact: true }).fill('Use a hash map.');
		await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
		const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' });
		await panel.getByRole('textbox', { name: 'Сообщение' }).fill('Is this idea correct?');
		await panel.getByRole('textbox', { name: 'Сообщение' }).press('Control+Enter');
		await expect(panel.getByRole('status')).toHaveText('Репетитор ответил.');
		expect(idea).toBe(row.idea);
		await expect(page.getByRole('alert').filter({ hasText: 'Запрос не выполнен. Попробуйте снова.' })).toHaveCount(row.draftErrors);
	});
}

test('evaluates the saved code with the evaluate flag', async ({ page, notebook, db }) => {
	let body: unknown, code: string | undefined;
	await onSend(page, async route => {
		body = route.request().postDataJSON();
		code = JSON.parse((await db.query<{ document: string }>('SELECT document FROM attempts WHERE id=$1', [notebook.attempt.id])).rows[0].document).approaches[0].code;
		await addMessages(db, 'problem', notebook.problem.id, [{ author: 'student', body: 'Оцените моё решение.' }, { author: 'assistant', body: 'Оценка: 2/10.' }]);
		await route.fulfill({ contentType: 'text/event-stream', body: sse({ delta: 'Оценка: 2/10.' }, { done: true }) });
	});
	const evaluate = page.getByRole('button', { name: 'Оценить решение с ИИ', exact: true });
	await expect(evaluate).toHaveCount(0);
	await page.getByLabel('Код решения', { exact: true }).fill('print(1)\n');
	await evaluate.click();
	await expect(page.getByRole('dialog', { name: 'ИИ-репетитор' }).getByRole('status')).toHaveText('Репетитор ответил.');
	await expect(messages(page).nth(1)).toContainText('Оценка: 2/10.');
	expect(body).toEqual({ kind: 'problem', id: notebook.problem.id, message: 'Оцените моё решение.', quote: null, evaluate: true });
	expect(code).toBe('print(1)\n');
});

// The answer of the tutor is a stream that the test writes with the returned function.
async function heldAnswer(page: Page) {
	await page.addInitScript(() => {
		const fetch = window.fetch, encoder = new TextEncoder();
		let stream!: ReadableStreamDefaultController<Uint8Array>;
		const body = new ReadableStream<Uint8Array>({ start(controller) { stream = controller; } });
		Object.assign(window, {
			send: (text: string) => stream.enqueue(encoder.encode(text)),
			fetch: (input: RequestInfo | URL, init?: RequestInit) => input === '/leetcode/api/tutor/messages' && init?.method === 'POST' ? Promise.resolve(new Response(body, { headers: { 'Content-Type': 'text/event-stream' } })) : fetch(input, init),
		});
	});
	return (text: string) => page.evaluate(text => (window as unknown as { send(text: string): void }).send(text), text);
}

test('shows each part of the answer as it arrives', async ({ page, notebook }) => {
	const send = await heldAnswer(page);
	await page.goto(`/leetcode/problems/${notebook.problem.id}`);
	await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
	const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' }), busy = panel.locator('[aria-busy="true"]');
	await panel.getByRole('textbox', { name: 'Сообщение' }).fill('Where do I start?');
	await panel.getByRole('button', { name: 'Отправить', exact: true }).click();
	// The second read ends inside a frame and inside a diagram fence.
	await send(sse({ delta: 'Look at the ' }) + 'data: {"del');
	await expect(busy).toContainText('Look at the');
	await send(`ta":${JSON.stringify('smallest input.\n\n```diagram\n{"type":')}}\n\n`);
	await expect(busy).toContainText('Look at the smallest input.');
	await expect(busy).toContainText('Рисуем диаграмму...');
	await send(sse({ done: true }));
	await expect(panel.getByRole('status')).toHaveText('Репетитор ответил.');
});

test('shows that the tutor thinks while the answer has no text', async ({ page, notebook }) => {
	const send = await heldAnswer(page);
	await page.goto(`/leetcode/problems/${notebook.problem.id}`);
	await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
	const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' }), input = panel.getByRole('textbox', { name: 'Сообщение' }), busy = panel.locator('[aria-busy="true"]'), thinking = busy.getByText('Репетитор думает.', { exact: true });
	await input.fill('Where do I start?');
	await panel.getByRole('button', { name: 'Отправить', exact: true }).click();
	await expect(busy).toBeVisible();
	await expect(input).toHaveValue('');
	await expect(thinking).toHaveCount(0);
	await send(sse({ thinking: true }));
	await expect(thinking).toBeVisible();
	await send(sse({ delta: 'Look at the smallest input.' }));
	await expect(busy).toContainText('Look at the smallest input.');
	await expect(thinking).toHaveCount(0);
	await send(sse({ done: true }));
	await expect(panel.getByRole('status')).toHaveText('Репетитор ответил.');
});

test('keeps the scroll position of the chat while the tutor thinks', async ({ page, notebook, db }) => {
	await addMessages(db, 'problem', notebook.problem.id, Array.from({ length: 30 }, (_, i) => ({ author: 'student' as const, body: `Message ${i + 1}` })));
	const send = await heldAnswer(page);
	await page.goto(`/leetcode/problems/${notebook.problem.id}`);
	await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
	const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' }), log = panel.locator('.tutor-log');
	const top = () => log.evaluate(element => element.scrollTop), below = () => log.evaluate(element => element.scrollHeight - element.clientHeight - element.scrollTop);
	await expect(messages(page)).toHaveCount(30);
	await panel.getByRole('textbox', { name: 'Сообщение' }).fill('Where do I start?');
	await panel.getByRole('button', { name: 'Отправить', exact: true }).click();
	await send(sse({ thinking: true }));
	await expect(panel.getByText('Репетитор думает.', { exact: true })).toBeVisible();
	// The log is taller than the panel, and the page scrolled it to the last message.
	await expect.poll(top).toBeGreaterThan(0);
	await log.evaluate(element => element.scrollTo({ top: 0 }));
	await send(sse({ thinking: true }));
	// React renders the event before the second animation frame.
	await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
	expect(await top()).toBe(0);
	await send(sse({ delta: 'Look at the smallest input.' }));
	await expect.poll(below).toBeLessThan(1);
	await send(sse({ done: true }));
	await expect(panel.getByRole('status')).toHaveText('Репетитор ответил.');
});

test('draws three diagrams and keeps HTML as text', async ({ page, notebook, db }) => {
	const alerts: string[] = [];
	await page.addInitScript(() => { Object.assign(window, { violations: 0 }); document.addEventListener('securitypolicyviolation', () => { Object.assign(window, { violations: (window as unknown as { violations: number }).violations + 1 }); }); });
	page.on('dialog', dialog => { alerts.push(dialog.message()); void dialog.dismiss(); });
	await page.reload();
	await onSend(page, async route => {
		await addMessages(db, 'problem', notebook.problem.id, [{ author: 'student', body: 'Draw it.' }, { author: 'assistant', body: answer }]);
		await route.fulfill({ contentType: 'text/event-stream', body: sse(...answer.match(/[\s\S]{1,40}/g)!.map(delta => ({ delta })), { done: true }) });
	});
	await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
	const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' });
	await panel.getByRole('textbox', { name: 'Сообщение' }).fill('Draw it.');
	await panel.getByRole('button', { name: 'Отправить', exact: true }).click();
	await expect(panel.getByRole('status')).toHaveText('Репетитор ответил.');
	await expect(panel.locator('figure svg')).toHaveCount(3);
	await expect(panel.getByRole('img', { name: 'Tree: 7 узлов. Выделено: [], [1]. Ответы: [1,2], [1,3], [2,3]. Отсечено: [3].', exact: true })).toBeVisible();
	await expect(panel.getByRole('img', { name: 'Array: 2, 7, 11, 15. Указатели: i на 0, j на 3. Выделено: 2 на 0, 15 на 3.', exact: true })).toBeVisible();
	await expect(panel.getByRole('img', { name: 'Grid: 2 строки и 2 столбца. Выделено: строка 2 столбец 2.', exact: true })).toBeVisible();
	await expect(panel.locator('.answer img')).toHaveCount(0);
	await expect(panel.getByText('<img src=x onerror=alert(1)>', { exact: true })).toBeVisible();
	expect(await page.evaluate(() => (window as unknown as { violations: number }).violations)).toBe(0);
	expect(alerts).toEqual([]);
});

const failures = [
	{ name: 'keeps the text after an error event', status: 200, contentType: 'text/event-stream', body: sse({ delta: 'Look' }, { error: { code: 'ai_usage_limit', message: 'Лимит запросов к ИИ-репетитору исчерпан. Попробуйте позже.' } }), alert: 'Лимит запросов к ИИ-репетитору исчерпан. Попробуйте позже.' },
	{ name: 'keeps the text after a JSON error before the stream', status: 503, contentType: 'application/json', body: JSON.stringify({ error: { code: 'setup_required', message: 'ИИ-репетитор не настроен. Попросите родителя проверить настройки доступа.' } }), alert: 'ИИ-репетитор не настроен. Попросите родителя проверить настройки доступа.' },
	{ name: 'keeps the text after a stream that ends with no done event', status: 200, contentType: 'text/event-stream', body: sse({ delta: 'Look' }), alert: 'Ответ прервался. Отправьте сообщение ещё раз.' },
];
for (const row of failures) {
	test(row.name, async ({ page, notebook }) => {
		await onSend(page, route => route.fulfill({ status: row.status, contentType: row.contentType, body: row.body }));
		await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
		const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' }), input = panel.getByRole('textbox', { name: 'Сообщение' });
		await expect(panel.getByText(notebook.problem.title, { exact: true })).toBeVisible();
		await input.fill('Where do I start?');
		await panel.getByRole('button', { name: 'Отправить', exact: true }).click();
		await expect(panel.getByRole('alert')).toHaveText(row.alert);
		await expect(input).toHaveValue('Where do I start?');
		await expect(panel.locator('[aria-busy]')).toHaveCount(0);
		await expect(panel.getByRole('status')).toHaveText('');
	});
}

const escapes = [
	{ name: 'Escape closes the docked panel and returns focus to the trigger', width: 1440, modal: false },
	{ name: 'Escape closes the modal panel and returns focus to the trigger', width: 1024, modal: true },
];
for (const row of escapes) {
	test(row.name, async ({ page }) => {
		await page.setViewportSize({ width: row.width, height: 900 });
		await signIn(page);
		await page.goto(setPath);
		const trigger = page.getByRole('button', { name: 'Спросить ИИ', exact: true }), panel = page.getByRole('dialog', { name: 'ИИ-репетитор' });
		await trigger.click();
		await expect(panel.getByRole('textbox', { name: 'Сообщение' })).toBeFocused();
		expect(await panel.evaluate(element => element.matches(':modal'))).toBe(row.modal);
		await page.keyboard.press('Escape');
		await expect(panel).toBeHidden();
		await expect(trigger).toBeFocused();
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	});
}

test('docks the panel beside the chapter at desktop width and keeps it open after a reload', async ({ page }) => {
	await signIn(page);
	await page.goto(chapterPath);
	await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
	const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' });
	await expect(panel).toBeVisible();
	await expect(page.locator('.app')).toHaveCSS('margin-right', '420px');
	expect(await panel.boundingBox()).toEqual({ x: 1020, y: 0, width: 420, height: 1000 });
	await page.mouse.move(600, 300);
	await page.mouse.wheel(0, 400);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
	await page.reload();
	await expect(panel).toBeVisible();
	await expect(page.getByRole('button', { name: 'Спросить ИИ', exact: true })).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: 'К содержимому' })).toBeFocused();
});

test('closes the docked panel when the window becomes narrower', async ({ page }) => {
	await signIn(page);
	await page.goto(setPath);
	const trigger = page.getByRole('button', { name: 'Спросить ИИ', exact: true }), panel = page.getByRole('dialog', { name: 'ИИ-репетитор' });
	await trigger.click();
	await expect(panel).toBeVisible();
	await page.setViewportSize({ width: 1024, height: 1000 });
	await expect(panel).toBeHidden();
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await expect(page.locator('.app')).toHaveCSS('margin-right', '0px');
});

test('loads older messages above the newest page', async ({ page, notebook, db }) => {
	await addMessages(db, 'problem', notebook.problem.id, Array.from({ length: 51 }, (_, i) => ({ author: 'student' as const, body: `Message ${i + 1}` })));
	await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
	const older = page.getByRole('dialog', { name: 'ИИ-репетитор' }).getByRole('button', { name: 'Более ранние сообщения', exact: true });
	await expect(messages(page)).toHaveCount(50);
	await expect(messages(page).first().locator('p')).toHaveText('Message 2');
	await older.click();
	await expect(messages(page)).toHaveCount(51);
	await expect(messages(page).first().locator('p')).toHaveText('Message 1');
	await expect(messages(page).last().locator('p')).toHaveText('Message 51');
	await expect(older).toHaveCount(0);
});

const ai = /^(Спросить ИИ|Оценить решение с ИИ)$/;
const placements = [
	{ name: 'shows no AI button to the parent on the problem page', role: 'parent', path: (problemId: string) => `/leetcode/problems/${problemId}`, heading: 'Two Sum' },
	{ name: 'shows no AI button to the parent on the set page', role: 'parent', path: () => setPath, heading: 'Permutations и Combinations' },
	{ name: 'shows no AI button to the parent on the chapter page', role: 'parent', path: () => chapterPath, heading: 'Глава 2. Backtracking: Subsets, Permutations, Combinations' },
	{ name: 'shows no AI button on Today', role: 'student', path: () => '/leetcode', heading: 'Стройте понимание, задача за задачей.' },
	{ name: 'shows no AI button on the problem list', role: 'student', path: () => '/leetcode/problems', heading: 'Задачи' },
	{ name: 'shows no AI button on the recall page', role: 'student', path: (problemId: string) => `/leetcode/problems/${problemId}/review`, heading: 'Two Sum' },
] as const;
for (const row of placements) {
	test(row.name, async ({ page, notebook }) => {
		const path = row.path(notebook.problem.id);
		if (row.role === 'parent') await signIn(page, 'parent');
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1, name: row.heading, exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: ai })).toHaveCount(0);
	});
}

test('shows no tutor entry in the menu of the parent', async ({ page }) => {
	await signIn(page, 'parent');
	await expect(page.getByRole('navigation', { name: 'Тетрадь' }).getByRole('link')).toHaveText(['Сегодня', 'Задачи', 'Лекции', 'Мясорубка', 'Полено', 'Квиз']);
});

const oldTutorPage = [
	{ name: 'shows the unknown page error to the student at the old tutor address', role: 'student' },
	{ name: 'shows the unknown page error to the parent at the old tutor address', role: 'parent' },
] as const;
for (const row of oldTutorPage) {
	test(row.name, async ({ page }) => {
		await signIn(page, row.role);
		const response = await page.goto('/leetcode/tutor');
		expect(response!.status()).toBe(404);
		expect(await response!.json()).toEqual({ error: { code: 'not_found', message: 'Такой страницы тетради нет.' } });
	});
}

const undo = 'Третий шаг нужен, чтобы вернуть path в то состояние, какое было до выбора. Тогда следующий шаг цикла начинает с чистого места.';
const bridgeLesson = (page: Page, more = '') => page.route('**/leetcode/api/sets/permutations-and-combinations/lesson/2', route => route.fulfill({ json: { html: `<h2>Backtracking</h2><p>Третий шаг нужен, чтобы вернуть <code>path</code> в то состояние, какое было до выбора. Тогда следующий шаг цикла начинает с чистого места.</p>${more}`, figures: [] } }));
const marked = 'Отрывок выделен в уроке.', notFound = 'Этого отрывка нет в тексте урока.';
const lesson = (page: Page) => page.locator('article.lesson');
const explain = (page: Page) => page.getByRole('button', { name: 'Объяснить с ИИ', exact: true });
const highlight = (page: Page) => page.getByRole('status', { name: 'Выделение в уроке' });
const explains = [
	{ name: 'explains a mouse selection with the page button', select: async (page: Page) => {
		const box = (await lesson(page).locator('p', { hasText: 'Третий шаг нужен' }).boundingBox())!;
		await page.mouse.move(box.x + 1, box.y + 4);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width - 1, box.y + box.height - 4, { steps: 5 });
		await page.mouse.up();
		await explain(page).click();
	} },
	{ name: 'explains a selection with Ctrl+Enter', select: async (page: Page) => {
		await lesson(page).locator('p', { hasText: 'Третий шаг нужен' }).selectText();
		await expect(explain(page)).toBeVisible(); // The selectionchange event runs in a later task.
		await page.keyboard.press('Control+Enter');
	} },
	{ name: 'sends one request for a burst of Ctrl+Enter presses', select: async (page: Page) => {
		await lesson(page).locator('p', { hasText: 'Третий шаг нужен' }).selectText();
		await expect(explain(page)).toBeVisible();
		for (let i = 0; i < 3; i++) await page.keyboard.press('Control+Enter');
	} },
];
for (const row of explains) {
	test(row.name, async ({ page, db }) => {
		const bodies: { quote: string }[] = [];
		await signIn(page);
		await bridgeLesson(page);
		await onSend(page, async route => {
			const body = route.request().postDataJSON() as { quote: string };
			bodies.push(body);
			await addMessages(db, 'set', 'permutations-and-combinations', [{ author: 'student', body: 'Объясните эту часть.', quote: body.quote }, { author: 'assistant', body: 'Each call adds one value.' }]);
			await route.fulfill({ contentType: 'text/event-stream', body: sse({ done: true }) });
		});
		await page.goto(chapterPath);
		await lesson(page).locator('p', { hasText: 'Третий шаг нужен' }).scrollIntoViewIfNeeded();
		await row.select(page);
		const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' });
		await expect(panel).toBeVisible();
		await expect(panel.getByRole('status')).toHaveText('Репетитор ответил.');
		await expect(messages(page).nth(0).locator('blockquote')).toHaveText(undo);
		expect(bodies).toEqual([{ kind: 'set', id: 'permutations-and-combinations', message: 'Объясните эту часть.', quote: undo }]);
		await expect(explain(page)).toBeHidden();
	});
}

// A formula in the selection gives its TeX source with its delimiters, as the lesson HTML has it.
const formulaSelections = [
	{ name: 'explains a selection with a formula', html: '<p>Всего \\(C_n^k\\) способов.</p>', samples: 0, select: 'p', quote: 'Всего \\(C_n^k\\) способов.' },
	{ name: 'explains a selection inside a formula', html: '<p>Всего \\(C_n^k\\) способов.</p>', samples: 0, select: '.katex-html', quote: '\\(C_n^k\\)' },
	{ name: 'explains a selection inside a display formula', html: '<p>\\[C_n^k\\]</p>', samples: 0, select: '.katex-html', quote: '\\[C_n^k\\]' },
	{ name: 'separates the table cells of a selection with a formula', html: '<table><tbody><tr><td>\\(n\\)</td><td>10</td></tr><tr><td>k</td><td>3</td></tr></tbody></table>', samples: 0, select: 'table', quote: '\\(n\\) 10 k 3' },
	{ name: 'separates the list items of a selection with a formula', html: '<ul><li>Первый \\(a\\)</li><li>Второй</li></ul>', samples: 0, select: 'ul', quote: 'Первый \\(a\\) Второй' },
	{ name: 'leaves the sample and a closed hint out of a selection with a formula', html: '<p>Код для \\(n\\):</p><pre><code class="language-python">print(1)</code></pre><details><summary>Подсказка 1</summary><p>Секрет подсказки.</p></details>', samples: 1, select: ':scope', quote: 'Код для \\(n\\): print(1) Подсказка 1' },
];
for (const row of formulaSelections) {
	test(row.name, async ({ page }) => {
		const quotes: string[] = [];
		await signIn(page);
		await page.route('**/leetcode/api/sets/permutations-and-combinations/lesson/2', route => route.fulfill({ json: { html: row.html, figures: [] } }));
		await onSend(page, async route => {
			quotes.push((route.request().postDataJSON() as { quote: string }).quote);
			await route.fulfill({ contentType: 'text/event-stream', body: sse({ done: true }) });
		});
		await page.goto(chapterPath);
		await expect(lesson(page).locator('.katex')).toHaveCount(1);
		await expect(lesson(page).locator('.sample')).toHaveCount(row.samples);
		await lesson(page).locator(row.select).selectText();
		await expect(explain(page)).toBeVisible();
		await page.keyboard.press('Control+Enter');
		await expect.poll(() => quotes).toEqual([row.quote]);
	});
}

test('ignores a single click inside a formula', async ({ page }) => {
	await signIn(page);
	await page.route('**/leetcode/api/sets/permutations-and-combinations/lesson/2', route => route.fulfill({ json: { html: '<p>Всего \\(C_n^k\\) способов.</p>', figures: [] } }));
	await page.goto(chapterPath);
	const formula = lesson(page).locator('.katex');
	await expect(formula).toHaveCount(1);
	const selectionChanged = page.evaluate(() => new Promise<void>(resolve => document.addEventListener('selectionchange', () => resolve(), { once: true })));
	await formula.click();
	await selectionChanged;
	await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
	await expect(explain(page)).toBeHidden();
});

test('ignores a selection outside the lesson', async ({ page }) => {
	await signIn(page);
	await bridgeLesson(page);
	await page.goto(chapterPath);
	await lesson(page).locator('p', { hasText: 'Третий шаг нужен' }).selectText();
	await expect(explain(page)).toBeVisible();
	await page.getByRole('heading', { level: 1, name: 'Глава 2. Backtracking: Subsets, Permutations, Combinations' }).selectText();
	await expect(explain(page)).toBeHidden();
});

test('shows no lesson bridge to the parent', async ({ page }) => {
	await signIn(page, 'parent');
	await bridgeLesson(page);
	await page.goto(chapterPath);
	await lesson(page).locator('p', { hasText: 'Третий шаг нужен' }).selectText();
	await expect(page.locator('.lesson-ai')).toHaveCount(0);
});

const highlights = [
	{ name: 'marks a quote with other whitespace and case', from: 'tutor', quotes: ['третий шаг нужен,чтобы вернуть PATH в то состояние, какое было до выбора.'], marks: ['Третий шаг нужен, чтобы вернуть', 'path', 'в то состояние, какое было до выбора.'], status: marked },
	{ name: 'marks the longest quote prefix after a drift', from: 'tutor', quotes: ['Тогда следующий шаг цикла начинает и потом …'], marks: ['Тогда следующий шаг цикла начинает'], status: marked },
	{ name: 'tells that a quote is not in the lesson', from: 'tutor', quotes: ['A heap keeps the smallest item at the root.'], marks: [], status: notFound },
	{ name: 'does not mark hidden lesson text', from: 'tutor', quotes: ['Скрытый текст урока.'], marks: [], status: notFound },
	{ name: 'does not mark the text of a figure', from: 'tutor', quotes: ['Подпись рисунка урока.'], marks: [], status: notFound },
	{ name: 'does not mark the output of a lesson sample', from: 'tutor', quotes: ['Вывод примера урока.'], marks: [], status: notFound },
	{ name: 'does not mark exercise feedback', from: 'tutor', quotes: ['Подсказка проверки ответа.'], marks: [], status: notFound },
	{ name: 'marks the text around a formula of a quote', from: 'tutor', quotes: ['Всего \\(C_n^k\\) способов выбрать k предметов из n предметов.'], marks: ['Всего', 'способов выбрать k предметов из n предметов.'], status: marked },
	{ name: 'marks a quote that starts with a formula', from: 'tutor', quotes: ['\\(C_n^k\\) способов выбрать k предметов из n предметов.'], marks: ['способов выбрать k предметов из n предметов.'], status: marked },
	{ name: 'finds a quote of a display formula and does not mark the formula', from: 'tutor', quotes: ['\\[C_n^k = \\frac{n!}{k!\\,(n-k)!}\\]'], marks: [], status: marked },
	{ name: 'removes the marks of the first quote', from: 'tutor', quotes: ['Третий шаг нужен, чтобы вернуть path в то состояние, какое было до выбора.', 'Тогда следующий шаг цикла начинает'], marks: ['Тогда следующий шаг цикла начинает'], status: marked },
	{ name: 'ignores a highlight message that the page posts', from: 'page', quotes: ['Третий шаг нужен, чтобы вернуть path в то состояние, какое было до выбора.'], marks: [], status: '' },
] as const;
for (const row of highlights) {
	test(row.name, async ({ page, db }) => {
		if (row.from === 'tutor') await addMessages(db, 'set', 'permutations-and-combinations', row.quotes.map(quote => ({ author: 'assistant' as const, body: `\`\`\`lesson\n${quote}\n\`\`\`` })));
		await signIn(page);
		await bridgeLesson(page, '<p>Всего \\(C_n^k\\) способов выбрать k предметов из n предметов.</p><p>\\[C_n^k = \\frac{n!}{k!\\,(n-k)!}\\]</p>');
		await page.goto(chapterPath);
		await expect(page.locator('.lesson-ai')).toHaveCount(1);
		await expect(lesson(page).locator('p', { hasText: 'Третий шаг нужен' })).toBeVisible();
		await expect(lesson(page).locator('.katex')).toHaveCount(2);
		await lesson(page).evaluate(article => article.insertAdjacentHTML('beforeend', '<p hidden>Скрытый текст урока.</p><figure data-figure="test"><p>Подпись рисунка урока.</p></figure><pre><code>x = 1</code><span class="sample"><output>Вывод примера урока.</output></span></pre><div data-exercise="test"><p>Подсказка проверки ответа.</p></div>'));
		if (row.from === 'tutor') await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
		for (const [i, quote] of row.quotes.entries()) {
			if (row.from === 'tutor') await page.getByRole('dialog', { name: 'ИИ-репетитор' }).getByRole('button', { name: 'Показать в уроке', exact: true }).nth(i).click();
			// Listeners run in the order they were added, so the page has handled the message when the promise resolves.
			else await page.evaluate(quote => new Promise(resolve => { addEventListener('message', resolve, { once: true }); postMessage({ type: 'highlight', quote }, '*'); }), quote);
		}
		await expect(highlight(page)).toHaveText(row.status);
		await expect(lesson(page).locator('mark')).toHaveText([...row.marks]);
	});
}

const shows = [
	{ name: 'marks the lesson passage from the docked panel', width: 1440, panelOpen: true },
	{ name: 'closes the modal panel before it marks the lesson passage', width: 1024, panelOpen: false },
];
for (const row of shows) {
	test(row.name, async ({ page, db }) => {
		await addMessages(db, 'set', 'permutations-and-combinations', [{ author: 'student', body: 'What is a circle?' }, { author: 'assistant', body: 'Read this part:\n\n```lesson\nТретий шаг нужен, чтобы вернуть path в то состояние, какое было до выбора.\n```' }]);
		await page.setViewportSize({ width: row.width, height: 900 });
		await signIn(page);
		await bridgeLesson(page);
		await page.goto(chapterPath);
		await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
		const panel = page.getByRole('dialog', { name: 'ИИ-репетитор' });
		await panel.getByRole('button', { name: 'Показать в уроке', exact: true }).click();
		await expect(highlight(page)).toHaveText(marked);
		await expect(lesson(page).locator('mark')).toHaveText(['Третий шаг нужен, чтобы вернуть', 'path', 'в то состояние, какое было до выбора.']);
		await expect(lesson(page).locator('mark').first()).toBeInViewport();
		await expect(panel).toBeVisible({ visible: row.panelOpen });
	});
}

test('renders CSP-safe KaTeX in lesson quotes while keeping unsafe quote macros and AI prose as plain text', async ({ page, db }) => {
	await page.addInitScript(() => {
		Object.assign(window, { violations: 0 });
		document.addEventListener('securitypolicyviolation', () => {
			Object.assign(window, { violations: (window as unknown as { violations: number }).violations + 1 });
		});
	});
	await addMessages(db, 'set', 'permutations-and-combinations', [
		{ author: 'student', body: 'Объясните эту часть.', quote: 'Всего \\(C_n^k\\) способов.' },
		{
			author: 'assistant',
			body: [
				'В ответе формулы остаются текстом: \\(C_n^k\\).',
				'```lesson\nВсего \\(C_n^k\\) способов и небезопасный \\(\\vec{v}\\).\n```',
			].join('\n\n'),
		},
	]);
	await signIn(page);
	await bridgeLesson(page, '<p>Всего \\(C_n^k\\) способов.</p>');
	await page.goto(chapterPath);
	await page.getByRole('button', { name: 'Спросить ИИ', exact: true }).click();
	const studentQuote = messages(page).nth(0).locator('blockquote');
	const assistantBlock = messages(page).nth(1);
	const assistantQuote = assistantBlock.locator('blockquote');

	await expect(studentQuote.locator('.katex')).toHaveCount(1);
	await expect(studentQuote).not.toContainText('\\(C_n^k\\)');
	await expect(assistantQuote.locator('.katex')).toHaveCount(1);
	await expect(assistantQuote).toContainText('\\(\\vec{v}\\)');
	await expect(assistantBlock.locator('.answer > p .katex')).toHaveCount(0);
	await expect(assistantBlock.locator('.answer > p')).toContainText('\\(C_n^k\\)');
	expect(await page.evaluate(() => (window as unknown as { violations: number }).violations)).toBe(0);
});
