import { test, expect, signIn, watchSiteCSP } from './fixtures';

test('Полено sub-tabs navigate between Туры and Топка with Poleno sidebar active', async ({ page }) => {
	test.slow();
	const audit = await watchSiteCSP(page);
	await signIn(page);
	await page.goto('/leetcode/poleno');

	const subnav = page.getByRole('navigation', { name: 'Разделы Полена' });
	await expect(subnav.getByRole('link', { name: 'Туры' })).toHaveAttribute('aria-current', 'page');
	await subnav.getByRole('link', { name: 'Топка' }).click();

	await expect(page).toHaveURL(/\/leetcode\/poleno\/topka$/);
	await expect(page.getByRole('heading', { name: 'Топка', exact: true })).toBeVisible();
	await expect(subnav.getByRole('link', { name: 'Топка' })).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('navigation', { name: 'Тетрадь' }).getByRole('link', { name: 'Полено' })).toHaveAttribute(
		'aria-current',
		'page',
	);

	// Keep 6 sidebar links intact.
	await expect(page.getByRole('navigation', { name: 'Тетрадь' }).getByRole('link')).toHaveCount(6);

	// All five Topka sets appear on /leetcode/poleno/topka.
	await expect(page.getByRole('link', { name: 'Арифметика остатков и комбинаторика' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Префиксы, указатели и Binary Search' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Монотонный Stack, скобки и сжатие матриц' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Жадный выбор, инварианты и конструктивы' })).toBeVisible();

	await page.getByRole('link', { name: 'Теория чисел для олимпиад' }).click();
	await expect(page).toHaveURL(/\/leetcode\/poleno\/topka\/olympiad-number-theory$/);
	await expect(page.getByRole('heading', { name: 'Теория чисел для олимпиад', exact: true })).toBeVisible();

	// Visit all 3 chapters and verify Poleno links, KaTeX math, and runnable sample execution.
	await page.getByRole('link', { name: 'Открыть главу' }).nth(0).click();
	await expect(page).toHaveURL(/\/leetcode\/poleno\/topka\/olympiad-number-theory\/1$/);
	await expect(page.getByRole('heading', { name: /Глава 1\. GCD/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Задачи из Полена' })).toBeVisible();
	await expect(page.locator('a[href="/leetcode/poleno/ro25-2a"]')).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);

	// Run the first runnable Python sample in chapter 1.
	const sample = page.locator('article.lesson pre:has(.sample)').first();
	await sample.getByRole('button', { name: 'Запустить', exact: true }).click();
	await expect(sample.locator('output')).toContainText('sq = (2**53 + 1)**2 | float: False isqrt: True', { timeout: 30_000 });

	// Open a Topka trainer in PracticeWorkspace and verify side-by-side Topka lesson pane and Materials link.
	await page.getByRole('link', { name: /Тренажёр: допиши GCD и разложение на простые/ }).click();
	await expect(page).toHaveURL(/\/leetcode\/problems\//);
	const chapterLinks = page.getByRole('link', { name: /Глава 1\. GCD/ });
	await expect(chapterLinks).toHaveCount(2);
	await expect(chapterLinks.nth(0)).toHaveAttribute('href', '/leetcode/poleno/topka/olympiad-number-theory/1');
	await expect(chapterLinks.nth(1)).toHaveAttribute('href', '/leetcode/poleno/topka/olympiad-number-theory/1');

	// Return to chapter 1, open Topka quiz, and verify back-link returns to chapter 1.
	await chapterLinks.first().click();
	await page.getByRole('link', { name: 'Пройти квиз', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/quiz\/olympiad-number-theory-1$/);
	await expect(page.getByRole('link', { name: 'Закончить', exact: true })).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-number-theory/1',
	);

	// Chapters 2 and 3 render cleanly.
	await page.goto('/leetcode/poleno/topka/olympiad-number-theory/2');
	await expect(page.getByRole('heading', { name: /Глава 2\. Решето Эратосфена/ })).toBeVisible();
	await page.goto('/leetcode/poleno/topka/olympiad-number-theory/3');
	await expect(page.getByRole('heading', { name: /Глава 3\. Функция Эйлера/ })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Перед этой главой' }).getByRole('link')).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-number-theory/1',
	);

	// Verify Set 2 (olympiad-mod-comb) chapters, prerequisites, Poleno links, sample execution, and quiz back-link.
	await page.goto('/leetcode/poleno/topka/olympiad-mod-comb/1');
	await expect(page.getByRole('heading', { name: /Глава 1\. Остатки, Binary Exponentiation/ })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Перед этой главой' }).getByRole('link')).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-number-theory/1',
	);
	await expect(page.locator('a[href="/leetcode/poleno/ro25-1a"]')).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);
	const mcSample = page.locator('article.lesson pre:has(.sample)').first();
	await mcSample.getByRole('button', { name: 'Запустить', exact: true }).click();
	await expect(mcSample.locator('output')).toContainText('pairs: 1', { timeout: 30_000 });
	await page.getByRole('link', { name: 'Пройти квиз', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/quiz\/olympiad-mod-comb-1$/);
	await expect(page.getByRole('link', { name: 'Закончить', exact: true })).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-mod-comb/1',
	);
	await page.goto('/leetcode/poleno/topka/olympiad-mod-comb/2');
	await expect(page.locator('a[href="/leetcode/poleno/ro26-2d"]')).toBeVisible();
	await expect(page.locator('a[href="/leetcode/poleno/ro23-1d"]')).toBeVisible();
	await page.goto('/leetcode/poleno/topka/olympiad-mod-comb/3');
	await expect(page.getByRole('region', { name: 'Перед этой главой' }).getByRole('link')).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-mod-comb/1',
	);
	await expect(page.locator('a[href="/leetcode/poleno/ro26-1d"]')).toBeVisible();

	// Verify Set 3 (olympiad-prefixes-search) chapters, prerequisites, Poleno links, sample execution, and quiz back-link.
	await page.goto('/leetcode/poleno/topka/olympiad-prefixes-search/1');
	await expect(page.getByRole('heading', { name: /Глава 1\. 1D и 2D Prefix Sum/ })).toBeVisible();
	await expect(page.locator('a[href="/leetcode/poleno/ro26-2a"]')).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);
	const opSample = page.locator('article.lesson pre:has(.sample)').first();
	await opSample.getByRole('button', { name: 'Запустить', exact: true }).click();
	await expect(opSample.locator('output')).toContainText('all: 21 sub: 11 col1: 7', { timeout: 30_000 });
	await page.getByRole('link', { name: 'Пройти квиз', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/quiz\/olympiad-prefixes-search-1$/);
	await expect(page.getByRole('link', { name: 'Закончить', exact: true })).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-prefixes-search/1',
	);
	await page.goto('/leetcode/poleno/topka/olympiad-prefixes-search/2');
	await expect(page.locator('a[href="/leetcode/poleno/ro26-1b"]')).toBeVisible();
	await expect(page.locator('a[href="/leetcode/poleno/ro25-1b"]')).toBeVisible();
	await page.goto('/leetcode/poleno/topka/olympiad-prefixes-search/3');
	await expect(page.getByRole('region', { name: 'Перед этой главой' }).getByRole('link')).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-prefixes-search/1',
	);
	await expect(page.locator('a[href="/leetcode/poleno/ro24-2c"]')).toBeVisible();

	// Verify Set 4 (olympiad-stack-matrix) chapters, prerequisites, Poleno links, sample execution, and quiz back-link.
	await page.goto('/leetcode/poleno/topka/olympiad-stack-matrix/1');
	await expect(page.getByRole('heading', { name: /Глава 1\. Монотонный Stack/ })).toBeVisible();
	await expect(page.locator('a[href="/leetcode/poleno/ro24-2b"]')).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);
	const smSample = page.locator('article.lesson pre:has(.sample)').first();
	await smSample.getByRole('button', { name: 'Запустить', exact: true }).click();
	await expect(smSample.locator('output')).toContainText('left: [-1, -1, 1, 1, 3, -1] ok: True', { timeout: 30_000 });
	await page.getByRole('link', { name: 'Пройти квиз', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/quiz\/olympiad-stack-matrix-1$/);
	await expect(page.getByRole('link', { name: 'Закончить', exact: true })).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-stack-matrix/1',
	);
	await page.goto('/leetcode/poleno/topka/olympiad-stack-matrix/2');
	await expect(page.locator('a[href="/leetcode/poleno/ro24-2a"]')).toBeVisible();
	await page.goto('/leetcode/poleno/topka/olympiad-stack-matrix/3');
	await expect(page.getByRole('region', { name: 'Перед этой главой' }).getByRole('link').first()).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-prefixes-search/1',
	);
	await expect(page.locator('a[href="/leetcode/poleno/ro26-2c"]')).toBeVisible();

	// Verify Set 5 (olympiad-greedy-constructive) chapters, prerequisites, Poleno links, sample execution, and quiz back-link.
	await page.goto('/leetcode/poleno/topka/olympiad-greedy-constructive/1');
	await expect(page.getByRole('heading', { name: /Глава 1\. Жадный выбор/ })).toBeVisible();
	await expect(page.locator('a[href="/leetcode/poleno/ro24-1a"]')).toBeVisible();
	await expect(page.locator('.katex')).not.toHaveCount(0);
	const gcSample = page.locator('article.lesson pre:has(.sample)').first();
	await gcSample.getByRole('button', { name: 'Запустить', exact: true }).click();
	await expect(gcSample.locator('output')).toContainText('intervals: 3', { timeout: 30_000 });
	await page.getByRole('link', { name: 'Пройти квиз', exact: true }).click();
	await expect(page).toHaveURL(/\/leetcode\/quiz\/olympiad-greedy-constructive-1$/);
	await expect(page.getByRole('link', { name: 'Закончить', exact: true })).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-greedy-constructive/1',
	);
	await page.goto('/leetcode/poleno/topka/olympiad-greedy-constructive/2');
	await expect(page.getByRole('region', { name: 'Перед этой главой' }).getByRole('link')).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-prefixes-search/1',
	);
	await expect(page.locator('a[href="/leetcode/poleno/ro23-1a"]')).toBeVisible();
	await expect(page.locator('a[href="/leetcode/poleno/ro26-1a"]')).toBeVisible();
	await page.goto('/leetcode/poleno/topka/olympiad-greedy-constructive/3');
	await expect(page.getByRole('region', { name: 'Перед этой главой' }).getByRole('link')).toHaveAttribute(
		'href',
		'/leetcode/poleno/topka/olympiad-greedy-constructive/1',
	);
	await expect(page.locator('a[href="/leetcode/poleno/ro25-2b"]')).toBeVisible();

	// Main /quiz must not list Topka decks.
	await page.goto('/leetcode/quiz');
	await expect(page.getByRole('article')).toHaveCount(53);

	expect(await audit.violations()).toEqual([]);
});
