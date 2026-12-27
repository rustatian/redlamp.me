import { Hono, type Context } from 'hono';
import { isNotebookPagePath } from '../../shared/leetcode.ts';
import { registerDictationRoutes } from './ai/dictation.ts';
import { registerTutorRoutes } from './ai/tutor.ts';
import { handleSessionRoute, readSession } from './auth.ts';
import type { AppContext, AppEnv } from './context.ts';
import { HttpError, methodNotAllowedError } from './errors.ts';
import { registerAttemptsRoutes } from './routes/attempts.ts';
import { registerContestRoutes } from './routes/contests.ts';
import { registerPolenoRoutes } from './routes/poleno.ts';
import { registerProblemsRoutes } from './routes/problems.ts';
import { registerPythonRoutes } from './routes/python.ts';
import { registerQuizRoutes } from './routes/quiz.ts';
import { registerReviewsRoutes } from './routes/reviews.ts';
import { registerSetsRoutes } from './routes/sets.ts';
import { registerSubmissionRoutes } from './routes/submissions.ts';
import { registerTestRoutes } from './routes/tests.ts';
import { createShellRenderer, type ShellRenderer } from './shell.ts';
import { buildWwwRedirect, isStaticAssetPath, type StaticHandler } from './static.ts';

export function registerAllApiRoutes(api: Hono<AppEnv>): void {
	registerProblemsRoutes(api);
	registerAttemptsRoutes(api);
	registerReviewsRoutes(api);
	registerSetsRoutes(api);
	registerQuizRoutes(api);
	registerPythonRoutes(api);
	registerTestRoutes(api);
	registerSubmissionRoutes(api);
	registerContestRoutes(api);
	registerPolenoRoutes(api);
	registerTutorRoutes(api);
	registerDictationRoutes(api);
}

export interface CreateAppOptions {
	ctx: AppContext;
	staticHandler?: StaticHandler | null;
	shellRenderer?: ShellRenderer;
	registerApiRoutes?: (api: Hono<AppEnv>) => void;
	getRemoteAddr?: (c: Context<AppEnv>) => string | undefined;
	onErrorLog?: (method: string, path: string, err: unknown) => void;
}

const NOTEBOOK_SECURITY_HEADERS: readonly [string, string][] = [
	['Cache-Control', 'private, no-store'],
	['Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload'],
	['X-Content-Type-Options', 'nosniff'],
	['X-Frame-Options', 'DENY'],
	['X-Robots-Tag', 'noindex, nofollow'],
	['Referrer-Policy', 'no-referrer'],
	['Permissions-Policy', 'geolocation=(), microphone=(self), camera=()'],
	['Cross-Origin-Opener-Policy', 'same-origin'],
	['Cross-Origin-Resource-Policy', 'same-origin'],
];

const LEGACY_REDIRECTS = new Map<string, string>([
	['/index.html', '/'],
	['/404.html', '/404'],
	['/word_ladder_visualizer', '/tools/word-ladder'],
	['/word_ladder_visualizer/', '/tools/word-ladder'],
	['/word_ladder_visualizer.html', '/tools/word-ladder'],
	['/word-ladder', '/tools/word-ladder'],
	['/word-ladder/', '/tools/word-ladder'],
	['/word-ladder.html', '/tools/word-ladder'],
	['/tools/word-ladder/', '/tools/word-ladder'],
	['/tools/word-ladder.html', '/tools/word-ladder'],
	['/mathtools/primefactorization', '/tools/prime-factorization'],
	['/mathtools/primefactorization/', '/tools/prime-factorization'],
	['/mathtools/primefactorization.html', '/tools/prime-factorization'],
	['/prime-factorization', '/tools/prime-factorization'],
	['/prime-factorization/', '/tools/prime-factorization'],
	['/prime-factorization.html', '/tools/prime-factorization'],
	['/tools/prime-factorization/', '/tools/prime-factorization'],
	['/tools/prime-factorization.html', '/tools/prime-factorization'],
]);

const PUBLIC_SPA_ROUTES = new Set([
	'/',
	'/tools/word-ladder',
	'/tools/prime-factorization',
]);

function isNotebookPath(pathname: string): boolean {
	return pathname === '/leetcode' || pathname === '/leetcode.html' || pathname.startsWith('/leetcode/');
}

function setNotebookHeadersOnContext(c: Context<AppEnv>): void {
	for (const [name, value] of NOTEBOOK_SECURITY_HEADERS) {
		c.header(name, value);
	}
}

function setNotebookHeadersOnHeaders(headers: Headers): void {
	for (const [name, value] of NOTEBOOK_SECURITY_HEADERS) {
		if (!headers.has(name)) {
			headers.set(name, value);
		}
	}
}

