import { test, expect, signIn } from './fixtures';
import type { Page } from '@playwright/test';
import type { Homework } from '../shared/leetcode';

test('assigns one quiz and completes its homework after a pass', async ({ page, baseURL }) => {
	await signIn(page, 'parent');
	const headers = { Origin: new URL(baseURL!).origin };
	const homework = await (await page.request.post('/leetcode/api/homework', { headers, data: { title: 'Quiz homework', instructions: '', dueDate: null } })).json() as Homework;
	await page.goto('/leetcode/quiz/permutations-and-combinations-1');
	await page.getByRole('button', { name: 'Добавить квиз в домашнюю работу', exact: true }).click();
	await page.getByRole('dialog').getByRole('article').filter({ hasText: 'Quiz homework' }).getByRole('button', { name: 'Назначить', exact: true }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('status')).toHaveText('Добавлено: 1.');
	await page.goto(`/leetcode/homework/${homework.id}`);
	const assignments = page.getByRole('region', { name: 'Задания', exact: true });
	await expect(assignments.getByRole('article')).toHaveCount(1);
	await expect(assignments.locator('a')).toHaveAttribute('href', '/leetcode/quiz/permutations-and-combinations-1');
	await signIn(page);
	await page.goto('/leetcode/homework');
	await page.getByRole('region', { name: 'В процессе', exact: true }).locator('a[href="/leetcode/quiz/permutations-and-combinations-1"]').click();
	await expect(page.getByRole('button', { name: 'Добавить квиз в домашнюю работу', exact: true })).toHaveCount(0);
	await answer(page, 1, '500');
	await answer(page, 2, '24');
	await answer(page, 3, '48', true);
	await answer(page, 4, '126', true);
	await answer(page, 5, '15');
	await answer(page, 6, '66', true);
	await answer(page, 7, '31', true);
	await answer(page, 8, '504', false, true);
	await expect(page.getByRole('heading', { name: 'Верных ответов: 7 из 8. Квиз засчитан.', exact: true })).toBeVisible();
	await page.goto(`/leetcode/homework/${homework.id}`);
	await expect(assignments.getByText('Завершено', { exact: true })).toBeVisible();
});

// Answers card `number` of 8, waits for immediate feedback, and advances.
async function answer(page: Page, number: number, value: string, short = false, last = false) {
	await expect(page.getByText(`Карточка ${number} из 8`, { exact: true })).toBeVisible();
	if (!short) {
		await page.getByRole('button', { name: value, exact: true }).click();
	} else {
		await page.getByLabel('Ваш ответ').fill(value);
		await page.getByRole('button', { name: 'Ответить', exact: true }).click();
	}
	await expect(page.locator('.quiz-feedback')).toContainText('Как прийти к ответу');
	await page.getByRole('button', { name: last ? 'Показать итог' : 'Дальше', exact: true }).click();
}

