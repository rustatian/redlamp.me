import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Page, Problem, ProblemDetails } from '../../../shared/leetcode.ts';
import { getLeetCodeMeta, jsonToPythonLiteral, readLeetCodeCache } from './leetcodeCache.ts';
import { problemSlug, validateTopics } from './problems.ts';
import { htmlText, problemCanonicalUrl, taskLabel } from './text-utils.ts';
import {
	createMockLeetCode,
	createTestContentStore,
	createTestHarness,
	createTestSchemaDb,
	readError,
	TEST_DB_URL,
} from './test-helpers.ts';
import type { TestSchemaDb } from './test-helpers.ts';

function validProblemBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		url: 'https://leetcode.com/problems/two-sum/',
		number: 1,
		title: 'Two Sum',
		difficulty: 'easy',
		topics: ['Arrays'],
		summary: '',
		...overrides,
	};
}

describe('problems pure helpers', () => {
	it('parses valid LeetCode and Codeforces URLs and rejects invalid URLs', () => {
		const validCases: [string, string, string][] = [
			['https://leetcode.com/problems/two-sum/', 'two-sum', 'https://leetcode.com/problems/two-sum/'],
			[
				'https://leetcode.com/problems/two-sum/description/?envType=daily-question#notes',
				'two-sum',
				'https://leetcode.com/problems/two-sum/',
			],
			['https://codeforces.com/problemset/problem/1/A', 'cf-1-a', 'https://codeforces.com/problemset/problem/1/A'],
			['https://codeforces.com/contest/1/problem/A', 'cf-1-a', 'https://codeforces.com/problemset/problem/1/A'],
			['https://codeforces.com/problemset/problem/1/a', 'cf-1-a', 'https://codeforces.com/problemset/problem/1/A'],
			[
				'https://codeforces.com/contest/1234/problem/b1',
				'cf-1234-b1',
				'https://codeforces.com/problemset/problem/1234/B1',
			],
			[
				'https://codeforces.com/problemset/problem/1/A/?locale=ru#statement',
				'cf-1-a',
				'https://codeforces.com/problemset/problem/1/A',
			],
		];
		for (const [url, expectedSlug, expectedUrl] of validCases) {
			const slug = problemSlug(url);
			expect(slug).toBe(expectedSlug);
			expect(problemCanonicalUrl(slug)).toBe(expectedUrl);
		}

		const invalidUrls = [
			'https://leetcode.com.evil.example/problems/two-sum/',
			'https://leetcode.com/problems/',
			'http://leetcode.com/problems/two-sum/',
			'https://user@leetcode.com/problems/two-sum/',
			'https://@leetcode.com/problems/two-sum/',
			'https://leetcode.com:8443/problems/two-sum/',
			'http://codeforces.com/problemset/problem/1/A',
			'https://codeforces.com/problemset/problem/1',
			'',
		];
		for (const bad of invalidUrls) {
			expect(() => problemSlug(bad)).toThrowError('Укажи ссылку на задачу LeetCode или Codeforces.');
		}
		expect(taskLabel('cf-1538-c', null)).toBe('Codeforces 1538C');
		expect(taskLabel('two-sum', 1)).toBe('LeetCode 1');
		expect(taskLabel('two-sum', null)).toBe('LeetCode');
		expect(taskLabel('dsu-basics-practice', null, 'custom')).toBe('Тренажёр');
	});

	it('normalizes canonical and contextual topics and rejects non-English topics', () => {
		const content = createTestContentStore();
		expect(validateTopics(['HashTable', 'Хеш-таблица', 'Массивы'], 'two-sum', content)).toEqual([
			'Hash Table',
			'Array',
		]);
		expect(validateTopics(['Перебор', 'Backtracking'], 'subsets', content)).toEqual(['Backtracking']);
		expect(validateTopics(['Таблица', 'Сочетания'], 'unique-paths', content)).toEqual([
			'Dynamic Programming',
			'Combinations',
		]);
		expect(validateTopics(['Сортировка подсчётом', 'Bucket Sort'], 'top-k-frequent-words', content)).toEqual([
			'Bucket Sort',
		]);
		expect(validateTopics(['Custom Technique'], 'custom-problem', content)).toEqual(['Custom Technique']);
		expect(() => validateTopics(['Особая тема'], 'two-sum', content)).toThrowError(
			'Укажи название темы на английском языке.',
		);
		expect(() => validateTopics(['Перебор'], '', content)).toThrowError(
			'Укажи название темы на английском языке.',
		);
		expect(() => validateTopics(Array.from({ length: 13 }, () => 'Array'), 'two-sum', content)).toThrowError(
			'Укажи не больше 12 тем.',
		);
	});

	it('converts JSON literals to Python and strips HTML cleanly without regexes', () => {
		expect(jsonToPythonLiteral('[[true,false,null],"true false null"]')).toBe(
			'[[True,False,None],"true false null"]',
		);
		expect(
			htmlText(
				'<script>evil()</script><style>a{}</style><h2>Title</h2><p>Find <code>a &lt; b</code> for 10<sup>5</sup>.</p>',
			),
		).toBe('## Title\nFind a < b for 10^(5).');
	});
});