function canonicalizeNotebookPath(pathname: string): string {
	let canonical = pathname;
	if (canonical.endsWith('.html')) canonical = canonical.slice(0, -'.html'.length);
	if (canonical.endsWith('/index')) canonical = canonical.slice(0, -'/index'.length);
	if (canonical.endsWith('/')) canonical = canonical.slice(0, -1);
	return canonical;
}

function writeProbeResponse(method: string, status: number, body: string, allow?: string): Response {
	const headers = new Headers();
	headers.set('Content-Type', 'text/plain; charset=utf-8');
	headers.set('Cache-Control', 'no-store');
	if (allow) headers.set('Allow', allow);
	return new Response(method === 'HEAD' ? null : body, { status, headers });
}

export async function pingWithRetry(
	ping: () => Promise<void>,
	attempts: number,
	initialDelayMs: number,
	signal?: AbortSignal,
): Promise<void> {
	let delayMs = initialDelayMs;
	let lastErr: unknown;
	for (let i = 0; i < attempts; i++) {
		try {
			await ping();
			return;
		} catch (err) {
			lastErr = err;
			if (i === attempts - 1 || signal?.aborted) {
				throw lastErr;
			}
			await new Promise<void>(resolve => {
				const timer = setTimeout(resolve, delayMs);
				const onAbort = () => {
					clearTimeout(timer);
					resolve();
				};
				signal?.addEventListener('abort', onAbort, { once: true });
			});
			delayMs *= 2;
		}
	}
	throw lastErr;
}

function formatErrorResponse(
	err: unknown,
	method: string,
	pathname: string,
	onErrorLog?: (method: string, path: string, err: unknown) => void,
): Response {
	let failure: HttpError;
	if (err instanceof HttpError) {
		failure = err;
	} else {
		if (onErrorLog) {
			onErrorLog(method, pathname, err);
		} else {
			console.error(
				JSON.stringify({
					severity: 'ERROR',
					message: 'notebook request failed',
					method,
					path: pathname,
					err: err instanceof Error ? err.message : String(err),
				}),
			);
		}
		failure = new HttpError(
			503,
			'unavailable',
			'Тетрадь недоступна. Сохраните работу и попробуйте снова.',
		);
	}

	const headers = new Headers();
	setNotebookHeadersOnHeaders(headers);
	headers.set('Content-Type', 'application/json');

	if (failure.status === 405 && failure.allow) {
		headers.set('Allow', failure.allow);
	}
	const errorBody: { code: string; message: string; fields?: Record<string, string> } = {
		code: failure.code,
		message: failure.message,
	};
	if (failure.fields) {
		errorBody.fields = failure.fields;
	}
	const payload = JSON.stringify({ error: errorBody });
	return new Response(method === 'HEAD' ? null : payload, {
		status: failure.status,
		headers,
	});
}

function withNotebookHeaders(res: Response): Response {
	setNotebookHeadersOnHeaders(res.headers);
	return res;
}

