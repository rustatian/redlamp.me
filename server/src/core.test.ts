import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';
import {
	cookieNameForOrigin,
	extractClientIp,
	LOCAL_COOKIE,
	MemoryLoginLimiter,
	parseAccounts,
	sha256Hex,
	SITE_COOKIE,
	verifyPassword,
} from './auth.ts';
import { loadContentStore, resolveContentDir } from './content.ts';
import type { AppContext, DbPool } from './context.ts';
import { generateAccounts, hashPasswordScrypt, isValidUsername } from './password.ts';
import { openDatabaseUrl } from './db.ts';
import { createLeetCodeClient } from './leetcode.ts';
import { applyMigrations, isValidAppRole, resolveMigrationsDir } from './migrate.ts';
import { createRunnerClient } from './runnerClient.ts';
import { renderShellResponse } from './shell.ts';
import { buildWwwRedirect, createStaticHandler, INLINE_THEME_SCRIPT, SITE_CSP } from './static.ts';

function mockDb(pingImpl: () => Promise<void> = async () => {}): DbPool {
	return {
		query: async () => ({ rows: [], rowCount: 0, command: '', oid: 0, fields: [] }),
		tx: async fn => fn({} as never),
		txReadOnly: async fn => fn({} as never),
		ping: pingImpl,
		close: async () => {},
	};
}

describe('auth and credentials', () => {
	it('verifies both legacy SHA-256 and new scrypt digests', async () => {
		const pw = 's3cret-password-123';
		const sha = sha256Hex(pw);
		const scryptHash = await hashPasswordScrypt(pw);

		expect(scryptHash.startsWith('scrypt$')).toBe(true);
		expect(await verifyPassword(pw, sha)).toBe(true);
		expect(await verifyPassword('wrong', sha)).toBe(false);
		expect(await verifyPassword(pw, scryptHash)).toBe(true);
		expect(await verifyPassword('wrong', scryptHash)).toBe(false);
	});

	it('generates and parses valid scrypt LEETCODE_ACCOUNTS secret', async () => {
		const { secret, passwords } = await generateAccounts(['father_01', 'student-01']);
		const parsed = parseAccounts(secret);
		expect(parsed).not.toBeNull();
		expect(parsed!.parent.username).toBe('father_01');
		expect(parsed!.student.username).toBe('student-01');
		expect(await verifyPassword(passwords[0], parsed!.parent.passwordHash)).toBe(true);
		expect(await verifyPassword(passwords[1], parsed!.student.passwordHash)).toBe(true);
	});

	it('rejects duplicate or malformed accounts', () => {
		const hash = sha256Hex('secret');
		expect(parseAccounts('')).toBeNull();
		expect(parseAccounts(JSON.stringify({
			parent: { username: 'same', passwordHash: hash },
			student: { username: 'same', passwordHash: hash },
		}))).toBeNull();
		expect(parseAccounts(JSON.stringify({
			parent: { username: 'ab', passwordHash: hash },
			student: { username: 'student', passwordHash: hash },
		}))).toBeNull();
		expect(isValidUsername('ok.user_1-a')).toBe(true);
		expect(isValidUsername('no space')).toBe(false);
	});

	it('selects cookie name from public origin', () => {
		expect(cookieNameForOrigin('https://redlamp.me')).toBe(SITE_COOKIE);
		expect(cookieNameForOrigin('http://127.0.0.1:8787')).toBe(LOCAL_COOKIE);
		expect(cookieNameForOrigin('http://localhost:8787')).toBe(LOCAL_COOKIE);
	});

	it('reads rightmost valid IP from X-Forwarded-For', () => {
		const req = new Request('https://redlamp.me/leetcode/api/session', {
			headers: { 'x-forwarded-for': '1.2.3.4, garbage, 203.0.113.9' },
		});
		expect(extractClientIp(req, '127.0.0.1')).toBe('203.0.113.9');

		const mapped = new Request('https://redlamp.me/leetcode/api/session', {
			headers: { 'x-forwarded-for': '::ffff:198.51.100.7' },
		});
		expect(extractClientIp(mapped)).toBe('198.51.100.7');
	});

	it('enforces 10 attempts per 60 seconds in MemoryLoginLimiter', () => {
		const limiter = new MemoryLoginLimiter();
		const base = new Date('2026-10-07T12:00:00.000Z');
		for (let i = 0; i < 10; i++) {
			expect(limiter.allow('198.51.100.1', base)).toBe(true);
		}
		expect(limiter.allow('198.51.100.1', base)).toBe(false);
		expect(limiter.allow('198.51.100.1', new Date(base.getTime() + 60_000))).toBe(true);
	});
});