describe('problem-details endpoint', () => {
	it('handles LeetCode details, non-numeric IDs, aliases, errors, and non-LeetCode URLs', async () => {
		const lc = createMockLeetCode(async slug => {
			if (slug === 'two-sum') {
				return {
					questionFrontendId: '1',
					title: 'Two Sum',
					difficulty: 'Easy',
					topicTags: [{ name: 'HashTable' }, { name: 'Хеш-таблица' }, { name: 'Custom Technique' }],
				};
			}
			if (slug === 'lcp-task') {
				return {
					questionFrontendId: 'LCP 01',
					title: 'LCP',
					difficulty: 'Medium',
					topicTags: [{ name: 'Array' }],
				};
			}
			if (slug === 'bad-difficulty') {
				return {
					questionFrontendId: '9',
					title: 'Bad Diff',
					difficulty: 'Unknown',
					topicTags: [{ name: 'Array' }],
				};
			}
			if (slug === 'bad-topic') {
				return {
					questionFrontendId: '10',
					title: 'Bad Topic',
					difficulty: 'Easy',
					topicTags: [{ name: 'Особая тема' }],
				};
			}
			if (slug === 'missing') return null;
			throw new Error('503');
		});
		const h = createTestHarness({ leetcode: lc });

		const ok = await h.req('/problem-details?url=' + encodeURIComponent('https://leetcode.com/problems/two-sum/description/'));
		expect(ok.status).toBe(200);
		expect((await ok.json()) as ProblemDetails).toEqual({
			number: 1,
			title: 'Two Sum',
			difficulty: 'easy',
			topics: ['Hash Table', 'Custom Technique'],
		});

		const lcp = await h.req('/problem-details?url=' + encodeURIComponent('https://leetcode.com/problems/lcp-task/'));
		expect(lcp.status).toBe(200);
		expect(((await lcp.json()) as ProblemDetails).number).toBeNull();

		const badDiff = await h.req('/problem-details?url=' + encodeURIComponent('https://leetcode.com/problems/bad-difficulty/'));
		expect(badDiff.status).toBe(502);
		expect((await readError(badDiff)).code).toBe('lookup_failed');

		const badTopic = await h.req('/problem-details?url=' + encodeURIComponent('https://leetcode.com/problems/bad-topic/'));
		expect(badTopic.status).toBe(502);
		expect((await readError(badTopic)).code).toBe('lookup_failed');

		const notFoundRes = await h.req('/problem-details?url=' + encodeURIComponent('https://leetcode.com/problems/missing/'));
		expect(notFoundRes.status).toBe(404);
		expect((await readError(notFoundRes)).code).toBe('not_found');

		const failedRes = await h.req('/problem-details?url=' + encodeURIComponent('https://leetcode.com/problems/error-task/'));
		expect(failedRes.status).toBe(502);
		expect((await readError(failedRes)).code).toBe('lookup_failed');

		const cfRes = await h.req('/problem-details?url=' + encodeURIComponent('https://codeforces.com/problemset/problem/1/A'));
		expect(cfRes.status).toBe(400);
		expect((await readError(cfRes)).code).toBe('lookup_unavailable');

		const badUrl = await h.req('/problem-details?url=' + encodeURIComponent('https://example.com/problems/two-sum/'));
		expect(badUrl.status).toBe(400);
		expect((await readError(badUrl)).code).toBe('invalid_url');

		const wrongMethod = await h.req('/problem-details', { method: 'POST', body: {} });
		expect(wrongMethod.status).toBe(405);
		expect(wrongMethod.headers.get('allow')).toBe('GET');
	});
});