export function createApp(options: CreateAppOptions): Hono<AppEnv> {
	const { ctx, staticHandler, registerApiRoutes, getRemoteAddr, onErrorLog } = options;
	const shell = options.shellRenderer ?? createShellRenderer();
	const app = new Hono<AppEnv>();

	app.all('/live', c => {
		if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
			return writeProbeResponse(c.req.method, 405, 'method not allowed\n', 'GET, HEAD');
		}
		return writeProbeResponse(c.req.method, 200, 'ok\n');
	});

	app.all('/ready', async c => {
		if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
			return writeProbeResponse(c.req.method, 405, 'method not allowed\n', 'GET, HEAD');
		}
		const probeSignal = AbortSignal.timeout(5_000);
		try {
			await pingWithRetry(() => ctx.db.ping(), 3, 100, probeSignal);
			return writeProbeResponse(c.req.method, 200, 'ok\n');
		} catch (err) {
			console.error(
				JSON.stringify({
					severity: 'ERROR',
					message: 'readiness check failed',
					err: err instanceof Error ? err.message : String(err),
				}),
			);
			return writeProbeResponse(c.req.method, 503, 'unavailable\n');
		}
	});

	// Redirect www subdomain, handle legacy redirects, static assets, and public SPA shell routes.
	app.use('*', async (c, next) => {
		const redirect = buildWwwRedirect(ctx.origin, c.req.raw);
		if (redirect) return redirect;

		const url = new URL(c.req.url);
		const pathname = url.pathname;
		const method = c.req.method;

		// Legacy public URL redirects (301 permanent).
		const legacyTarget = LEGACY_REDIRECTS.get(pathname);
		if (legacyTarget) {
			if (method !== 'GET' && method !== 'HEAD') {
				return writeProbeResponse(method, 405, 'method not allowed\n', 'GET, HEAD');
			}
			const headers = new Headers();
			headers.set('Location', legacyTarget + url.search);
			headers.set('Cache-Control', 'public, max-age=3600');
			headers.set('X-Content-Type-Options', 'nosniff');
			return new Response(null, { status: 301, headers });
		}

		// Static assets (/assets/*, /music/*, /favicon.svg, etc.).
		if (isStaticAssetPath(pathname)) {
			if (staticHandler) {
				return staticHandler.serve(c.req.raw, pathname);
			}
			return new Response(method === 'HEAD' ? null : '404 not found\n', {
				status: 404,
				headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
			});
		}

		// Non-notebook public SPA HTML routes and 404 shell.
		if (!isNotebookPath(pathname)) {
			if (method !== 'GET' && method !== 'HEAD') {
				return writeProbeResponse(method, 405, 'method not allowed\n', 'GET, HEAD');
			}
			if (PUBLIC_SPA_ROUTES.has(pathname)) {
				return shell.render({ pathname, origin: ctx.origin, method, status: 200, user: null, noindex: false });
			}
			if (pathname === '/404') {
				return shell.render({ pathname: '/404', origin: ctx.origin, method, status: 200, user: null, noindex: true });
			}
			return shell.render({ pathname, origin: ctx.origin, method, status: 404, user: null, noindex: true });
		}

		c.set('ctx', ctx);
		setNotebookHeadersOnContext(c);

		const isRead = method === 'GET' || method === 'HEAD';
		if (!isRead && c.req.header('origin') !== ctx.origin) {
			throw new HttpError(403, 'forbidden', 'Отправляйте изменения со страницы тетради.');
		}
		await next();
		// Ensure custom Response objects returned by routes also carry notebook security headers.
		setNotebookHeadersOnHeaders(c.res.headers);
	});

	app.all('/leetcode/api/session', c => handleSessionRoute(c, getRemoteAddr?.(c)));

	app.all('/leetcode/login', c => {
		if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
			throw methodNotAllowedError(['GET', 'HEAD']);
		}
		return withNotebookHeaders(
			shell.render({
				pathname: '/leetcode/login',
				origin: ctx.origin,
				method: c.req.method,
				status: 200,
				user: null,
				noindex: true,
			}),
		);
	});

	// Authenticated API routes under /leetcode/api/*
	const api = new Hono<AppEnv>();
	api.use('*', async (c, next) => {
		const user = await readSession(ctx, c.req.raw);
		if (!user) {
			throw new HttpError(401, 'unauthorized', 'Войдите, чтобы продолжить.');
		}
		c.set('user', user);
		await next();
	});
	const register = registerApiRoutes ?? registerAllApiRoutes;
	register(api);
	api.all('*', () => {
		throw new HttpError(404, 'not_found', 'Такого запроса к тетради нет.');
	});
	app.route('/leetcode/api', api);

	// Notebook HTML pages (/leetcode, /leetcode.html, /leetcode/*)
	const handleNotebookPage = async (c: Context<AppEnv>): Promise<Response> => {
		const url = new URL(c.req.url);
		const pathname = url.pathname;
		const method = c.req.method;
		if (method !== 'GET' && method !== 'HEAD') {
			throw methodNotAllowedError(['GET', 'HEAD']);
		}
		const user = await readSession(ctx, c.req.raw);
		const canonical = canonicalizeNotebookPath(pathname);
		const search = url.search;
		if (!user) {
			const target = `/leetcode/login?return=${encodeURIComponent(canonical + search)}`;
			return withNotebookHeaders(new Response(null, { status: 302, headers: { Location: target } }));
		}
		if (!isNotebookPagePath(canonical)) {
			throw new HttpError(404, 'not_found', 'Такой страницы тетради нет.');
		}
		if (canonical !== pathname) {
			return withNotebookHeaders(new Response(null, { status: 302, headers: { Location: canonical + search } }));
		}
		return withNotebookHeaders(
			shell.render({
				pathname: canonical,
				origin: ctx.origin,
				method,
				status: 200,
				user,
				noindex: true,
			}),
		);
	};

	app.all('/leetcode', handleNotebookPage);
	app.all('/leetcode.html', handleNotebookPage);
	app.all('/leetcode/*', handleNotebookPage);

	app.onError((err, c) => {
		if (c.req.raw.signal.aborted) {
			return withNotebookHeaders(new Response(null, { status: 499 }));
		}
		return formatErrorResponse(err, c.req.method, new URL(c.req.url).pathname, onErrorLog);
	});
	return app;
}