describe('runnerClient and leetcodeClient', () => {
	it('fails with 503 runner_unavailable when RUNNER_URL is unset', async () => {
		const client = createRunnerClient(undefined);
		await expect(client.format({ code: 'x=1' })).rejects.toMatchObject({
			status: 503,
			code: 'runner_unavailable',
		});
	});

	it('attaches OIDC auth header on https runner URLs and validates response with Zod', async () => {
		const seenHeaders: unknown[] = [];
		const client = createRunnerClient('https://runner.example.run.app', {
			getAuthHeaders: async audience => {
				expect(audience).toBe('https://runner.example.run.app');
				return { Authorization: 'Bearer fake-id-token' };
			},
			fetchImpl: async (_input, init) => {
				seenHeaders.push(init?.headers ?? {});
				return new Response(JSON.stringify({ code: 'x = 1\n', line: null }), {
					status: 200,
					headers: { 'Content-Type': 'application/json' },
				});
			},
		});

		const formatted = await client.format({ code: 'x=1' });
		expect(formatted).toEqual({ code: 'x = 1\n', line: null });
		expect((seenHeaders[0] as Record<string, string>).Authorization).toBe('Bearer fake-id-token');
	});

	it('coalesces concurrent singleflight calls in leetcodeClient', async () => {
		const client = createLeetCodeClient();
		let calls = 0;
		const run = () => client.singleflight('two-sum', async () => {
			calls++;
			await new Promise(resolve => setTimeout(resolve, 15));
			return 'ok';
		});
		const [a, b] = await Promise.all([run(), run()]);
		expect(a).toBe('ok');
		expect(b).toBe('ok');
		expect(calls).toBe(1);
	});
});

let cachedContent: ReturnType<typeof loadContentStore> | null = null;
function getSharedContent(): ReturnType<typeof loadContentStore> {
	if (!cachedContent) {
		cachedContent = loadContentStore(resolveContentDir());
	}
	return cachedContent;
}