describe.skipIf(!TEST_DB_URL)('problems Postgres integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('creates, deduplicates, updates with optimistic lock, locks accepted slug, and archives/restores', async () => {
		const h = createTestHarness({ db: schemaDb.db });

		const createdRes = await h.req('/problems', { method: 'POST', body: validProblemBody() });
		expect(createdRes.status).toBe(201);
		const created = (await createdRes.json()) as Problem;
		expect(created.slug).toBe('two-sum');
		expect(created.topics).toEqual(['Array']);
		expect(created.version).toBe(1);

		// Duplicate URL returns existing problem with 200.
		const dupRes = await h.req('/problems', {
			method: 'POST',
			body: validProblemBody({ url: 'https://leetcode.com/problems/two-sum/description/' }),
		});
		expect(dupRes.status).toBe(200);
		expect((await dupRes.json()) as Problem).toEqual(created);

		// Stale PATCH returns 409 conflict.
		const staleRes = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			body: validProblemBody({ title: 'Stale', version: 99 }),
		});
		expect(staleRes.status).toBe(409);
		expect((await readError(staleRes)).code).toBe('conflict');

		// Valid PATCH increments version and preserves progress.
		const patchRes = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			role: 'parent',
			body: validProblemBody({ title: 'Two Sum Updated', difficulty: 'hard', version: 1 }),
		});
		expect(patchRes.status).toBe(200);
		const patched = (await patchRes.json()) as Problem;
		expect(patched.version).toBe(2);
		expect(patched.title).toBe('Two Sum Updated');

		// Accept the problem and verify slug is locked and editing hard->easy persists first-hard.
		await schemaDb.db.query(
			"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES ($1,$2,'saved','{}','','accepted','independent','now','now')",
			[crypto.randomUUID(), created.id],
		);
		const slugChange = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			body: validProblemBody({ url: 'https://leetcode.com/problems/move-zeroes/', version: 2 }),
		});
		expect(slugChange.status).toBe(409);
		expect((await readError(slugChange)).code).toBe('slug_locked');

		const downgrade = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			body: validProblemBody({ difficulty: 'easy', version: 2 }),
		});
		expect(downgrade.status).toBe(200);
		const badgeRows = await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges');
		expect(badgeRows.rows.map(r => r.id)).toEqual(['first-hard']);

		// Archive and restore (parent allowed) with optimistic locking.
		const archiveStale = await h.req(`/problems/${created.id}/archive`, {
			method: 'POST',
			body: { version: 1 },
		});
		expect(archiveStale.status).toBe(409);

		const archivedRes = await h.req(`/problems/${created.id}/archive`, {
			method: 'POST',
			body: { version: 3 },
		});
		expect(archivedRes.status).toBe(200);
		expect(((await archivedRes.json()) as Problem).archivedAt).not.toBeNull();

		const listActive = (await (await h.req('/problems')).json()) as Page<Problem>;
		expect(listActive.items).toHaveLength(0);

		const restoredRes = await h.req(`/problems/${created.id}/restore`, {
			method: 'POST',
			role: 'parent',
			body: { version: 4 },
		});
		expect(restoredRes.status).toBe(200);
		expect(((await restoredRes.json()) as Problem).archivedAt).toBeNull();
	});

	it('filters problems across legacy Russian topic aliases, literal wildcards, and pagination', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		const firstId = crypto.randomUUID();
		const secondId = crypto.randomUUID();
		await schemaDb.db.query(
			"INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,understanding,next_review_date,created_at,updated_at) VALUES ($1,'legacy-one','Legacy One','medium',$2,'','хеш-таблица','independent','2026-10-20','now','2026-10-01')",
			[firstId, ['Хеш-таблица']],
		);
		await schemaDb.db.query(
			"INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,understanding,next_review_date,created_at,updated_at) VALUES ($1,'legacy-two','Legacy Two','medium',$2,'','hashtable','independent','2026-10-20','now','2026-10-02')",
			[secondId, ['HashTable']],
		);
		await schemaDb.db.query(
			"INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,created_at,updated_at) VALUES ($1,$2,'draft','{}','инвариант 100%_ready','not_submitted','needs_practice','now','now')",
			[crypto.randomUUID(), firstId],
		);
		await schemaDb.db.query(
			"INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,created_at,updated_at) VALUES ($1,$2,'draft','{}','инвариант 100xready','not_submitted','needs_practice','now','now')",
			[crypto.randomUUID(), secondId],
		);

		const page1 = (await (
			await h.req('/problems?topic=' + encodeURIComponent('Хеш-таблица') + '&limit=1')
		).json()) as Page<Problem>;
		expect(page1.items.map(i => i.slug)).toEqual(['legacy-two']);
		expect(page1.items[0].topics).toEqual(['Hash Table']);
		expect(page1.nextOffset).toBe(1);

		const literalSearch = (await (
			await h.req('/problems?q=' + encodeURIComponent('ИНВАРИАНТ 100%_ready'))
		).json()) as Page<Problem>;
		expect(literalSearch.items.map(i => i.id)).toEqual([firstId]);

		const badLimit = await h.req('/problems?limit=51');
		expect(badLimit.status).toBe(400);

		const badDue = await h.req('/problems?due=2026-02-30');
		expect(badDue.status).toBe(400);
	});

	it('caches LeetCode metadata in problem_leetcode_cache, repairs corrupt rows, and coalesces concurrent misses', async () => {
		const { promise: gate, resolve: release } = Promise.withResolvers<undefined>();
		const { promise: fetchStarted, resolve: started } = Promise.withResolvers<undefined>();
		const lc = createMockLeetCode(async () => {
			started(undefined);
			await gate;
			return {
				metaData: JSON.stringify({
					name: 'twoSum',
					params: [{ type: 'integer[]' }, { type: 'integer' }],
					return: { type: 'integer[]' },
				}),
				exampleTestcaseList: ['[2,7,11,15]\n9'],
				content: '<p>Find <code>a &lt; b</code>.</p><pre>Output: [0,1]</pre>',
				codeSnippets: [{ langSlug: 'python3', code: 'class Solution:\n    def twoSum(self, nums, target):\n        pass' }],
			};
		});
		const h = createTestHarness({ db: schemaDb.db, leetcode: lc });

		// Corrupt cached row must throw from readLeetCodeCache and be repaired on live fetch.
		await schemaDb.db.query(
			"INSERT INTO problem_leetcode_cache (slug, statement_text, starter_code, tests_json, fetched_at) VALUES ('two-sum', 'Old', 'old', '{}'::jsonb, now())",
		);
		await expect(readLeetCodeCache(schemaDb.db, 'two-sum')).rejects.toThrow(Error);

		const leaderController = new AbortController();
		const leaderPromise = getLeetCodeMeta(h.ctx, 'two-sum', leaderController.signal);
		await fetchStarted;
		leaderController.abort();
		expect(await leaderPromise).toBeNull();

		// Two followers share the in-flight GraphQL request.
		const f1 = getLeetCodeMeta(h.ctx, 'two-sum');
		const f2 = getLeetCodeMeta(h.ctx, 'two-sum');
		release(undefined);
		const [r1, r2] = await Promise.all([f1, f2]);

		expect(lc.calls).toHaveLength(1);
		expect(r1?.statementText).toContain('Find a < b.');
		expect(r1?.tests?.spec).toEqual({ mode: 'call', method: 'twoSum' });
		expect(r1?.tests?.cases).toEqual([{ input: '[[2,7,11,15],9]', expected: '[0,1]' }]);
		expect(r2?.starterCode).toContain('def twoSum');

		// Subsequent read hits Postgres cache with zero GraphQL calls.
		const cached = await getLeetCodeMeta(h.ctx, 'two-sum');
		expect(lc.calls).toHaveLength(1);
		expect(cached?.tests?.cases).toHaveLength(1);

		// Canceled signal stops getLeetCodeMeta before calling GraphQL.
		const aborted = new AbortController();
		aborted.abort();
		expect(await getLeetCodeMeta(h.ctx, 'uncached-slug', aborted.signal)).toBeNull();
		expect(lc.calls).toHaveLength(1);

		// Malformed metaData and all-empty GraphQL replies are not cached.
		const badLc = createMockLeetCode(async slug =>
			slug === 'bad-meta' ? { metaData: '{not-json', content: '<p>Body</p>' } : {},
		);
		const badHarness = createTestHarness({ db: schemaDb.db, leetcode: badLc });
		expect(await getLeetCodeMeta(badHarness.ctx, 'bad-meta')).toBeNull();
		const emptyMeta = await getLeetCodeMeta(badHarness.ctx, 'empty-reply');
		expect(emptyMeta?.statementText ?? '').toBe('');
		expect(emptyMeta?.starterCode ?? '').toBe('');
		expect(emptyMeta?.tests ?? null).toBeNull();
		const badRows = await schemaDb.db.query(
			"SELECT slug FROM problem_leetcode_cache WHERE slug IN ('bad-meta', 'empty-reply')",
		);
		expect(badRows.rows).toHaveLength(0);
	});

	it('rejects non-English topics on POST, PATCH, and topic filter and rejects duplicate slug on PATCH', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		const p1 = (await (await h.req('/problems', { method: 'POST', body: validProblemBody() })).json()) as Problem;
		const p2 = (await (
			await h.req('/problems', {
				method: 'POST',
				body: validProblemBody({ url: 'https://leetcode.com/problems/three-sum/', number: 15, title: '3Sum' }),
			})
		).json()) as Problem;

		const dupPatch = await h.req(`/problems/${p2.id}`, {
			method: 'PATCH',
			body: validProblemBody({ url: 'https://leetcode.com/problems/two-sum/', version: 1 }),
		});
		expect(dupPatch.status).toBe(409);
		expect((await readError(dupPatch)).code).toBe('duplicate_problem');

		for (const res of [
			await h.req('/problems', { method: 'POST', body: validProblemBody({ topics: ['Особая тема'] }) }),
			await h.req(`/problems/${p1.id}`, { method: 'PATCH', body: validProblemBody({ topics: ['Особая тема'], version: 1 }) }),
			await h.req('/problems?topic=' + encodeURIComponent('Перебор')),
		]) {
			expect(res.status).toBe(400);
			const err = await readError(res);
			expect(err.code).toBe('invalid_input');
			expect(err.message).toBe('Укажи название темы на английском языке.');
		}
	});

	it('supports custom set tasks with null URL on POST and PATCH and rejects invalid null URLs', async () => {
		const content = createTestContentStore([
			{
				slug: 'kruskal-mst',
				order: 1,
				group: 'Graph Theory',
				title: 'Алгоритм Kruskal и Minimum Spanning Tree',
				chapters: [
					{
						title: 'Union Find',
						summary: 'Глава 1.',
						tasks: [
							{
								slug: 'dsu-basics-practice',
								title: 'Тренажёр: допиши find и union в Union Find',
								difficulty: 'easy',
								topics: ['Union Find'],
								note: 'Практика.',
								custom: true,
							},
							{
								slug: 'kruskal-mst-practice',
								title: 'Тренажёр: допиши алгоритм Kruskal',
								difficulty: 'easy',
								topics: ['Union Find'],
								note: 'Практика.',
								custom: true,
							},
							{
								slug: 'two-sum',
								number: 1,
								title: 'Two Sum',
								difficulty: 'easy',
								topics: ['Array'],
								note: 'Non-custom set task.',
							},
						],
					},
				],
			},
		]);
		const h = createTestHarness({ db: schemaDb.db, content });

		const createdRes = await h.req('/problems', {
			method: 'POST',
			body: validProblemBody({
				url: null,
				slug: 'dsu-basics-practice',
				number: null,
				title: 'Тренажёр: допиши find и union в Union Find',
				topics: ['Union Find'],
			}),
		});
		expect(createdRes.status).toBe(201);
		const created = (await createdRes.json()) as Problem;
		expect(created.slug).toBe('dsu-basics-practice');
		expect(created.url).toBeNull();

		const unknownRes = await h.req('/problems', {
			method: 'POST',
			body: validProblemBody({ url: null, slug: 'unknown-custom-task' }),
		});
		expect(unknownRes.status).toBe(400);
		expect((await readError(unknownRes)).code).toBe('invalid_url');

		const nonCustomRes = await h.req('/problems', {
			method: 'POST',
			body: validProblemBody({ url: null, slug: 'two-sum' }),
		});
		expect(nonCustomRes.status).toBe(400);
		expect((await readError(nonCustomRes)).code).toBe('invalid_url');

		const patchCustom = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			body: validProblemBody({
				url: null,
				number: null,
				title: 'Тренажёр обновлён',
				topics: ['Union Find'],
				version: 1,
			}),
		});
		expect(patchCustom.status).toBe(200);
		const patched = (await patchCustom.json()) as Problem;
		expect(patched.title).toBe('Тренажёр обновлён');
		expect(patched.url).toBeNull();
		expect(patched.version).toBe(2);

		const patchSwapCustomSlug = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			body: validProblemBody({
				url: null,
				slug: 'kruskal-mst-practice',
				number: null,
				title: 'Swap Attempt',
				topics: ['Union Find'],
				version: 2,
			}),
		});
		expect(patchSwapCustomSlug.status).toBe(400);

		const lcRes = await h.req('/problems', { method: 'POST', body: validProblemBody() });
		const lcProblem = (await lcRes.json()) as Problem;
		const patchLcNull = await h.req(`/problems/${lcProblem.id}`, {
			method: 'PATCH',
			body: validProblemBody({ url: null, version: 1 }),
		});
		expect(patchLcNull.status).toBe(400);
		expect((await readError(patchLcNull)).code).toBe('invalid_url');

		const patchLcBypass = await h.req(`/problems/${lcProblem.id}`, {
			method: 'PATCH',
			body: validProblemBody({ url: null, slug: 'dsu-basics-practice', version: 1 }),
		});
		expect(patchLcBypass.status).toBe(400);

		// Accept the custom task and verify editing metadata keeps slug while switching URL is locked.
		await schemaDb.db.query(
			"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES ($1,$2,'saved','{}','','accepted','independent','now','now')",
			[crypto.randomUUID(), created.id],
		);
		const patchSolvedSame = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			body: validProblemBody({
				url: null,
				number: null,
				title: 'Тренажёр решён',
				topics: ['Union Find'],
				version: 2,
			}),
		});
		expect(patchSolvedSame.status).toBe(200);
		expect(((await patchSolvedSame.json()) as Problem).url).toBeNull();

		const patchSolvedSwitch = await h.req(`/problems/${created.id}`, {
			method: 'PATCH',
			body: validProblemBody({
				url: 'https://leetcode.com/problems/move-zeroes/',
				number: 283,
				title: 'Move Zeroes',
				topics: ['Array'],
				version: 3,
			}),
		});
		expect(patchSolvedSwitch.status).toBe(409);
		expect((await readError(patchSolvedSwitch)).code).toBe('slug_locked');
	});
});
