import { copyFileSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { escapeIdentifier } from 'pg';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { renderMarkdownToHtml } from '../../shared/markdown-html.ts';
import { INLINE_THEME_SCRIPT } from '../../shared/theme-bootstrap.ts';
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
import {
	CONTENT_BUNDLE_FILENAME,
	CONTENT_BUNDLE_VERSION,
	createTopicsNormalizer,
	loadContentStore,
	resolveContentBundleFile,
	resolveContentDir,
	writeContentBundle,
} from './content.ts';
import type { AppContext, ContentStore, DbPool } from './context.ts';
import { generateAccounts, hashPasswordScrypt, isValidUsername } from './password.ts';
import { openDatabaseUrl, wrapPool } from './db.ts';
import { createLeetCodeClient } from './leetcode.ts';
import { applyMigrations, isValidAppRole, resolveMigrationsDir } from './migrate.ts';
import { createTestSchemaDb, TEST_DB_URL } from './routes/test-helpers.ts';
import { createRunnerClient } from './runnerClient.ts';
import { createShellRenderer } from './shell.ts';
import { buildWwwRedirect, createStaticHandler, SVG_CSP } from './static.ts';

vi.mock('../../shared/markdown-html.ts', async importOriginal => {
	const actual = await importOriginal<{ renderMarkdownToHtml: typeof renderMarkdownToHtml }>();
	return {
		...actual,
		renderMarkdownToHtml: vi.fn(actual.renderMarkdownToHtml),
	};
});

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
	it('verifies scrypt digests and rejects legacy SHA-256 digests', async () => {
		const pw = 's3cret-password-123';
		const sha = sha256Hex(pw);
		const scryptHash = await hashPasswordScrypt(pw);

		expect(scryptHash.startsWith('scrypt$')).toBe(true);
		expect(await verifyPassword(pw, sha)).toBe(false);
		expect(await verifyPassword('wrong', sha)).toBe(false);
		expect(await verifyPassword(pw, scryptHash)).toBe(true);
		expect(await verifyPassword('wrong', scryptHash)).toBe(false);
	});

	it('generates and parses valid scrypt LEETCODE_ACCOUNTS secret', async () => {
		const { secret, passwords } = await generateAccounts(['father_01', 'student-01']);
		const parsed = parseAccounts(secret);
		expect(parsed).not.toBeNull();
		if (!parsed) throw new Error('expected parsed accounts');
		expect(parsed.parent.username).toBe('father_01');
		expect(parsed.student.username).toBe('student-01');
		expect(await verifyPassword(passwords[0], parsed.parent.passwordHash)).toBe(true);
		expect(await verifyPassword(passwords[1], parsed.student.passwordHash)).toBe(true);
	});

	it('rejects duplicate, legacy SHA-256, or malformed accounts', async () => {
		const hash = await hashPasswordScrypt('secret');
		const legacyHash = sha256Hex('secret');
		expect(parseAccounts('')).toBeNull();
		expect(parseAccounts(JSON.stringify({
			parent: { username: 'parent-01', passwordHash: legacyHash },
			student: { username: 'student-01', passwordHash: hash },
		}))).toBeNull();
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

	it('skips OIDC auth headers on plain http runner URLs', async () => {
		const getAuthHeaders = vi.fn(async () => ({ Authorization: 'Bearer should-not-run' }));
		const seenHeaders: Record<string, string>[] = [];
		const client = createRunnerClient('http://127.0.0.1:8090', {
			getAuthHeaders,
			fetchImpl: async (_input, init) => {
				seenHeaders.push((init?.headers ?? {}) as Record<string, string>);
				return new Response(JSON.stringify({ code: 'x = 1\n', line: null }), {
					status: 200,
					headers: { 'Content-Type': 'application/json' },
				});
			},
		});
		expect(await client.format({ code: 'x=1' })).toEqual({ code: 'x = 1\n', line: null });
		expect(getAuthHeaders).not.toHaveBeenCalled();
		expect(seenHeaders[0].Authorization).toBeUndefined();
	});

	it.each([
		{
			name: 'HTTP 400 maps to 400 invalid_input with fixed Russian message and logs detail',
			response: () => new Response(JSON.stringify({ error: 'bad syntax payload' }), { status: 400 }),
			wantStatus: 400,
			wantCode: 'invalid_input',
			wantMsg: 'Ошибка проверки запроса в сервисе Python.',
			wantLoggedErr: 'bad syntax payload',
		},
		{
			name: 'HTTP 422 maps to 503 runner_unavailable and logs detail',
			response: () => new Response(JSON.stringify({ error: 'unprocessable' }), { status: 422 }),
			wantStatus: 503,
			wantCode: 'runner_unavailable',
			wantLoggedErr: 'unprocessable',
		},
		{
			name: 'HTTP 413 maps to 413 too_large with fixed Russian message',
			response: () => new Response(JSON.stringify({ error: 'payload too large' }), { status: 413 }),
			wantStatus: 413,
			wantCode: 'too_large',
			wantMsg: 'Файл или запрос слишком большой.',
		},
		{
			name: 'HTTP 500 maps to 503 runner_unavailable',
			response: () => new Response(JSON.stringify({ error: 'boom' }), { status: 500 }),
			wantStatus: 503,
			wantCode: 'runner_unavailable',
		},
		{
			name: 'non-JSON response maps to 503 runner_unavailable',
			response: () => new Response('<html>502 Bad Gateway</html>', { status: 200 }),
			wantStatus: 503,
			wantCode: 'runner_unavailable',
		},
		{
			name: 'schema-invalid JSON response maps to 503 runner_unavailable',
			response: () => new Response(JSON.stringify({ wrongField: 123 }), { status: 200 }),
			wantStatus: 503,
			wantCode: 'runner_unavailable',
		},
	])('createRunnerClient error handling: $name', async ({ response, wantStatus, wantCode, wantMsg, wantLoggedErr }) => {
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const client = createRunnerClient('http://127.0.0.1:8090', {
				fetchImpl: async () => response(),
			});
			const err = await client.format({ code: 'x=1' }).catch(e => e);
			expect(err).toMatchObject({
				status: wantStatus,
				code: wantCode,
				...(wantMsg ? { message: wantMsg } : {}),
			});
			const logged = errSpy.mock.calls.map(args => (JSON.parse(String(args[0])) as { err?: string }).err);
			expect(logged).toEqual(wantLoggedErr ? [wantLoggedErr] : []);
		} finally {
			errSpy.mockRestore();
		}
	});

	it('maps internal /check HTTP 413 to 503 runner_unavailable and separates referenceEval from referenceGenerate', async () => {
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const check413Client = createRunnerClient('http://127.0.0.1:8090', {
				fetchImpl: async () => new Response(JSON.stringify({ error: 'too big' }), { status: 413 }),
			});
			await expect(
				check413Client.check({
					spec: { mode: 'stdio' },
					items: [{ input: '1', expected: '1', output: '1' }],
				}),
			).rejects.toMatchObject({ status: 503, code: 'runner_unavailable' });
			expect(errSpy).toHaveBeenCalledTimes(1);
		} finally {
			errSpy.mockRestore();
		}

		const refClient = createRunnerClient('http://127.0.0.1:8090', {
			fetchImpl: async (_input, init) => {
				const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
				if ('generateSeed' in body) {
					return new Response(JSON.stringify({ cases: [{ input: '1', expected: '2' }] }), { status: 200 });
				}
				return new Response(
					JSON.stringify({ results: [{ expected: '2', validationError: null, error: null }] }),
					{ status: 200 },
				);
			},
		});
		expect(
			await refClient.referenceEval({ referenceCode: 'print(2)', spec: { mode: 'stdio' }, inputs: ['1'] }),
		).toEqual({ results: [{ expected: '2', validationError: null, error: null }] });
		expect(
			await refClient.referenceGenerate({ referenceCode: 'print(2)', spec: { mode: 'stdio' }, generateSeed: 7 }),
		).toEqual({ cases: [{ input: '1', expected: '2' }] });
	});

	it('maps OIDC header failure to 503 and propagates caller AbortSignal during fetch and body read', async () => {
		const oidcFail = createRunnerClient('https://runner.example.run.app', {
			getAuthHeaders: async () => {
				throw new Error('metadata server down');
			},
			fetchImpl: async () => new Response('{}', { status: 200 }),
		});
		await expect(oidcFail.format({ code: 'x=1' })).rejects.toMatchObject({
			status: 503,
			code: 'runner_unavailable',
		});

		const abortFetch = new AbortController();
		const abortErr = new Error('client disconnected');
		const fetchAbortClient = createRunnerClient('http://127.0.0.1:8090', {
			fetchImpl: async () => {
				abortFetch.abort(abortErr);
				throw abortErr;
			},
		});
		await expect(fetchAbortClient.format({ code: 'x=1' }, abortFetch.signal)).rejects.toBe(abortErr);

		const abortBody = new AbortController();
		const bodyAbortErr = new Error('aborted during body read');
		const bodyAbortClient = createRunnerClient('http://127.0.0.1:8090', {
			fetchImpl: async () =>
				({
					status: 200,
					ok: true,
					json: async () => {
						abortBody.abort(bodyAbortErr);
						throw bodyAbortErr;
					},
				}) as unknown as Response,
		});
		await expect(bodyAbortClient.format({ code: 'x=1' }, abortBody.signal)).rejects.toBe(bodyAbortErr);
	});

	it('coalesces concurrent singleflight calls and avoids unhandled rejections on abort', async () => {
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

		// Pre-aborted signal must not start fn() at all.
		const preAborted = new AbortController();
		preAborted.abort(new Error('already cancelled'));
		const neverRun = vi.fn(async () => 'nope');
		await expect(client.singleflight('pre-aborted', neverRun, preAborted.signal)).rejects.toThrow('already cancelled');
		expect(neverRun).not.toHaveBeenCalled();

		// Mid-flight caller abort followed by rejection of fn() must not produce an unhandledRejection event.
		const unhandled: unknown[] = [];
		const onUnhandled = (reason: unknown) => unhandled.push(reason);
		process.on('unhandledRejection', onUnhandled);
		try {
			const midAbort = new AbortController();
			const flight = client.singleflight(
				'mid-abort',
				async () => {
					await new Promise(resolve => setTimeout(resolve, 15));
					throw new Error('upstream boom');
				},
				midAbort.signal,
			);
			midAbort.abort(new Error('gone'));
			await expect(flight).rejects.toThrow('gone');
			await new Promise(resolve => setTimeout(resolve, 35));
			expect(unhandled).toEqual([]);
		} finally {
			process.off('unhandledRejection', onUnhandled);
		}
	});

	it('destroys dirty pg client on failed ROLLBACK or withClient markDirty', async () => {
		const releaseArgs: unknown[] = [];
		const fakePool = {
			on: vi.fn(),
			query: vi.fn(),
			end: vi.fn(async () => {}),
			connect: vi.fn(async () => ({
				query: vi.fn(async (sql: string) => {
					if (sql === 'ROLLBACK') throw new Error('socket dead');
					return { rows: [], rowCount: 0 };
				}),
				release: (err?: unknown) => {
					releaseArgs.push(err);
				},
			})),
		};
		const wrapped = wrapPool(fakePool as never);

		await expect(
			wrapped.tx(async () => {
				throw new Error('tx failure');
			}),
		).rejects.toThrow('tx failure');
		expect(releaseArgs[0]).toBe(true);

		await wrapped.withClient(async (_client, markDirty) => {
			markDirty();
		});
		expect(releaseArgs[1]).toBe(true);
	});
});

