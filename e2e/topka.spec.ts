import { test, expect, signIn, watchSiteCSP } from './fixtures';

interface TopkaChapterCheck {
	number: number;
	heading?: RegExp;
	prerequisites?: string[];
	polenoTasks: string[];
	sampleOutput?: string;
}

interface TopkaSetCheck {
	slug: string;
	title: string;
	chapters: TopkaChapterCheck[];
}

const topkaSets: TopkaSetCheck[] = [
	{
		slug: 'olympiad-mod-comb',
		title: 'Арифметика остатков и комбинаторика',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Остатки, Binary Exponentiation/,
				prerequisites: ['/leetcode/poleno/topka/olympiad-number-theory/1'],
				polenoTasks: ['ro25-1a'],
				sampleOutput: 'pairs: 1',
			},
			{ number: 2, polenoTasks: ['ro26-2d', 'ro23-1d'] },
			{
				number: 3,
				prerequisites: ['/leetcode/poleno/topka/olympiad-mod-comb/1'],
				polenoTasks: ['ro26-1d'],
			},
		],
	},
	{
		slug: 'olympiad-prefixes-search',
		title: 'Префиксы, указатели и Binary Search',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. 1D и 2D Prefix Sum/,
				polenoTasks: ['ro26-2a'],
				sampleOutput: 'all: 21 sub: 11 col1: 7',
			},
			{ number: 2, polenoTasks: ['ro26-1b', 'ro25-1b'] },
			{
				number: 3,
				prerequisites: ['/leetcode/poleno/topka/olympiad-prefixes-search/1'],
				polenoTasks: ['ro24-2c'],
			},
		],
	},
	{
		slug: 'olympiad-stack-matrix',
		title: 'Монотонный Stack, скобки и сжатие матриц',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Монотонный Stack/,
				polenoTasks: ['ro24-2b'],
				sampleOutput: 'left: [-1, -1, 1, 1, 3, -1] ok: True',
			},
			{ number: 2, polenoTasks: ['ro24-2a'] },
			{
				number: 3,
				prerequisites: [
					'/leetcode/poleno/topka/olympiad-prefixes-search/1',
					'/leetcode/poleno/topka/olympiad-stack-matrix/1',
				],
				polenoTasks: ['ro26-2c'],
			},
		],
	},
	{
		slug: 'olympiad-greedy-constructive',
		title: 'Жадный выбор, инварианты и конструктивы',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Жадный выбор/,
				polenoTasks: ['ro24-1a'],
				sampleOutput: 'intervals: 3',
			},
			{
				number: 2,
				prerequisites: ['/leetcode/poleno/topka/olympiad-prefixes-search/1'],
				polenoTasks: ['ro23-1a', 'ro26-1a'],
			},
			{
				number: 3,
				prerequisites: ['/leetcode/poleno/topka/olympiad-greedy-constructive/1'],
				polenoTasks: ['ro25-2b'],
			},
		],
	},
	{
		slug: 'olympiad-strings-hashing',
		title: 'Строки: Rolling Hash, Trie и периоды',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Полиномиальный Rolling Hash/,
				prerequisites: [
					'/leetcode/poleno/topka/olympiad-mod-comb/1',
					'/leetcode/poleno/topka/olympiad-prefixes-search/1',
				],
				polenoTasks: [],
				sampleOutput: 'aba eq: True ab vs ba: False',
			},
			{
				number: 2,
				prerequisites: ['/leetcode/poleno/topka/olympiad-mod-comb/1'],
				polenoTasks: ['ro26-1c'],
			},
			{
				number: 3,
				prerequisites: [
					'/leetcode/poleno/topka/olympiad-prefixes-search/2',
					'/leetcode/poleno/topka/olympiad-strings-hashing/1',
				],
				polenoTasks: ['ro25-1c'],
			},
		],
	},
	{
		slug: 'olympiad-graphs-dsu',
		title: 'Graph: неявный BFS, Union Find и Kruskal',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Итеративный BFS, DFS/,
				prerequisites: ['/leetcode/poleno/topka/olympiad-number-theory/2'],
				polenoTasks: ['ro23-1c'],
				sampleOutput: 'path: [0, 1, 3, 4]',
			},
			{
				number: 2,
				prerequisites: ['/leetcode/poleno/topka/olympiad-mod-comb/3'],
				polenoTasks: ['ro26-1d'],
			},
			{
				number: 3,
				prerequisites: [
					'/leetcode/poleno/topka/olympiad-greedy-constructive/1',
					'/leetcode/poleno/topka/olympiad-graphs-dsu/1',
				],
				polenoTasks: ['ro26-2b'],
			},
		],
	},
	{
		slug: 'olympiad-trees',
		title: 'Tree: Subtree DP, Euler Tour, LCA и Centroid Decomposition',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Итеративный обход Tree/,
				prerequisites: ['/leetcode/poleno/topka/olympiad-graphs-dsu/1'],
				polenoTasks: ['ro24-1b'],
				sampleOutput: 'sub: [5, 3, 1, 1, 1] depth: [0, 1, 1, 2, 2]',
			},
			{
				number: 2,
				prerequisites: ['/leetcode/poleno/topka/olympiad-prefixes-search/1'],
				polenoTasks: ['ro25-2c'],
			},
			{
				number: 3,
				prerequisites: [
					'/leetcode/poleno/topka/olympiad-trees/1',
					'/leetcode/poleno/topka/olympiad-prefixes-search/1',
				],
				polenoTasks: ['ro25-1d'],
			},
		],
	},
	{
		slug: 'olympiad-range-bits',
		title: 'Битовые трюки, Segment Tree и Lazy Propagation',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Побитовые операции/,
				prerequisites: ['/leetcode/poleno/topka/olympiad-mod-comb/3'],
				polenoTasks: ['ro23-1b'],
				sampleOutput: '[12, 15]: fast=12 brute=12 ok=True',
			},
			{
				number: 2,
				prerequisites: ['/leetcode/poleno/topka/olympiad-prefixes-search/1'],
				polenoTasks: [],
			},
			{
				number: 3,
				prerequisites: ['/leetcode/poleno/topka/olympiad-range-bits/1'],
				polenoTasks: ['ro23-2c'],
			},
		],
	},
	{
		slug: 'olympiad-dp',
		title: 'DP: разбиения, интервалы, свёртки и отсечения',
		chapters: [
			{
				number: 1,
				heading: /Глава 1\. Unbounded Knapsack/,
				prerequisites: ['/leetcode/poleno/topka/olympiad-mod-comb/2'],
				polenoTasks: ['ro23-1d'],
				sampleOutput: 'p[0..5]: [1, 1, 2, 3, 5, 7]',
			},
			{
				number: 2,
				prerequisites: [
					'/leetcode/poleno/topka/olympiad-prefixes-search/2',
					'/leetcode/poleno/topka/olympiad-greedy-constructive/1',
				],
				polenoTasks: ['ro24-1d'],
			},
			{
				number: 3,
				prerequisites: [
					'/leetcode/poleno/topka/olympiad-strings-hashing/2',
					'/leetcode/poleno/topka/olympiad-strings-hashing/3',
					'/leetcode/poleno/topka/olympiad-mod-comb/2',
				],
				polenoTasks: ['ro26-1c', 'ro25-1c', 'ro26-2d'],
			},
		],
	},
];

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

	for (const entry of topkaSets) {
		await expect(page.getByRole('link', { name: entry.title })).toBeVisible();
	}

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

	// Main /quiz must not list Topka decks.
	await page.goto('/leetcode/quiz');
	await expect(page.getByRole('article')).toHaveCount(53);

	expect(await audit.violations()).toEqual([]);
});

