import { test, expect, signIn } from './fixtures';

test('logout blocks browser history', async ({ page, notebook }) => {
	await expect(page.getByRole('heading', { name: notebook.problem.title, exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Выйти' }).click();
	await expect(page.getByLabel('Пароль')).toBeVisible();
	await page.goBack();
	await expect(page.getByLabel('Пароль')).toBeVisible();
	await expect(page.getByLabel('Основная идея', { exact: true })).toHaveCount(0);
});

test('reads the signed-in user from the page without a session request', async ({ page }) => {
	await signIn(page);
	const requests: string[] = [];
	page.on('request', request => { if (request.method() === 'GET' && new URL(request.url()).pathname === '/leetcode/api/session') requests.push(request.url()); });
	await page.goto('/leetcode/problems');
	await expect(page.getByText('student-test', { exact: true })).toBeVisible();
	expect(requests).toEqual([]);
});

const returns = [
	{ name: 'returns to the requested page and query after sign-in', path: '/leetcode/problems?due=2026-10-07', url: '/leetcode/problems?due=2026-10-07' },
	{ name: 'stays on the notebook origin for a return URL on another origin', path: `/leetcode/login?return=${encodeURIComponent('https://example.com/leetcode/problems')}`, url: '/leetcode/problems' },
	{ name: 'stays on the notebook origin for a protocol-relative return URL', path: `/leetcode/login?return=${encodeURIComponent('//example.com/leetcode/problems')}`, url: '/leetcode/problems' },
	{ name: 'ignores a return path outside the notebook pages', path: '/leetcode/missing', url: '/leetcode' },
];
for (const row of returns) {
	test(row.name, async ({ page }) => {
		await page.goto(row.path);
		await page.getByLabel('Имя пользователя').fill('student-test');
		await page.getByLabel('Пароль').fill('student-test-password-01');
		await page.getByRole('button', { name: 'Войти', exact: true }).click();
		await expect(page).toHaveURL(row.url);
	});
}

test('public site and SPA bundle asset are open with immutable caching', async ({ request }) => {
	const home = await request.get('/');
	expect(home.status()).toBe(200);
	expect(home.headers()['x-frame-options']).toBe('DENY');
	const html = await home.text();
	const marker = 'src="/assets/';
	const start = html.indexOf(marker);
	expect(start).toBeGreaterThan(-1);
	const end = html.indexOf('"', start + 5);
	const scriptPath = html.slice(start + 5, end);
	const asset = await request.get(scriptPath);
	expect(asset.status()).toBe(200);
	expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
});

const aliases = [
	{ name: 'notebook slash', path: '/leetcode/' },
	{ name: 'notebook index', path: '/leetcode/index.html' },
	{ name: 'root HTML alias', path: '/leetcode.html' },
	{ name: 'library HTML alias', path: '/leetcode/problems.html' },
];
for (const { name, path } of aliases) {
	test(`${name} requires login with real assets`, async ({ request }) => {
		const response = await request.get(path, { maxRedirects: 0 });
		expect(response.status()).toBe(302);
		expect(response.headers().location).toMatch(/^\/leetcode\/login/);
		expect(response.headers()['cache-control']).toBe('private, no-store');
	});
}

test.describe('blocked notebook link', () => {
	test.beforeEach(async ({ page, notebook }) => {
		await page.route(`**/attempts/${notebook.attempt.id}`, route => route.request().method() === 'PUT' ? route.abort() : route.continue());
		await page.getByLabel('Основная идея', { exact: true }).fill('Unsaved explanation');
		await expect(page.getByRole('button', { name: 'Повторить сохранение' })).toBeVisible();
		page.once('dialog', dialog => dialog.accept());
		await page.reload();
		await expect(page.getByRole('region', { name: 'Копия для восстановления' })).toBeVisible();
	});

	test('leaves a blocked notebook when the discard is accepted', async ({ page, notebook }) => {
		const question = new Promise<string>(resolve => page.once('dialog', dialog => { resolve(dialog.message()); void dialog.accept(); }));
		await page.getByRole('link', { name: 'Задачи', exact: true }).click();
		expect(await question).toBe('Удалить несохранённую работу и уйти с этой страницы?');
		await expect(page.getByRole('heading', { name: 'Задачи', exact: true })).toBeVisible();
		expect(await page.evaluate(id => sessionStorage.getItem(`leetcode:draft:student-test:${id}`), notebook.problem.id)).toBeNull();
	});

	test('stays on a blocked notebook when the discard is dismissed', async ({ page }) => {
		const question = new Promise<string>(resolve => page.once('dialog', dialog => { resolve(dialog.message()); void dialog.dismiss(); }));
		await page.getByRole('link', { name: 'Задачи', exact: true }).click();
		expect(await question).toBe('Удалить несохранённую работу и уйти с этой страницы?');
		await page.getByRole('button', { name: 'Восстановить несохранённую работу' }).click();
		await expect(page.getByLabel('Основная идея', { exact: true })).toHaveValue('Unsaved explanation');
	});
});