test('passes a deck with 7 of 8 and waits an hour for the next attempt', async ({ page }) => {
	await signIn(page);
	await page.getByRole('link', { name: 'Квиз', exact: true }).click();
	const deck = page.getByRole('article').filter({ has: page.locator('h2 a[href="/leetcode/quiz/permutations-and-combinations-1"]') });
	await expect(deck.getByRole('heading')).toHaveText('Permutations и Combinations, глава 1');
	await expect(page.getByRole('article')).toHaveCount(34);
	await expect(deck.getByText('Не пройден', { exact: true })).toBeVisible();
	await deck.getByRole('link', { name: 'Начать', exact: true }).click();
	await expect(page.getByText('Карточка 1 из 8')).toBeVisible();
	// A graded round has no AI tutor.
	await expect(page.getByRole('button', { name: 'Спросить ИИ', exact: true })).toHaveCount(0);
	await answer(page, 1, '500'); // pc1-product-rule
	// Wrong answer shows the right answer and reasoning immediately before moving on.
	await expect(page.getByText('Карточка 2 из 8', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: '24', exact: true }).click(); // pc1-sum-rule, wrong
	const feedback = page.locator('.quiz-feedback');
	await expect(feedback).toContainText('Ошибка');
	await expect(feedback).toContainText('Правильный ответ: 20');
	await expect(feedback).toContainText('Product Rule: суп и второе дают 3 · 4 = 12, второе и десерт дают 4 · 2 = 8. Sum Rule: 12 + 8 = 20.');
	await page.getByRole('button', { name: 'Дальше', exact: true }).click();
	await answer(page, 3, ' 48 ', true); // pc1-factorial
	await answer(page, 4, '126', true); // pc1-medals
	await answer(page, 5, '15'); // pc1-team, code
	await answer(page, 6, '66', true); // pc1-symmetry
	await answer(page, 7, '31', true); // pc1-subsets
	await answer(page, 8, '504', false, true); // pc1-order-matters
	await expect(page.getByRole('heading', { name: 'Верных ответов: 7 из 8. Квиз засчитан.', exact: true })).toBeVisible();
	const sum = page.getByRole('article').filter({ hasText: 'В столовой 3 супа' });
	await expect(sum).toContainText('Ваш ответ: 24');
	await expect(sum).toContainText('Правильный ответ: 20');
	await expect(sum).toContainText('Product Rule: суп и второе дают 3 · 4 = 12, второе и десерт дают 4 · 2 = 8. Sum Rule: 12 + 8 = 20.');
	await expect(page.getByRole('article')).toHaveCount(8);
	await expect(page.getByText('Повтор через', { exact: false })).toHaveCount(0);
	await expect(page.getByText(/^Следующая попытка после \d\d:\d\d\.$/)).toBeVisible();
	await page.getByRole('link', { name: 'Квиз', exact: true }).click();
	await expect(deck.getByText('Пройден: 7 из 8', { exact: true })).toBeVisible();
	await expect(deck.getByText(/^Следующая попытка после \d\d:\d\d$/)).toBeVisible();
	await expect(deck.getByRole('link', { name: 'Начать' })).toHaveCount(0);
	await deck.getByRole('link', { name: 'Permutations и Combinations, глава 1', exact: true }).click();
	await expect(page.getByText(/^Следующая попытка после \d\d:\d\d\.$/)).toBeVisible();
	await expect(page.getByText(/^Карточка \d/)).toHaveCount(0);
	let quizReads = 0;
	await page.route('**/leetcode/api/quiz', route => { quizReads++; return route.abort(); });
	await page.goto('/leetcode/sets/permutations-and-combinations');
	await expect(page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Считаем варианты', exact: true }) })).toContainText(/Квиз\. Пройден: 7 из 8\. Следующая попытка после \d\d:\d\d/);
	await page.goto('/leetcode/sets/permutations-and-combinations/1');
	await expect(page.locator('section').filter({ has: page.getByRole('heading', { name: 'Квиз главы', exact: true }) })).toContainText(/Пройден: 7 из 8\. Следующая попытка после \d\d:\d\d/);
	await expect(page.getByRole('link', { name: 'Пройти квиз', exact: true })).toHaveAttribute('href', '/leetcode/quiz/permutations-and-combinations-1');
	expect(quizReads).toBe(0);
	await page.getByRole('link', { name: 'Сегодня', exact: true }).click();
	await expect(page.getByText('14 XP. До уровня 2: 86 XP.', { exact: true })).toBeVisible();
	await expect(page.getByText('Карточки квиза')).toHaveCount(0);
});

test('a failed attempt shows all cards with answers and reasoning and gives no XP', async ({ page }) => {
	await signIn(page);
	await page.goto('/leetcode/quiz/permutations-and-combinations-1');
	// The second click of a double click does not submit a second request.
	await page.getByRole('button', { name: '500', exact: true }).dblclick();
	await expect(page.getByText('Карточка 1 из 8', { exact: true })).toBeVisible();
	await expect(page.locator('.quiz-feedback')).toContainText('Как прийти к ответу');
	await page.getByRole('button', { name: 'Дальше', exact: true }).click();
	await answer(page, 2, '24'); // wrong
	await expect(page.getByText('Карточка 3 из 8', { exact: true })).toBeVisible();
	await page.getByLabel('Ваш ответ').fill('  ');
	await expect(page.getByRole('button', { name: 'Ответить', exact: true })).toBeDisabled();
	await answer(page, 3, '48', true);
	await answer(page, 4, '1', true); // wrong
	await answer(page, 5, '15');
	await answer(page, 6, '66', true);
	await answer(page, 7, '32', true); // wrong
	await answer(page, 8, '504', false, true);
	await expect(page.getByRole('heading', { name: 'Верных ответов: 5 из 8. Квиз не засчитан.', exact: true })).toBeVisible();
	await expect(page.getByRole('article')).toHaveCount(8);
	const sum = page.getByRole('article').filter({ hasText: 'В столовой 3 супа' });
	await expect(sum).toBeVisible();
	await expect(sum).toContainText('Ваш ответ: 24');
	await expect(sum).toContainText('Правильный ответ: 20');
	await expect(sum).toContainText('Product Rule: суп и второе дают 3 · 4 = 12');
	await page.getByRole('link', { name: 'Сегодня', exact: true }).click();
	await expect(page.getByText('0 XP. До уровня 2: 100 XP.', { exact: true })).toBeVisible();
});

test('resumes an active round on reload at the next unanswered card', async ({ page }) => {
	await signIn(page);
	await page.goto('/leetcode/quiz/permutations-and-combinations-1');
	await answer(page, 1, '500');
	await answer(page, 2, '20');
	await expect(page.getByText('Карточка 3 из 8', { exact: true })).toBeVisible();
	await page.reload();
	await expect(page.getByText('Карточка 3 из 8', { exact: true })).toBeVisible();
	await answer(page, 3, '48', true);
	await answer(page, 4, '126', true);
	await answer(page, 5, '15');
	await answer(page, 6, '66', true);
	await answer(page, 7, '31', true);
	await answer(page, 8, '504', false, true);
	await expect(page.getByRole('heading', { name: 'Верных ответов: 8 из 8. Квиз засчитан.', exact: true })).toBeVisible();
});

test('shows wrong-option catch and marks hard words in prompt, mistake, and explanation, and not the options', async ({ page }) => {
	await signIn(page);
	await page.route('**/leetcode/api/quiz/heaps-and-queues-1', route => route.fulfill({ json: { title: 'Heap (Priority Queue), Queue и Deque, глава 1', chapter: { set: 'heaps-and-queues', setTitle: 'Heap (Priority Queue), Queue и Deque', number: 1, title: 'Queue и Deque' }, nextAt: null, results: [], cards: [{ id: 'test-deque', type: 'choice', prompt: 'В Deque q три числа. Что вернёт q.pop()?', options: ['Число из Deque', 'Ничего'] }] } }));
	await page.route('**/leetcode/api/quiz/heaps-and-queues-1/answer', route => route.fulfill({ status: 201, json: { result: { cardId: 'test-deque', given: 1, correct: false, answer: 'Число из Deque', mistake: 'Ничего бывает только у пустого Deque.', explain: 'Deque отдаёт число с конца, а пустой Deque даёт ошибку.' }, attempt: { correct: 0, total: 1, passed: false, nextAt: '2026-10-14T12:00:00.000Z', results: [{ cardId: 'test-deque', given: 1, correct: false, answer: 'Число из Deque', mistake: 'Ничего бывает только у пустого Deque.', explain: 'Deque отдаёт число с конца, а пустой Deque даёт ошибку.' }] } } }));
	await page.goto('/leetcode/quiz/heaps-and-queues-1');
	await expect(page.locator('.quiz-card .term')).toHaveText(['Deque']);
	await page.getByRole('button', { name: 'Ничего', exact: true }).click();
	const feedback = page.locator('.quiz-feedback');
	await expect(feedback).toContainText('Где ошибка');
	await expect(feedback).toContainText('Ничего бывает только у пустого Deque.');
	await expect(feedback).toContainText('Как прийти к ответу');
	await expect(page.locator('.quiz-card .term')).toHaveText(['Deque', 'Deque', 'Deque']);
	await page.getByRole('button', { name: 'Показать итог', exact: true }).click();
	const article = page.getByRole('article');
	await expect(article).toContainText('Где ошибка:');
	await expect(article).toContainText('Как прийти к ответу:');
	await expect(article.locator('.term')).toHaveText(['Deque', 'Deque', 'Deque']);
});

test('the parent reads the deck with options and answers', async ({ page }) => {
	await signIn(page, 'parent');
	await page.goto('/leetcode/quiz/permutations-and-combinations-1');
	await expect(page.getByRole('heading', { name: 'Permutations и Combinations, глава 1', level: 1 })).toBeVisible();
	await expect(page.getByText('Ответ: 48')).toBeVisible();
	await expect(page.getByText('500 (верный)')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Ответить' })).toHaveCount(0);
});