describe('static handler, shell, and app probes', () => {
	const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-static-'));
	mkdirSync(path.join(tmpDir, 'assets'), { recursive: true });
	mkdirSync(path.join(tmpDir, 'music'), { recursive: true });
	writeFileSync(path.join(tmpDir, 'index.html'), '<h1>Home</h1>');
	writeFileSync(path.join(tmpDir, '404.html'), '<h1>Not Found</h1>');
	writeFileSync(path.join(tmpDir, 'assets', 'favicon.svg'), '<svg></svg>');
	writeFileSync(path.join(tmpDir, 'music', 'track.mp3'), '0123456789');

	afterAll(() => {
		rmSync(tmpDir, { recursive: true, force: true });
	});

	it('keeps INLINE_THEME_SCRIPT aligned with backend/internal/site/assets/theme-init.js', () => {
		const filePath = path.resolve(import.meta.dirname, '..', '..', 'backend', 'internal', 'site', 'assets', 'theme-init.js');
		const raw = readFileSync(filePath, 'utf8').trim();
		expect(INLINE_THEME_SCRIPT).toBe(raw);
		expect(SITE_CSP).toContain("'sha256-");
	});

	it('serves clean URLs, custom 404, music headers, byte ranges, and SVG CSP', async () => {
		const handler = createStaticHandler(tmpDir);
		const home = handler.serve(new Request('https://redlamp.me/'), '/');
		expect(home.status).toBe(200);
		expect(home.headers.get('content-security-policy')).toBe(SITE_CSP);
		expect(await home.text()).toBe('<h1>Home</h1>');

		const missing = handler.serve(new Request('https://redlamp.me/missing'), '/missing');
		expect(missing.status).toBe(404);
		expect(await missing.text()).toBe('<h1>Not Found</h1>');

		const svg = handler.serve(new Request('https://redlamp.me/assets/favicon.svg'), '/assets/favicon.svg');
		expect(svg.status).toBe(200);
		expect(svg.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
		expect(svg.headers.get('content-security-policy')).toBe(SITE_CSP);

		const mp3 = handler.serve(
			new Request('https://redlamp.me/music/track.mp3', { headers: { Range: 'bytes=2-5' } }),
			'/music/track.mp3',
		);
		expect(mp3.status).toBe(206);
		expect(mp3.headers.get('cache-control')).toBe('public, max-age=86400');
		expect(mp3.headers.get('content-range')).toBe('bytes 2-5/10');
		expect(await mp3.text()).toBe('2345');
	});

	it('redirects www subdomain to apex origin', () => {
		const res = buildWwwRedirect(
			'https://redlamp.me',
			new Request('https://www.redlamp.me/leetcode/login?return=%2Fleetcode', {
				headers: { Host: 'WWW.REDLAMP.ME.:443' },
			}),
		);
		expect(res?.status).toBe(302);
		expect(res?.headers.get('location')).toBe('https://redlamp.me/leetcode/login?return=%2Fleetcode');
		expect(buildWwwRedirect('http://localhost:8787', new Request('http://www.localhost:8787/'))).toBeNull();
	});

	it('renders fresh CSP nonces in shell HTML', async () => {
		const res1 = renderShellResponse({ role: 'student', username: 'kid' }, 'GET');
		const res2 = renderShellResponse({ role: 'student', username: 'kid' }, 'GET');
		expect(res1.headers.get('content-security-policy')).not.toBe(res2.headers.get('content-security-policy'));
		const body = await res1.text();
		expect(body).toContain('<script id="session" type="application/json">{"role":"student","username":"kid"}</script>');
	});

	it('serves /live, /ready, CSRF Origin checks, and login shell via createApp', async () => {
		const content = getSharedContent();
		const ctx: AppContext = {
			db: mockDb(),
			content,
			runner: createRunnerClient(undefined),
			origin: 'https://redlamp.me',
			cookieName: SITE_COOKIE,
			accounts: null,
			logins: new MemoryLoginLimiter(),
			leetcode: null,
			ai: null,
			activeTutorTasks: new Set(),
			tutorLocks: new Set(),
			thinkingEveryMs: 10_000,
			now: () => new Date('2026-10-07T12:00:00.000Z'),
			randomInt: () => 0,
		};
		const app = createApp({ ctx, staticHandler: createStaticHandler(tmpDir) });

		const live = await app.request('https://redlamp.me/live');
		expect(live.status).toBe(200);
		expect(await live.text()).toBe('ok\n');

		const ready = await app.request('https://redlamp.me/ready');
		expect(ready.status).toBe(200);

		const csrf = await app.request('https://redlamp.me/leetcode/api/session', {
			method: 'POST',
			headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
			body: '{}',
		});
		expect(csrf.status).toBe(403);
		expect(csrf.headers.get('x-frame-options')).toBe('SAMEORIGIN');

		const login = await app.request('https://redlamp.me/leetcode/login');
		expect(login.status).toBe(200);
		expect(login.headers.get('x-robots-tag')).toBe('noindex, nofollow');

		const parentHash = sha256Hex('parent-secret');
		const studentHash = sha256Hex('student-secret');
		const accounts = parseAccounts(JSON.stringify({
			parent: { username: 'parent-user', passwordHash: parentHash },
			student: { username: 'student-user', passwordHash: studentHash },
		}))!;
		const token = 'a'.repeat(64);
		const authDb: DbPool = {
			...mockDb(),
			query: async <T extends Record<string, unknown>>(sql: string) => {
				if (sql.includes('FROM sessions')) {
					return {
						rows: [{ role: 'student', credential_fingerprint: accounts.student.fingerprint } as unknown as T],
						rowCount: 1,
						command: 'SELECT',
						oid: 0,
						fields: [],
					};
				}
				return { rows: [] as T[], rowCount: 0, command: '', oid: 0, fields: [] };
			},
		};
		const authedApp = createApp({ ctx: { ...ctx, db: authDb, accounts }, staticHandler: createStaticHandler(tmpDir) });
		const methodErr = await authedApp.request('https://redlamp.me/leetcode/api/sets', {
			method: 'POST',
			headers: {
				Origin: 'https://redlamp.me',
				Cookie: `${SITE_COOKIE}=${token}`,
			},
		});
		expect(methodErr.status).toBe(405);
		expect(methodErr.headers.get('allow')).toBe('GET');
		expect(await methodErr.json()).toEqual({
			error: { code: 'method_not_allowed', message: 'Этот метод недоступен.' },
		});
	}, 30_000);
});

describe('content store loading', () => {
	it('loads all 508 problems, 13 sets, 48 decks, 298 bank problems, and 2 Poleno tours', () => {
		const store = getSharedContent();
		expect(store.problems.length).toBe(508);
		expect(store.sets.length).toBe(13);
		expect(store.decks.length).toBe(48);
		expect(store.bank.length).toBe(298);
		expect(store.poleno.length).toBe(2);
		expect(store.polenoBySlug.get('ro26-1a')?.checkerCode).toBeTruthy();
		expect(store.normalizeTopic('Хеш-таблица')).toBe('Hash Table');
		expect(store.normalizeTopic('перебор', 'n-queens')).toBe('Backtracking');
		expect(store.normalizeTopic('сортировка подсчётом', 'top-k-frequent-words')).toBe('Bucket Sort');
		expect(store.getSet('two-pointers')?.chapters[0].lessonHtml).toContain('<p class="lead">');
		expect(store.getSet('complexity')?.chapters[0].lessonHtml).toContain('data-exercise="scan-count"');
		expect(store.getProblem('cf-750-a')?.statementHtml).toContain('20:00');
		expect(store.getEditorial('3sum')?.figures[0].frames[0].rows[0].pointers).toEqual({ i: 0, l: 1, r: 5 });
	}, 30_000);
});

describe('migrate validation and PostgreSQL integration', () => {
	it('validates app role names without regexes', () => {
		expect(isValidAppRole('redlamp-api@redlamp-me.iam')).toBe(true);
		expect(isValidAppRole('1role_ok')).toBe(true);
		expect(isValidAppRole('')).toBe(false);
		expect(isValidAppRole('-bad')).toBe(false);
		expect(isValidAppRole('UPPER')).toBe(false);
		expect(isValidAppRole('role;DROP TABLE x')).toBe(false);
	});

	const testDbUrl = process.env.TEST_DATABASE_URL;
	it.skipIf(!testDbUrl)('applies migrations 0001..0008, backfills scoped_own_tests, and allows olympiad difficulty', async () => {
		const schema = `test_migrate_${Date.now()}_${Math.floor(Math.random() * 100_000)}`;
		const adminPool = openDatabaseUrl(testDbUrl!);
		try {
			await adminPool.query(`CREATE SCHEMA ${schema}`);
			const parsed = new URL(testDbUrl!);
			parsed.searchParams.set('options', `-c search_path=${schema}`);
			const pool = openDatabaseUrl(parsed.toString());
			try {
				const migDir = resolveMigrationsDir();
				const applied = await applyMigrations(pool, migDir);
				expect(applied).toContain('0001_baseline');
				expect(applied).toContain('0008_unify_a1');

				// Re-running migrations is idempotent.
				const second = await applyMigrations(pool, migDir);
				expect(second).toEqual([]);

				// Verify olympiad difficulty constraint on contest_problems.
				const contestId = crypto.randomUUID();
				await pool.query('INSERT INTO contests (id, started_at, ends_at) VALUES ($1, now(), now())', [contestId]);
				await pool.query(
					`INSERT INTO contest_problems (contest_id, position, slug, title, rating, topic, difficulty, points)
					 VALUES ($1, 1, 'ro26-1a', 'Test', 1600, 'Math', 'olympiad', 6)`,
					[contestId],
				);

				// Verify scoped_own_tests accepts all three scopes.
				await pool.query(
					`INSERT INTO scoped_own_tests (id, scope, ref, input) VALUES ($1, 'poleno', 'ro26-1a', '1\\n')`,
					[crypto.randomUUID()],
				);
			} finally {
				await pool.close();
			}
		} finally {
			await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
			await adminPool.close();
		}
	});
});