for (const entry of topkaSets) {
	test(`Topka set ${entry.slug} renders chapters, prerequisites, Poleno links, sample, and quiz`, async ({ page }) => {
		test.slow();
		const audit = await watchSiteCSP(page);
		await signIn(page);

		for (const chapter of entry.chapters) {
			const chapterUrl = `/leetcode/poleno/topka/${entry.slug}/${chapter.number}`;
			await page.goto(chapterUrl);
			if (chapter.heading) {
				await expect(page.getByRole('heading', { name: chapter.heading })).toBeVisible();
			}
			if (chapter.prerequisites) {
				const region = page.getByRole('region', { name: 'Перед этой главой' });
				await expect(region.getByRole('link')).toHaveCount(chapter.prerequisites.length);
				for (const href of chapter.prerequisites) {
					await expect(region.locator(`a[href="${href}"]`)).toBeVisible();
				}
			}
			for (const taskSlug of chapter.polenoTasks) {
				await expect(page.locator(`a[href="/leetcode/poleno/${taskSlug}"]`)).toBeVisible();
			}
			if (chapter.sampleOutput) {
				await expect(page.locator('.katex')).not.toHaveCount(0);
				const sample = page.locator('article.lesson pre:has(.sample)').first();
				await sample.getByRole('button', { name: 'Запустить', exact: true }).click();
				await expect(sample.locator('output')).toContainText(chapter.sampleOutput, { timeout: 30_000 });
				await page.getByRole('link', { name: 'Пройти квиз', exact: true }).click();
				await expect(page).toHaveURL(new RegExp(`/leetcode/quiz/${entry.slug}-${chapter.number}$`));
				await expect(page.getByRole('link', { name: 'Закончить', exact: true })).toHaveAttribute('href', chapterUrl);
			}
		}

		expect(await audit.violations()).toEqual([]);
	});
}