let cachedContent: ContentStore | null = null;
async function getSharedContent(): Promise<ContentStore> {
	if (!cachedContent) {
		cachedContent = await loadContentStore(resolveContentDir());
	}
	return cachedContent;
}

describe('static handler, shell, and app probes', () => {
	const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-static-'));
	mkdirSync(path.join(tmpDir, 'assets', 'katex', 'fonts'), { recursive: true });
	mkdirSync(path.join(tmpDir, 'music'), { recursive: true });
	writeFileSync(
		path.join(tmpDir, 'index.html'),
		'<!doctype html><html lang="ru"><head><title>__PAGE_TITLE__</title><meta name="description" content="__PAGE_DESCRIPTION__"><!--__HEAD_META__--><meta name="csp-nonce" nonce="__CSP_NONCE__"><script nonce="__CSP_NONCE__">__INLINE_THEME_SCRIPT__</script><!--__SESSION_SCRIPT__--></head><body><div id="root"></div><script type="module" src="/assets/main-abc.js"></script></body></html>',
	);
	writeFileSync(path.join(tmpDir, 'favicon.svg'), '<svg></svg>');
	writeFileSync(path.join(tmpDir, 'assets', 'main-abc.js'), 'console.log("ok");');
	writeFileSync(path.join(tmpDir, 'assets', 'icon.svg'), '<svg></svg>');
	writeFileSync(path.join(tmpDir, 'assets', 'katex', 'katex.min.css'), '.katex{}');
	writeFileSync(path.join(tmpDir, 'assets', 'katex', 'fonts', 'KaTeX_Main-Regular.woff2'), 'wOF2');
	writeFileSync(path.join(tmpDir, 'music', 'track.mp3'), '0123456789');

	afterAll(() => {
		rmSync(tmpDir, { recursive: true, force: true });
	});

	it('serves immutable Vite assets, music headers with byte ranges, HEAD without body, and strict SVG-only CSP', async () => {
		const handler = createStaticHandler(tmpDir);

		const js = await handler.serve(new Request('https://redlamp.me/assets/main-abc.js'), '/assets/main-abc.js');
		expect(js.status).toBe(200);
		expect(js.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
		expect(js.headers.get('content-security-policy')).toBeNull();

		const headJs = await handler.serve(
			new Request('https://redlamp.me/assets/main-abc.js', { method: 'HEAD' }),
			'/assets/main-abc.js',
		);
		expect(headJs.status).toBe(200);
		expect(headJs.headers.get('content-length')).toBe(String(Buffer.byteLength('console.log("ok");')));
		expect(await headJs.text()).toBe('');

		const svg = await handler.serve(new Request('https://redlamp.me/assets/icon.svg'), '/assets/icon.svg');
		expect(svg.status).toBe(200);
		expect(svg.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
		expect(svg.headers.get('content-security-policy')).toBe(SVG_CSP);

		const katexCss = await handler.serve(
			new Request('https://redlamp.me/assets/katex/katex.min.css'),
			'/assets/katex/katex.min.css',
		);
		expect(katexCss.status).toBe(200);
		expect(katexCss.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');

		const katexFont = await handler.serve(
			new Request('https://redlamp.me/assets/katex/fonts/KaTeX_Main-Regular.woff2'),
			'/assets/katex/fonts/KaTeX_Main-Regular.woff2',
		);
		expect(katexFont.status).toBe(200);
		expect(katexFont.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');

		const mp3 = await handler.serve(
			new Request('https://redlamp.me/music/track.mp3', { headers: { Range: 'bytes=2-5' } }),
			'/music/track.mp3',
		);
		expect(mp3.status).toBe(206);
		expect(mp3.headers.get('cache-control')).toBe('public, max-age=86400');
		expect(mp3.headers.get('content-range')).toBe('bytes 2-5/10');
		expect(mp3.headers.get('content-length')).toBe('4');
		expect(mp3.headers.get('content-security-policy')).toBeNull();
		expect(await mp3.text()).toBe('2345');

		const headMp3Range = await handler.serve(
			new Request('https://redlamp.me/music/track.mp3', { method: 'HEAD', headers: { Range: 'bytes=2-5' } }),
			'/music/track.mp3',
		);
		expect(headMp3Range.status).toBe(206);
		expect(headMp3Range.headers.get('content-range')).toBe('bytes 2-5/10');
		expect(headMp3Range.headers.get('content-length')).toBe('4');
		expect(await headMp3Range.text()).toBe('');

		const missingAsset = await handler.serve(new Request('https://redlamp.me/assets/nope.js'), '/assets/nope.js');
		expect(missingAsset.status).toBe(404);
		expect(missingAsset.headers.get('content-type')).toBe('text/plain; charset=utf-8');

		const htmlBlocked = await handler.serve(new Request('https://redlamp.me/index.html'), '/index.html');
		expect(htmlBlocked.status).toBe(404);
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

	it('renders fresh per-request CSP nonces with frame-src none and X-Frame-Options DENY', async () => {
		const repoRoot = path.resolve(import.meta.dirname, '..', '..');
		const renderer = createShellRenderer(repoRoot);
		const res1 = renderer.render({ pathname: '/', origin: 'https://redlamp.me', method: 'GET' });
		const res2 = renderer.render({ pathname: '/', origin: 'https://redlamp.me', method: 'GET' });
		const csp1 = res1.headers.get('content-security-policy') ?? '';
		const csp2 = res2.headers.get('content-security-policy') ?? '';
		expect(csp1).not.toBe(csp2);
		expect(csp1).toContain("frame-src 'none'");
		expect(csp1).toContain("frame-ancestors 'none'");
		expect(res1.headers.get('x-frame-options')).toBe('DENY');
		expect(res1.headers.get('cache-control')).toBe('private, no-store');
		expect(res1.headers.get('permissions-policy')).toBe('geolocation=(), microphone=(self), camera=()');

		const noncePrefix = "script-src 'self' 'nonce-";
		const nonceStart = csp1.indexOf(noncePrefix);
		expect(nonceStart).toBeGreaterThan(-1);
		const nonceEnd = csp1.indexOf("'", nonceStart + noncePrefix.length);
		const nonce = csp1.slice(nonceStart + noncePrefix.length, nonceEnd);
		expect(Buffer.from(nonce, 'base64').byteLength).toBe(16);
		expect(csp1).toContain(`style-src 'self' 'nonce-${nonce}'`);

		const homeHtml = await res1.text();
		expect(homeHtml).toContain(`<meta name="csp-nonce" nonce="${nonce}" />`);
		expect(homeHtml).toContain(`<script nonce="${nonce}">${INLINE_THEME_SCRIPT}</script>`);
		expect(homeHtml).toContain('<link rel="canonical" href="https://redlamp.me/" />');
		for (const marker of [
			'__CSP_NONCE__',
			'__PAGE_TITLE__',
			'__PAGE_DESCRIPTION__',
			'<!--__HEAD_META__-->',
			'__INLINE_THEME_SCRIPT__',
			'<!--__SESSION_SCRIPT__-->',
		]) {
			expect(homeHtml).not.toContain(marker);
		}

		const authed = renderer.render({
			pathname: '/leetcode',
			method: 'GET',
			user: { role: 'student', username: 'kid' },
		});
		const body = await authed.text();
		expect(body).toContain('<script id="session" type="application/json">{"role":"student","username":"kid"}</script>');
		expect(authed.headers.get('x-frame-options')).toBe('DENY');
	});

	it('serves SPA routes, 301 legacy redirects, /live, /ready, CSRF checks, and login shell via createApp', async () => {
		const content = await getSharedContent();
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
		const app = createApp({
			ctx,
			staticHandler: createStaticHandler(tmpDir),
			shellRenderer: createShellRenderer(tmpDir),
		});

		const live = await app.request('https://redlamp.me/live');
		expect(live.status).toBe(200);
		expect(await live.text()).toBe('ok\n');

		const ready = await app.request('https://redlamp.me/ready');
		expect(ready.status).toBe(200);

		const home = await app.request('https://redlamp.me/');
		expect(home.status).toBe(200);
		expect(home.headers.get('x-frame-options')).toBe('DENY');
		expect(home.headers.get('content-security-policy')).toContain("frame-src 'none'");

		const tool = await app.request('https://redlamp.me/tools/word-ladder');
		expect(tool.status).toBe(200);
		expect(await tool.text()).toContain('Word Ladder: Graph и BFS');

		const legacyCases: [string, string][] = [
			['/index.html', '/'],
			['/word_ladder_visualizer', '/tools/word-ladder'],
			['/word-ladder.html', '/tools/word-ladder'],
			['/tools/word-ladder.html?q=1', '/tools/word-ladder?q=1'],
			['/mathtools/primefactorization', '/tools/prime-factorization'],
			['/prime-factorization.html', '/tools/prime-factorization'],
			['/tools/prime-factorization.html', '/tools/prime-factorization'],
		];
		for (const [from, to] of legacyCases) {
			const res = await app.request(`https://redlamp.me${from}`);
			expect(res.status, `legacy redirect for ${from}`).toBe(301);
			expect(res.headers.get('location')).toBe(to);
		}

		const page404 = await app.request('https://redlamp.me/404');
		expect(page404.status).toBe(200);
		expect(page404.headers.get('x-robots-tag')).toBe('noindex, nofollow');

		const missing = await app.request('https://redlamp.me/nonexistent-page');
		expect(missing.status).toBe(404);
		expect(missing.headers.get('content-security-policy')).toContain("frame-src 'none'");

		const csrf = await app.request('https://redlamp.me/leetcode/api/session', {
			method: 'POST',
			headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
			body: '{}',
		});
		expect(csrf.status).toBe(403);
		expect(csrf.headers.get('x-frame-options')).toBe('DENY');

		const login = await app.request('https://redlamp.me/leetcode/login');
		expect(login.status).toBe(200);
		expect(login.headers.get('x-robots-tag')).toBe('noindex, nofollow');
		expect(login.headers.get('x-frame-options')).toBe('DENY');

		const parentHash = await hashPasswordScrypt('parent-secret');
		const studentHash = await hashPasswordScrypt('student-secret');
		const accounts = parseAccounts(JSON.stringify({
			parent: { username: 'parent-user', passwordHash: parentHash },
			student: { username: 'student-user', passwordHash: studentHash },
		}));
		if (!accounts) throw new Error('expected valid accounts');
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
		const authedApp = createApp({
			ctx: { ...ctx, db: authDb, accounts },
			staticHandler: createStaticHandler(tmpDir),
			shellRenderer: createShellRenderer(tmpDir),
		});
		const unauthNotebook = await authedApp.request('https://redlamp.me/leetcode/problems?due=2026-10-07');
		expect(unauthNotebook.status).toBe(302);
		expect(unauthNotebook.headers.get('location')).toBe('/leetcode/login?return=%2Fleetcode%2Fproblems%3Fdue%3D2026-10-07');
		expect(unauthNotebook.headers.get('x-robots-tag')).toBe('noindex, nofollow');
		expect(unauthNotebook.headers.get('x-frame-options')).toBe('DENY');

		const authedNotebook = await authedApp.request('https://redlamp.me/leetcode/problems', {
			headers: { Cookie: `${SITE_COOKIE}=${token}` },
		});
		expect(authedNotebook.status).toBe(200);
		expect(authedNotebook.headers.get('x-frame-options')).toBe('DENY');
		expect(authedNotebook.headers.get('content-security-policy')).toContain("frame-src 'none'");
		expect(await authedNotebook.text()).toContain('"username":"student-user"');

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

		// Aborted client request returns 499 silently without logging an error.
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const ac = new AbortController();
			const abortDb: DbPool = {
				...authDb,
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
					ac.abort(new Error('client closed'));
					throw new Error('aborted');
				},
			};
			const abortApp = createApp({
				ctx: { ...ctx, db: abortDb, accounts },
				staticHandler: createStaticHandler(tmpDir),
			});
			const abortReq = new Request('https://redlamp.me/leetcode/api/problems', {
				headers: { Cookie: `${SITE_COOKIE}=${token}` },
				signal: ac.signal,
			});
			const abortRes = await abortApp.fetch(abortReq);
			expect(abortRes.status).toBe(499);
			expect(abortRes.headers.get('x-frame-options')).toBe('DENY');
			expect(errSpy).not.toHaveBeenCalled();
		} finally {
			errSpy.mockRestore();
		}
	}, 30_000);
});

describe('content store loading', () => {
	function writeJson(filePath: string, value: unknown): void {
		mkdirSync(path.dirname(filePath), { recursive: true });
		writeFileSync(filePath, JSON.stringify(value));
	}

	function createMinimalContentFixture(rootDir: string): void {
		writeJson(path.join(rootDir, 'topics.json'), {
			topics: [{ name: 'Arrays', aliases: ['arr'] }],
			contextualAliases: [{ alias: 'search', slugs: ['set-task'], canonical: 'Arrays' }],
		});
		writeJson(path.join(rootDir, 'glossary.json'), {
			entries: [{ id: 'invariant', tip: 'Подсказка.', rule: { stems: ['инвариант'] } }],
			auditTerms: [{ id: 'invariant', rule: { stems: ['инвариант'] } }],
		});

		const problems = [
			{
				slug: 'set-task',
				title: 'Set Task',
				source: { kind: 'custom', attribution: 'Custom' },
				pools: ['set'],
				difficulty: 'easy',
				topics: ['Arrays'],
				teaser: 'Short teaser',
				hints: [],
				spec: { mode: 'call', method: 'solve' },
			},
			{
				slug: 'contest-poleno-task',
				title: 'Contest Task',
				source: { kind: 'olympiad', attribution: 'Test Olympiad' },
				pools: ['contest', 'poleno'],
				difficulty: 'easy',
				rating: 800,
				ratingBand: 'easy',
				topics: ['Arrays'],
				teaser: 'Short teaser',
				hints: [],
				spec: { mode: 'stdio' },
			},
			{
				slug: 'topka-task',
				title: 'Topka Task',
				source: { kind: 'custom', attribution: 'Custom' },
				pools: ['topka'],
				difficulty: 'easy',
				topics: ['Arrays'],
				teaser: 'Short teaser',
				hints: [],
				spec: { mode: 'stdio' },
			},
		];
		for (const problem of problems) {
			const pDir = path.join(rootDir, 'problems', problem.slug);
			writeJson(path.join(pDir, 'problem.json'), problem);
			writeJson(path.join(pDir, 'tests.json'), {
				examples: [{ input: '1', expected: '1' }],
				standard: [{ input: '1', expected: '1' }],
				hidden: [{ input: '1', expected: '1' }],
			});
			writeJson(path.join(pDir, 'figures.json'), []);
			writeFileSync(path.join(pDir, 'statement.md'), `${problem.slug} statement with инвариант.`);
			writeFileSync(path.join(pDir, 'editorial.md'), `${problem.slug} editorial.`);
			writeFileSync(path.join(pDir, 'starter.py'), 'def solve(x):\n    return x\n');
			writeFileSync(path.join(pDir, 'reference.py'), 'def solve(x):\n    return x\n');
		}

		const links = [
			{ title: 'L1', url: 'https://example.com/1', source: 'Example' },
			{ title: 'L2', url: 'https://example.com/2', source: 'Example' },
			{ title: 'L3', url: 'https://example.com/3', source: 'Example' },
		];
		const quiz = {
			cards: Array.from({ length: 6 }, (_, i) => ({
				id: `c${i}`,
				type: 'short',
				prompt: `Q${i}`,
				answer: String(i),
				explain: `E${i}`,
				wrongHint: `H${i}`,
			})),
		};

		const setDir = path.join(rootDir, 'sets', 'intro');
		writeJson(path.join(setDir, 'set.json'), {
			slug: 'intro',
			order: 1,
			group: 'Basics',
			title: 'Intro Set',
			summary: 'Summary.',
			topics: ['Arrays'],
			chapters: [
				{
					number: 1,
					slug: 'ch1',
					title: 'Ch 1',
					summary: 'Ch summary.',
					file: 'ch1.md',
					figures: 'ch1.figs.json',
					quiz: 'ch1.quiz.json',
					prerequisites: [],
					tasks: ['set-task'],
					links,
				},
			],
		});
		writeFileSync(path.join(setDir, 'ch1.md'), 'Intro lesson.');
		writeJson(path.join(setDir, 'ch1.figs.json'), []);
		writeJson(path.join(setDir, 'ch1.quiz.json'), quiz);

		writeJson(path.join(rootDir, 'tours', 'tour-1.json'), {
			slug: 'tour-1',
			order: 1,
			year: '2025/2026',
			title: 'Tour 1',
			source: 'Test Olympiad',
			problems: [{ letter: 'A', slug: 'contest-poleno-task' }],
		});

		const topkaDir = path.join(rootDir, 'topka', 'topka-intro');
		writeJson(path.join(topkaDir, 'set.json'), {
			slug: 'topka-intro',
			order: 1,
			group: 'Olympiad',
			title: 'Topka Intro',
			summary: 'Summary.',
			topics: ['Arrays'],
			chapters: [
				{
					number: 1,
					slug: 'ch1',
					title: 'Topka Ch 1',
					summary: 'Topka ch summary.',
					file: 'ch1.md',
					figures: 'ch1.figs.json',
					quiz: 'ch1.quiz.json',
					prerequisites: [],
					tasks: ['topka-task'],
					polenoTasks: ['contest-poleno-task'],
					links,
				},
			],
		});
		writeFileSync(path.join(topkaDir, 'ch1.md'), 'Topka lesson.');
		writeJson(path.join(topkaDir, 'ch1.figs.json'), []);
		writeJson(path.join(topkaDir, 'ch1.quiz.json'), quiz);
	}

	it('loads all problems, sets, decks, bank problems, and Poleno tours matching disk layout', async () => {
		const contentDir = resolveContentDir();
		const diskProblems = readdirSync(path.join(contentDir, 'problems'), { withFileTypes: true }).filter(e =>
			e.isDirectory(),
		).length;
		const diskSets = readdirSync(path.join(contentDir, 'sets'), { withFileTypes: true }).filter(e =>
			e.isDirectory(),
		).length;
		const diskTours = readdirSync(path.join(contentDir, 'tours')).filter(name => name.endsWith('.json')).length;
		const diskTopkaSets = readdirSync(path.join(contentDir, 'topka'), { withFileTypes: true }).filter(e =>
			e.isDirectory(),
		).length;

		const store = await getSharedContent();
		expect(store.problems.length).toBeGreaterThanOrEqual(1);
		expect(store.problems.length).toBe(diskProblems);
		expect(store.sets.length).toBeGreaterThanOrEqual(1);
		expect(store.sets.length).toBe(diskSets);
		expect(store.topkaSets.length).toBe(diskTopkaSets);
		expect(store.topkaDecks.length).toBeGreaterThanOrEqual(store.topkaSets.length);
		expect(store.decks.length).toBeGreaterThanOrEqual(store.sets.length);
		expect(store.bank.length).toBeGreaterThanOrEqual(1);
		expect(store.poleno.length).toBeGreaterThanOrEqual(1);
		expect(store.poleno.length).toBe(diskTours);
		expect(store.poleno[0].year).toBe('2025/2026');
		expect(store.polenoBySlug.get('ro26-1a')?.checkerCode).toBeTruthy();
		expect(store.getSet('graphs')?.order).toBe(14);
		expect(store.getSet('kruskal-mst')?.order).toBe(15);
		expect(store.getProblem('dsu-basics-practice')?.url).toBeNull();
		expect(store.getProblem('dsu-basics-practice')?.label).toBe('Тренажёр');
		expect(store.getSet('graphs')?.chapters[0].links.some(l => l.url === 'https://redlamp.me/tools/word-ladder')).toBe(
			true,
		);
		expect(
			store.getSet('modular-arithmetic')?.chapters[2].links.some(
				l => l.url === 'https://redlamp.me/tools/prime-factorization',
			),
		).toBe(true);
		expect(store.getProblem('course-schedule-ii')?.checkerCode).toBeTruthy();
		expect(store.getSetTask('course-schedule-ii')?.spec.checker).toBe('course-schedule-ii');
		expect(store.getProblem('topka-range-and-practice')?.checkerCode).toBeTruthy();
		expect(store.getSetTask('topka-range-and-practice')?.spec.checker).toBe('topka-range-and-practice');
		expect(store.normalizeTopics(['Хеш-таблица'])).toEqual(['Hash Table']);
		expect(store.normalizeTopics(['перебор'], 'n-queens')).toEqual(['Backtracking']);
		expect(store.normalizeTopics(['сортировка подсчётом'], 'top-k-frequent-words')).toEqual(['Bucket Sort']);
		expect(store.getSet('two-pointers')?.chapters[0].lessonHtml).toContain('<p class="lead">');
		expect(store.getSet('complexity')?.chapters[0].lessonHtml).toContain('data-exercise="scan-count"');
		expect(store.getProblem('cf-750-a')?.statementHtml).toContain('20:00');
		expect(store.getEditorial('cf-1742-a')?.html).toContain(
			'<p class="small">Разбор основан на разборе задачи с Codeforces из набора open-r1/codeforces (CC BY 4.0).</p>',
		);
		expect(store.getEditorial('3sum')?.html).not.toContain('<p class="small">');
		expect(store.getEditorial('3sum')?.figures[0].frames[0].rows[0].pointers).toEqual({ i: 0, l: 1, r: 5 });
	}, 30_000);

	it('builds base and contextual topic normalization from the runtime TopicsFile argument', () => {
		const normalize = createTopicsNormalizer({
			topics: [
				{ name: 'Custom Graph', aliases: ['cg', 'Хеш-таблица'] },
			],
			contextualAliases: [
				{ alias: 'перебор', slugs: ['custom-task'], canonical: 'Custom Search' },
			],
		});

		expect(normalize(['  Хеш-таблица ', 'cg'])).toEqual(['Custom Graph']);
		expect(normalize(['BFS'])).toEqual(['BFS']);
		expect(normalize(['перебор'], 'custom-task')).toEqual(['Custom Search']);
		expect(normalize(['перебор'], 'other-task')).toEqual(['перебор']);
	});

	it('defers and memoizes Markdown HTML rendering across all lazy getters', async () => {
		const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-lazy-'));
		const fixtureDir = path.join(tmpDir, 'content');
		const bundlePath = path.join(tmpDir, CONTENT_BUNDLE_FILENAME);
		const renderSpy = vi.mocked(renderMarkdownToHtml);
		try {
			createMinimalContentFixture(fixtureDir);
			renderSpy.mockClear();

			writeContentBundle(fixtureDir, bundlePath);
			expect(JSON.parse(readFileSync(bundlePath, 'utf8')).version).toBe(CONTENT_BUNDLE_VERSION);
			expect(renderSpy).toHaveBeenCalledTimes(0);

			await loadContentStore(fixtureDir);
			expect(renderSpy).toHaveBeenCalledTimes(0);

			const store = await loadContentStore(bundlePath);
			expect(renderSpy).toHaveBeenCalledTimes(0);

			const setTask = store.getProblem('set-task');
			const topkaTask = store.getProblem('topka-task');
			if (!setTask || !topkaTask) {
				throw new Error('expected fixture problems in store');
			}
			const reads = [
				{ read: () => setTask.statementHtml, expectedCalls: 1 },
				{ read: () => store.sets[0].chapters[0].tasks[0].statement, expectedCalls: 1 },
				{ read: () => setTask.editorial.html, expectedCalls: 2 },
				{ read: () => store.sets[0].chapters[0].lessonHtml, expectedCalls: 3 },
				{ read: () => store.topkaSets[0].chapters[0].lessonHtml, expectedCalls: 4 },
				{ read: () => store.bank[0].statement, expectedCalls: 5 },
				{ read: () => store.poleno[0].problems[0].statement, expectedCalls: 5 },
				{ read: () => topkaTask.statementHtml, expectedCalls: 6 },
			];
			for (const entry of reads) {
				const first = entry.read();
				const second = entry.read();
				expect(second).toBe(first);
				expect(renderSpy).toHaveBeenCalledTimes(entry.expectedCalls);
			}
		} finally {
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});

	it('loads minimal fixture identically from raw directory, bundle file, and bundle directory', async () => {
		const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-bundle-modes-'));
		const fixtureDir = path.join(tmpDir, 'content');
		const bundleDir = path.join(tmpDir, 'bundle');
		const bundlePath = path.join(bundleDir, CONTENT_BUNDLE_FILENAME);
		try {
			createMinimalContentFixture(fixtureDir);
			writeContentBundle(fixtureDir, bundlePath);

			const raw = await loadContentStore(fixtureDir);
			const cases = [
				{ mode: 'bundle file', target: bundlePath },
				{ mode: 'bundle dir', target: bundleDir },
				{ mode: 'raw dir', target: fixtureDir },
			];
			const snapshot = (store: ContentStore, mode: string) => ({
				mode,
				problems: store.problems.map(p => p.slug),
				sets: store.sets.map(s => s.slug),
				topkaSets: store.topkaSets.map(s => s.slug),
				decks: store.decks.map(d => d.slug),
				topkaDecks: store.topkaDecks.map(d => d.slug),
				bank: store.bank.map(p => p.slug),
				poleno: store.poleno.map(t => t.slug),
				topkaPolenoTasks: store.topkaSets[0].chapters[0].polenoTaskSlugs,
				topkaLesson: store.topkaSets[0].chapters[0].lessonHtml,
			});

			for (const tc of cases) {
				const actual = await loadContentStore(tc.target);
				expect(snapshot(actual, tc.mode)).toEqual(snapshot(raw, tc.mode));
			}
		} finally {
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});

	it('writes and loads a real-corpus bundle directory matching the raw content directory', async () => {
		const contentDir = resolveContentDir();
		const expected = await getSharedContent();
		const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-bundle-'));
		const bundlePath = path.join(tmpDir, CONTENT_BUNDLE_FILENAME);
		try {
			writeContentBundle(contentDir, bundlePath);
			const actual = await loadContentStore(tmpDir);
			expect({
				problems: actual.problems.map(p => p.slug),
				sets: actual.sets.map(s => s.slug),
				topkaSets: actual.topkaSets.map(s => s.slug),
				decks: actual.decks.map(d => d.slug),
				topkaDecks: actual.topkaDecks.map(d => d.slug),
				bank: actual.bank.map(p => p.slug),
				poleno: actual.poleno.map(t => t.slug),
				topkaProblemSlugs: actual.topkaProblemSlugs,
				topkaDeckSlugs: actual.topkaDeckSlugs,
				dictationVocabulary: actual.dictationVocabulary,
				courseChecker: actual.getProblem('course-schedule-ii')?.checkerCode,
				topkaChecker: actual.getProblem('topka-range-and-practice')?.checkerCode,
				topkaPolenoTasks: actual.topkaSets[0].chapters[0].polenoTaskSlugs,
				topkaLesson: actual.topkaSets[0].chapters[0].lessonHtml,
			}).toEqual({
				problems: expected.problems.map(p => p.slug),
				sets: expected.sets.map(s => s.slug),
				topkaSets: expected.topkaSets.map(s => s.slug),
				decks: expected.decks.map(d => d.slug),
				topkaDecks: expected.topkaDecks.map(d => d.slug),
				bank: expected.bank.map(p => p.slug),
				poleno: expected.poleno.map(t => t.slug),
				topkaProblemSlugs: expected.topkaProblemSlugs,
				topkaDeckSlugs: expected.topkaDeckSlugs,
				dictationVocabulary: expected.dictationVocabulary,
				courseChecker: expected.getProblem('course-schedule-ii')?.checkerCode,
				topkaChecker: expected.getProblem('topka-range-and-practice')?.checkerCode,
				topkaPolenoTasks: expected.topkaSets[0].chapters[0].polenoTaskSlugs,
				topkaLesson: expected.topkaSets[0].chapters[0].lessonHtml,
			});
		} finally {
			rmSync(tmpDir, { recursive: true, force: true });
		}
	}, 30_000);

	it('resolves content bundle files, directories, CONTENT_DIR precedence, and invalid inputs', () => {
		const contentDir = resolveContentDir();
		const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-content-resolve-'));
		const bundleDir = path.join(tmpDir, 'bundle');
		const bundlePath = path.join(bundleDir, CONTENT_BUNDLE_FILENAME);
		const emptyDir = path.join(tmpDir, 'empty');
		const textFile = path.join(tmpDir, 'notes.txt');
		const missingPath = path.join(tmpDir, 'does-not-exist');
		const prevEnv = process.env.CONTENT_DIR;
		try {
			mkdirSync(bundleDir, { recursive: true });
			mkdirSync(emptyDir, { recursive: true });
			writeFileSync(bundlePath, '{}');
			writeFileSync(textFile, 'not json');

			const bundleFileCases = [
				{ input: bundlePath, expected: bundlePath },
				{ input: bundleDir, expected: bundlePath },
				{ input: contentDir, expected: null },
				{ input: missingPath, expected: null },
				{ input: textFile, expected: null },
				{ input: emptyDir, expected: null },
			];
			for (const tc of bundleFileCases) {
				expect(resolveContentBundleFile(tc.input)).toBe(tc.expected);
			}

			const resolveCases = [
				{ env: undefined, explicit: bundlePath, expected: bundlePath },
				{ env: undefined, explicit: bundleDir, expected: bundleDir },
				{ env: undefined, explicit: contentDir, expected: contentDir },
				{ env: undefined, explicit: '', expected: contentDir },
				{ env: bundleDir, explicit: undefined, expected: bundleDir },
				{ env: bundlePath, explicit: undefined, expected: bundlePath },
				{ env: bundleDir, explicit: contentDir, expected: contentDir },
				{ env: missingPath, explicit: undefined, expected: contentDir },
			];
			for (const tc of resolveCases) {
				if (tc.env === undefined) delete process.env.CONTENT_DIR;
				else process.env.CONTENT_DIR = tc.env;
				expect(resolveContentDir(tc.explicit)).toBe(tc.expected);
			}

			process.env.CONTENT_DIR = bundleDir;
			for (const invalid of [missingPath, textFile, emptyDir]) {
				expect(() => resolveContentDir(invalid)).toThrow('content source not found');
			}
		} finally {
			if (prevEnv === undefined) delete process.env.CONTENT_DIR;
			else process.env.CONTENT_DIR = prevEnv;
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});

	it('rejects top-level and nested invalid content bundles via Zod schema validation', async () => {
		const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-invalid-bundle-'));
		const fixtureDir = path.join(tmpDir, 'content');
		const baseBundlePath = path.join(tmpDir, 'base.json');
		try {
			createMinimalContentFixture(fixtureDir);
			writeContentBundle(fixtureDir, baseBundlePath);
			const base = JSON.parse(readFileSync(baseBundlePath, 'utf8')) as Record<string, unknown>;
			const problems = base.problems as Record<string, unknown>[];
			const sets = base.sets as { set: Record<string, unknown>; chapters: { meta: Record<string, unknown> }[] }[];
			const firstProblem = problems[0].problem as Record<string, unknown>;
			const firstProblemWithoutStatement = { ...problems[0] };
			delete firstProblemWithoutStatement.statementMd;

			const invalidPayloads: unknown[] = [
				{ ...base, version: 2 },
				[],
				{ ...base, problems: 'bad' },
				{ ...base, sets: null },
				{ ...base, tours: {} },
				{ ...base, topkaSets: 42 },
				{ ...base, topics: { topics: [] } },
				{ ...base, glossary: { entries: [{}], auditTerms: [] } },
				{ ...base, problems: [firstProblemWithoutStatement] },
				{ ...base, problems: [{ ...problems[0], problem: { ...firstProblem, spec: { mode: 'bogus' } } }] },
				{
					...base,
					sets: [
						{
							...sets[0],
							chapters: [
								{
									...sets[0].chapters[0],
									meta: {
										...sets[0].chapters[0].meta,
										links: [
											{ title: 'Bad', url: 'http://example.com/insecure', source: 'Example' },
											{ title: 'L2', url: 'https://example.com/2', source: 'Example' },
											{ title: 'L3', url: 'https://example.com/3', source: 'Example' },
										],
									},
								},
							],
						},
					],
				},
			];

			for (let i = 0; i < invalidPayloads.length; i++) {
				const filePath = path.join(tmpDir, `invalid-${i}.json`);
				writeFileSync(filePath, JSON.stringify(invalidPayloads[i]));
				await expect(loadContentStore(filePath)).rejects.toThrow('invalid content bundle');
			}
		} finally {
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});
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
	it.skipIf(!testDbUrl)('applies migrations 0001..0010, backfills scoped_own_tests, drops problem_tests, and allows olympiad difficulty', async () => {
		if (!testDbUrl) return;
		const schema = `test_migrate_${Date.now()}_${Math.floor(Math.random() * 100_000)}`;
		const adminPool = openDatabaseUrl(testDbUrl);
		try {
			await adminPool.query(`CREATE SCHEMA ${schema}`);
			const parsed = new URL(testDbUrl);
			parsed.searchParams.set('options', `-c search_path=${schema}`);
			const pool = openDatabaseUrl(parsed.toString());
			try {
				const migDir = resolveMigrationsDir();
				const applied = await applyMigrations(pool, migDir);
				expect(applied).toContain('0001_baseline');
				expect(applied).toContain('0008_unify_a1');
				expect(applied).toContain('0009_cleanup');
				expect(applied).toContain('0010_drop_problem_tests');
				const dropped = await pool.query<{ problem_tests: string | null }>(
					"SELECT to_regclass(format('%I.problem_tests', current_schema()))::text AS problem_tests",
				);
				expect(dropped.rows[0].problem_tests).toBeNull();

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
				// Verify txReadOnly uses REPEATABLE READ READ ONLY isolation.
				const iso = await pool.txReadOnly(async tx => {
					const r1 = await tx.query<{ transaction_isolation: string }>('SHOW transaction_isolation');
					const r2 = await tx.query<{ transaction_read_only: string }>('SHOW transaction_read_only');
					return { isolation: r1.rows[0].transaction_isolation, readOnly: r2.rows[0].transaction_read_only };
				});
				expect(iso).toEqual({ isolation: 'repeatable read', readOnly: 'on' });
			} finally {
				await pool.close();
			}
		} finally {
			await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
			await adminPool.close();
		}
	});

	it.skipIf(!testDbUrl)('upgrades 0001..0008 to 0009_cleanup safely, backfills problem_tests, drops judge_runs, tightens tutor_messages, and preserves problem_tests, sessions, and card_answers', async () => {
		if (!testDbUrl) return;
		const schema = `test_migrate_0009_${Date.now()}_${Math.floor(Math.random() * 100_000)}`;
		const migDir = resolveMigrationsDir();
		const upgradeDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-pre0009-'));
		const adminPool = openDatabaseUrl(testDbUrl);
		try {
			for (const name of readdirSync(migDir)) {
				if (name.endsWith('.sql') && name < '0009_') {
					copyFileSync(path.join(migDir, name), path.join(upgradeDir, name));
				}
			}

			await adminPool.query(`CREATE SCHEMA ${schema}`);
			const parsed = new URL(testDbUrl);
			parsed.searchParams.set('options', `-c search_path=${schema}`);
			const pool = openDatabaseUrl(parsed.toString());
			try {
				const preApplied = await applyMigrations(pool, upgradeDir);
				expect(preApplied).toContain('0008_unify_a1');
				expect(preApplied).not.toContain('0009_cleanup');

				const now = '2026-10-12T10:00:00.000Z';
				const problemId = '11111111-1111-4111-8111-111111111111';
				const existingTestId = '22222222-2222-4222-8222-222222222221';
				const post0008TestId = '22222222-2222-4222-8222-222222222222';
				const sessionHash = 'a'.repeat(64);
				const cardAnswerId = '33333333-3333-4333-8333-333333333331';
				const problemMsgId = '44444444-4444-4444-8444-444444444441';
				const setMsgId = '44444444-4444-4444-8444-444444444442';
				const lessonMsgId = '44444444-4444-4444-8444-444444444443';

				await pool.query(
					`INSERT INTO problems (id, slug, number, title, difficulty, topics, summary, search_text, created_at, updated_at)
					 VALUES ($1, 'two-sum', 1, 'Two Sum', 'easy', ARRAY['Array'], 'Sum', 'sum', $2, $2)`,
					[problemId, now],
				);
				await pool.query(
					'INSERT INTO judge_runs (problem_id, seed, created_at) VALUES ($1, 42, $2)',
					[problemId, now],
				);
				// Seed one row present in both tables and one row written only to problem_tests after 0008.
				await pool.query(
					`INSERT INTO problem_tests (id, problem_id, input, created_at) VALUES ($1, $2, 'already-synced', '2026-10-12T08:00:00.000Z')`,
					[existingTestId, problemId],
				);
				await pool.query(
					`INSERT INTO scoped_own_tests (id, scope, ref, input, created_at) VALUES ($1, 'problem', $2, 'already-synced', '2026-10-12T08:00:00.000Z')`,
					[existingTestId, problemId],
				);
				await pool.query(
					`INSERT INTO problem_tests (id, problem_id, input, created_at) VALUES ($1, $2, 'written-after-0008', '2026-10-12T09:00:00.000Z')`,
					[post0008TestId, problemId],
				);
				await pool.query(
					`INSERT INTO sessions (token_hash, role, credential_fingerprint, created_at, expires_at)
					 VALUES ($1, 'student', 'fp-1', 1700000000000, 1900000000000)`,
					[sessionHash],
				);
				await pool.query(
					`INSERT INTO card_answers (id, card_id, correct, interval_days, answered_on, next_date, created_at)
					 VALUES ($1, 'pc1-c1', true, 3, '2026-10-10', '2026-10-13', $2)`,
					[cardAnswerId, now],
				);
				await pool.query(
					`INSERT INTO tutor_messages (id, context_kind, context_ref, author, body, quote, created_at) VALUES
					 ($1, 'problem', $4, 'student', 'Problem question', NULL, '2026-10-12T09:01:00.000Z'),
					 ($2, 'set', 'two-pointers', 'assistant', 'Set answer', NULL, '2026-10-12T09:02:00.000Z'),
					 ($3, 'lesson', 'legacy-lesson', 'student', 'Legacy lesson note', NULL, '2026-10-12T09:03:00.000Z')`,
					[problemMsgId, setMsgId, lessonMsgId, problemId],
				);

				// Apply only 0009_cleanup.sql on top of the seeded 0008 schema so future 0010+ migrations do not interfere.
				copyFileSync(path.join(migDir, '0009_cleanup.sql'), path.join(upgradeDir, '0009_cleanup.sql'));
				const upgraded = await applyMigrations(pool, upgradeDir);
				expect(upgraded).toEqual(['0009_cleanup']);

				// Verify judge_runs is dropped while problem_tests stays present and drained for rollout and rollback safety.
				const tableState = await pool.query<{
					judge_runs: string | null;
					problem_tests: string | null;
				}>(
					`SELECT to_regclass(format('%I.judge_runs', current_schema()))::text AS judge_runs,
					        to_regclass(format('%I.problem_tests', current_schema()))::text AS problem_tests`,
				);
				expect(tableState.rows[0].judge_runs).toBeNull();
				expect(tableState.rows[0].problem_tests).not.toBeNull();
				expect((await pool.query('SELECT id FROM problem_tests')).rows).toEqual([]);

				// Verify pre-drop backfill preserved both existing and post-0008 problem_tests rows with timestamps and without duplicates.
				const ownRows = await pool.query<{
					id: string;
					scope: string;
					ref: string;
					input: string;
					created_at: Date;
				}>('SELECT id, scope, ref, input, created_at FROM scoped_own_tests ORDER BY id');
				expect(
					ownRows.rows.map(r => ({
						id: r.id,
						scope: r.scope,
						ref: r.ref,
						input: r.input,
						createdAt: r.created_at.toISOString(),
					})),
				).toEqual([
					{
						id: existingTestId,
						scope: 'problem',
						ref: problemId,
						input: 'already-synced',
						createdAt: '2026-10-12T08:00:00.000Z',
					},
					{
						id: post0008TestId,
						scope: 'problem',
						ref: problemId,
						input: 'written-after-0008',
						createdAt: '2026-10-12T09:00:00.000Z',
					},
				]);

				// Verify legacy tutor_messages rows are removed while valid problem and set rows remain.
				const tutorRows = await pool.query<{ id: string; context_kind: string; context_ref: string }>(
					'SELECT id, context_kind, context_ref FROM tutor_messages ORDER BY id',
				);
				expect(tutorRows.rows).toEqual([
					{ id: problemMsgId, context_kind: 'problem', context_ref: problemId },
					{ id: setMsgId, context_kind: 'set', context_ref: 'two-pointers' },
				]);

				// Verify tutor_messages_context_kind_check rejects disallowed context_kind values and accepts problem and set.
				const constraintRow = await pool.query<{ conname: string; def: string }>(
					`SELECT c.conname, pg_get_constraintdef(c.oid) AS def
					 FROM pg_constraint c
					 JOIN pg_class t ON t.oid = c.conrelid
					 JOIN pg_namespace n ON n.oid = t.relnamespace
					 WHERE n.nspname = current_schema()
					   AND t.relname = 'tutor_messages'
					   AND c.conname = 'tutor_messages_context_kind_check'`,
				);
				expect(constraintRow.rows).toHaveLength(1);
				expect(constraintRow.rows[0].def).not.toContain('lesson');

				for (const badKind of ['lesson', 'review', 'contest', 'poleno', 'global']) {
					await expect(
						pool.query(
							`INSERT INTO tutor_messages (id, context_kind, context_ref, author, body, quote, created_at)
							 VALUES ($1, $2, 'ref-1', 'student', 'Invalid kind', NULL, $3)`,
							[crypto.randomUUID(), badKind, now],
						),
					).rejects.toMatchObject({ code: '23514', constraint: 'tutor_messages_context_kind_check' });
				}

				for (const [kind, ref] of [
					['problem', problemId],
					['set', 'two-pointers'],
				] as const) {
					await pool.query(
						`INSERT INTO tutor_messages (id, context_kind, context_ref, author, body, quote, created_at)
						 VALUES ($1, $2, $3, 'student', 'Valid kind', NULL, $4)`,
						[crypto.randomUUID(), kind, ref, now],
					);
				}

				// Verify sessions and card_answers rows remain completely intact.
				const sessionRows = await pool.query<{ token_hash: string; role: string; credential_fingerprint: string }>(
					'SELECT token_hash, role, credential_fingerprint FROM sessions',
				);
				expect(sessionRows.rows).toEqual([
					{ token_hash: sessionHash, role: 'student', credential_fingerprint: 'fp-1' },
				]);
				const cardRows = await pool.query<{ id: string; card_id: string; correct: boolean; interval_days: number }>(
					'SELECT id, card_id, correct, interval_days FROM card_answers',
				);
				expect(cardRows.rows).toEqual([
					{ id: cardAnswerId, card_id: 'pc1-c1', correct: true, interval_days: 3 },
				]);

				// Verify applyMigrations and direct SQL replay of 0009_cleanup.sql are idempotent and do not resurrect deleted own tests.
				expect(await applyMigrations(pool, upgradeDir)).toEqual([]);
				await pool.query("DELETE FROM scoped_own_tests WHERE id = $1 AND scope = 'problem' AND ref = $2", [
					existingTestId,
					problemId,
				]);
				const cleanupSql = readFileSync(path.join(migDir, '0009_cleanup.sql'), 'utf8');
				await pool.query(cleanupSql);
				expect((await pool.query<{ id: string }>('SELECT id FROM scoped_own_tests ORDER BY id')).rows).toEqual([
					{ id: post0008TestId },
				]);
				expect((await pool.query('SELECT id FROM problem_tests')).rows).toEqual([]);
				await pool.query('DROP TABLE problem_tests');
				await pool.query(cleanupSql);
				expect((await pool.query<{ id: string }>('SELECT id FROM scoped_own_tests ORDER BY id')).rows).toEqual([
					{ id: post0008TestId },
				]);
				expect((await pool.query('SELECT token_hash FROM sessions')).rows).toHaveLength(1);
				expect((await pool.query('SELECT id FROM card_answers')).rows).toHaveLength(1);
			} finally {
				await pool.close();
			}
		} finally {
			rmSync(upgradeDir, { recursive: true, force: true });
			await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
			await adminPool.close();
		}
	});

	it.skipIf(!testDbUrl)('upgrades 0001..0009 to 0010_drop_problem_tests, drains late problem_tests rows, drops the table, and preserves sessions and card_answers', async () => {
		if (!testDbUrl) return;
		// Use a mixed-case schema name so the test proves that 0010 quotes current_schema() correctly.
		const schema = `Test_Drop_0010_${Date.now()}_${Math.floor(Math.random() * 100_000)}`;
		const schemaIdent = escapeIdentifier(schema);
		// Put a decoy schema with its own problem_tests table later on search_path so the test proves that 0010 touches only current_schema().
		const decoyIdent = escapeIdentifier(`Decoy_Drop_0010_${Date.now()}_${Math.floor(Math.random() * 100_000)}`);
		const decoyTestId = '22222222-2222-4222-8222-222222222225';
		const migDir = resolveMigrationsDir();
		const upgradeDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-pre0010-'));
		const adminPool = openDatabaseUrl(testDbUrl);
		try {
			for (const name of readdirSync(migDir)) {
				if (name.endsWith('.sql') && name < '0010_') {
					copyFileSync(path.join(migDir, name), path.join(upgradeDir, name));
				}
			}

			await adminPool.query(`CREATE SCHEMA ${schemaIdent}`);
			await adminPool.query(`CREATE SCHEMA ${decoyIdent}`);
			await adminPool.query(`CREATE TABLE ${decoyIdent}.problem_tests (id uuid PRIMARY KEY, input text NOT NULL)`);
			await adminPool.query(`INSERT INTO ${decoyIdent}.problem_tests (id, input) VALUES ($1, 'decoy')`, [decoyTestId]);
			const parsed = new URL(testDbUrl);
			parsed.searchParams.set('options', `-c search_path=${schemaIdent},${decoyIdent}`);
			const pool = openDatabaseUrl(parsed.toString());
			try {
				const currentSchema = await pool.query<{ schema: string }>('SELECT current_schema() AS schema');
				expect(currentSchema.rows[0].schema).toBe(schema);

				const preApplied = await applyMigrations(pool, upgradeDir);
				expect(preApplied).toContain('0009_cleanup');
				expect(preApplied).not.toContain('0010_drop_problem_tests');

				const now = '2026-12-28T10:00:00.000Z';
				const problemId = '11111111-1111-4111-8111-111111111111';
				const lateTestId = '22222222-2222-4222-8222-222222222223';
				const syncedTestId = '22222222-2222-4222-8222-222222222224';
				const sessionHash = 'b'.repeat(64);
				const cardAnswerId = '33333333-3333-4333-8333-333333333332';

				await pool.query(
					`INSERT INTO problems (id, slug, number, title, difficulty, topics, summary, search_text, created_at, updated_at)
					 VALUES ($1, 'two-sum', 1, 'Two Sum', 'easy', ARRAY['Array'], 'Sum', 'sum', $2, $2)`,
					[problemId, now],
				);
				// Seed one late row written only to problem_tests after 0009 and one row that already exists in scoped_own_tests.
				await pool.query(
					`INSERT INTO problem_tests (id, problem_id, input, created_at) VALUES
					 ($1, $3, 'written-after-0009', '2026-12-27T09:00:00.000Z'),
					 ($2, $3, 'stale-legacy-copy', '2026-12-27T08:00:00.000Z')`,
					[lateTestId, syncedTestId, problemId],
				);
				await pool.query(
					`INSERT INTO scoped_own_tests (id, scope, ref, input, created_at) VALUES ($1, 'problem', $2, 'scoped-copy', '2026-12-27T08:00:00.000Z')`,
					[syncedTestId, problemId],
				);
				await pool.query(
					`INSERT INTO sessions (token_hash, role, credential_fingerprint, created_at, expires_at)
					 VALUES ($1, 'student', 'fp-2', 1700000000000, 1900000000000)`,
					[sessionHash],
				);
				await pool.query(
					`INSERT INTO card_answers (id, card_id, correct, interval_days, answered_on, next_date, created_at)
					 VALUES ($1, 'pc1-c2', false, 1, '2026-12-27', '2026-12-28', $2)`,
					[cardAnswerId, now],
				);

				// Apply only 0010_drop_problem_tests.sql on top of the seeded 0009 schema so later migrations do not interfere.
				copyFileSync(path.join(migDir, '0010_drop_problem_tests.sql'), path.join(upgradeDir, '0010_drop_problem_tests.sql'));
				expect(await applyMigrations(pool, upgradeDir)).toEqual(['0010_drop_problem_tests']);

				const expectDropped = async () => {
					const table = await pool.query<{ problem_tests: string | null }>(
						"SELECT to_regclass(format('%I.problem_tests', current_schema()))::text AS problem_tests",
					);
					expect(table.rows[0].problem_tests).toBeNull();
					// No relation (table, primary key index, or problem_tests_problem index), constraint, or row type stays behind.
					const leftovers = await pool.query<{ kind: string; name: string }>(
						`SELECT 'relation' AS kind, c.relname::text AS name
						 FROM pg_class c
						 WHERE c.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = current_schema()) AND left(c.relname, 13) = 'problem_tests'
						 UNION ALL
						 SELECT 'constraint', con.conname::text
						 FROM pg_constraint con
						 WHERE con.connamespace = (SELECT oid FROM pg_namespace WHERE nspname = current_schema()) AND left(con.conname, 13) = 'problem_tests'
						 UNION ALL
						 SELECT 'type', t.typname::text
						 FROM pg_type t
						 WHERE t.typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = current_schema()) AND left(t.typname, 13) = 'problem_tests'`,
					);
					expect(leftovers.rows).toEqual([]);
					const decoyRows = await adminPool.query<{ id: string; input: string }>(
						`SELECT id, input FROM ${decoyIdent}.problem_tests`,
					);
					expect(decoyRows.rows).toEqual([{ id: decoyTestId, input: 'decoy' }]);

					// The late row keeps its original created_at, and the existing scoped_own_tests row wins on conflict.
					const ownRows = await pool.query<{ id: string; scope: string; ref: string; input: string; created_at: Date }>(
						'SELECT id, scope, ref, input, created_at FROM scoped_own_tests ORDER BY id',
					);
					expect(
						ownRows.rows.map(r => ({
							id: r.id,
							scope: r.scope,
							ref: r.ref,
							input: r.input,
							createdAt: r.created_at.toISOString(),
						})),
					).toEqual([
						{ id: lateTestId, scope: 'problem', ref: problemId, input: 'written-after-0009', createdAt: '2026-12-27T09:00:00.000Z' },
						{ id: syncedTestId, scope: 'problem', ref: problemId, input: 'scoped-copy', createdAt: '2026-12-27T08:00:00.000Z' },
					]);

					const sessionRows = await pool.query<{ token_hash: string; role: string; credential_fingerprint: string }>(
						'SELECT token_hash, role, credential_fingerprint FROM sessions',
					);
					expect(sessionRows.rows).toEqual([{ token_hash: sessionHash, role: 'student', credential_fingerprint: 'fp-2' }]);
					const cardRows = await pool.query<{ id: string; card_id: string; correct: boolean; interval_days: number }>(
						'SELECT id, card_id, correct, interval_days FROM card_answers',
					);
					expect(cardRows.rows).toEqual([{ id: cardAnswerId, card_id: 'pc1-c2', correct: false, interval_days: 1 }]);
				};
				await expectDropped();

				// Verify applyMigrations and direct SQL replay of 0010_drop_problem_tests.sql are idempotent.
				expect(await applyMigrations(pool, upgradeDir)).toEqual([]);
				await pool.query(readFileSync(path.join(migDir, '0010_drop_problem_tests.sql'), 'utf8'));
				await expectDropped();
			} finally {
				await pool.close();
			}
		} finally {
			rmSync(upgradeDir, { recursive: true, force: true });
			await adminPool.query(`DROP SCHEMA IF EXISTS ${schemaIdent}, ${decoyIdent} CASCADE`);
			await adminPool.close();
		}
	});

	it.skipIf(!TEST_DB_URL)('exercises handleSessionRoute and readSession against real PostgreSQL sessions table', async () => {
		const schemaDb = await createTestSchemaDb();
		const sessionSiteDir = mkdtempSync(path.join(os.tmpdir(), 'redlamp-session-site-'));
		try {
			const parentHash = await hashPasswordScrypt('parent-secret-01');
			const studentHash = await hashPasswordScrypt('student-secret-01');
			const accounts = parseAccounts(
				JSON.stringify({
					parent: { username: 'parent-pg', passwordHash: parentHash },
					student: { username: 'student-pg', passwordHash: studentHash },
				}),
			);
			if (!accounts) throw new Error('expected valid accounts');
			let currentNow = new Date('2026-10-07T12:00:00.000Z');
			const content = await getSharedContent();
			const makeSessionApp = (overrideAccounts = accounts) => {
				const ctx: AppContext = {
					db: schemaDb.db,
					content,
					runner: createRunnerClient(undefined),
					origin: 'http://127.0.0.1:8080',
					cookieName: LOCAL_COOKIE,
					accounts: overrideAccounts,
					logins: new MemoryLoginLimiter(),
					leetcode: null,
					ai: null,
					activeTutorTasks: new Set(),
					tutorLocks: new Set(),
					thinkingEveryMs: 10_000,
					now: () => currentNow,
					randomInt: () => 0,
				};
				return createApp({ ctx, staticHandler: createStaticHandler(sessionSiteDir) });
			};

			const app = makeSessionApp();
			const originHeader = { Origin: 'http://127.0.0.1:8080', 'Content-Type': 'application/json' };

			// Unauthenticated GET /session -> 401.
			expect((await app.request('http://127.0.0.1:8080/leetcode/api/session')).status).toBe(401);

			// Valid scrypt student sign-in -> 200 with session cookie.
			const loginRes = await app.request('http://127.0.0.1:8080/leetcode/api/session', {
				method: 'POST',
				headers: originHeader,
				body: JSON.stringify({ username: 'student-pg', password: 'student-secret-01' }),
			});
			expect(loginRes.status).toBe(200);
			expect(await loginRes.json()).toEqual({ role: 'student', username: 'student-pg' });
			const setCookie = loginRes.headers.get('set-cookie');
			if (!setCookie) throw new Error('expected set-cookie header');
			const cookieHeader = setCookie.split(';')[0];

			// GET /session with valid cookie -> 200.
			const meRes = await app.request('http://127.0.0.1:8080/leetcode/api/session', {
				headers: { Cookie: cookieHeader },
			});
			expect(meRes.status).toBe(200);
			expect(await meRes.json()).toEqual({ role: 'student', username: 'student-pg' });

			// Valid scrypt parent sign-in -> 200.
			const parentLogin = await app.request('http://127.0.0.1:8080/leetcode/api/session', {
				method: 'POST',
				headers: originHeader,
				body: JSON.stringify({ username: 'parent-pg', password: 'parent-secret-01' }),
			});
			expect(parentLogin.status).toBe(200);
			expect(await parentLogin.json()).toEqual({ role: 'parent', username: 'parent-pg' });

			// Credential fingerprint rotation invalidates the existing student session.
			const rotatedAccounts = parseAccounts(
				JSON.stringify({
					parent: { username: 'parent-pg', passwordHash: parentHash },
					student: { username: 'student-pg', passwordHash: await hashPasswordScrypt('student-secret-02') },
				}),
			);
			if (!rotatedAccounts) throw new Error('expected valid rotated accounts');
			const rotatedApp = makeSessionApp(rotatedAccounts);
			const afterRotate = await rotatedApp.request('http://127.0.0.1:8080/leetcode/api/session', {
				headers: { Cookie: cookieHeader },
			});
			expect(afterRotate.status).toBe(401);

			// Expired session (31 days later) -> 401.
			currentNow = new Date('2026-11-08T12:00:00.000Z');
			const expiredRes = await app.request('http://127.0.0.1:8080/leetcode/api/session', {
				headers: { Cookie: cookieHeader },
			});
			expect(expiredRes.status).toBe(401);

			// DELETE /session removes the row from PostgreSQL sessions table.
			currentNow = new Date('2026-10-07T12:05:00.000Z');
			const logoutRes = await app.request('http://127.0.0.1:8080/leetcode/api/session', {
				method: 'DELETE',
				headers: { Origin: 'http://127.0.0.1:8080', Cookie: cookieHeader },
			});
			expect(logoutRes.status).toBe(204);
			const afterLogout = await app.request('http://127.0.0.1:8080/leetcode/api/session', {
				headers: { Cookie: cookieHeader },
			});
			expect(afterLogout.status).toBe(401);

			// Wrong password -> 401 and exceeding 10 attempts -> 429 rate_limited.
			const rateApp = makeSessionApp();
			for (let i = 0; i < 10; i++) {
				const bad = await rateApp.request('http://127.0.0.1:8080/leetcode/api/session', {
					method: 'POST',
					headers: { ...originHeader, 'X-Forwarded-For': '203.0.113.55' },
					body: JSON.stringify({ username: 'student-pg', password: 'wrong-password' }),
				});
				expect(bad.status).toBe(401);
				expect(await bad.json()).toMatchObject({ error: { code: 'invalid_credentials' } });
			}
			const limited = await rateApp.request('http://127.0.0.1:8080/leetcode/api/session', {
				method: 'POST',
				headers: { ...originHeader, 'X-Forwarded-For': '203.0.113.55' },
				body: JSON.stringify({ username: 'student-pg', password: 'student-secret-01' }),
			});
			expect(limited.status).toBe(429);
			expect(await limited.json()).toMatchObject({ error: { code: 'rate_limited' } });
		} finally {
			rmSync(sessionSiteDir, { recursive: true, force: true });
			await schemaDb.cleanup();
		}
	}, 30_000);
});
