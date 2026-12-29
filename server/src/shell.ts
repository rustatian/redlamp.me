import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { SessionUser } from '../../shared/leetcode.ts';
import { ROUTE_TITLES } from '../../shared/routes.ts';
import { INLINE_THEME_SCRIPT } from '../../shared/theme-bootstrap.ts';

export const COMMON_SECURITY_HEADERS: readonly [string, string][] = [
	['Cache-Control', 'private, no-store'],
	['Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload'],
	['X-Content-Type-Options', 'nosniff'],
	['X-Frame-Options', 'DENY'],
	['Permissions-Policy', 'geolocation=(), microphone=(self), camera=()'],
	['Cross-Origin-Opener-Policy', 'same-origin'],
	['Cross-Origin-Resource-Policy', 'same-origin'],
];

function encodeSafeJson(value: unknown): string {
	return JSON.stringify(value)
		.replaceAll('<', '\\u003c')
		.replaceAll('>', '\\u003e')
		.replaceAll('&', '\\u0026');
}

function escapeHtmlAttr(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('"', '&quot;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;');
}

const FALLBACK_TEMPLATE = [
	'<!doctype html>',
	'<html lang="ru" data-theme="light">',
	'<head>',
	'<meta charset="utf-8" />',
	'<meta name="viewport" content="width=device-width, initial-scale=1" />',
	'<title>__PAGE_TITLE__</title>',
	'<meta name="description" content="__PAGE_DESCRIPTION__" />',
	'<!--__HEAD_META__-->',
	'<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
	'<meta name="csp-nonce" nonce="__CSP_NONCE__" />',
	'<script nonce="__CSP_NONCE__">__INLINE_THEME_SCRIPT__</script>',
	'<!--__SESSION_SCRIPT__-->',
	'</head>',
	'<body>',
	'<div id="root"></div>',
	'<noscript>Включи JavaScript, чтобы пользоваться redlamp.me.</noscript>',
	'</body>',
	'</html>',
].join('\n');

interface PageMeta {
	title: string;
	description: string;
	canonicalPath: string | null;
	noindex: boolean;
	isNotebook: boolean;
}

function resolvePageMeta(pathname: string, status: number, forceNoindex?: boolean): PageMeta {
	if (pathname === '/leetcode' || pathname.startsWith('/leetcode/')) {
		return {
			title: ROUTE_TITLES.notebook,
			description: 'Тетрадь LeetCode на redlamp.me.',
			canonicalPath: null,
			noindex: true,
			isNotebook: true,
		};
	}
	if (status === 404 || pathname === '/404') {
		return {
			title: ROUTE_TITLES.notFound,
			description: 'Запрошенная страница на redlamp.me не найдена.',
			canonicalPath: null,
			noindex: true,
			isNotebook: false,
		};
	}
	if (pathname === '/tools/word-ladder') {
		return {
			title: ROUTE_TITLES.wordLadder,
			description: 'Интерактивный визуализатор Graph и Breadth-First Search (BFS) для задачи Word Ladder.',
			canonicalPath: '/tools/word-ladder',
			noindex: Boolean(forceNoindex),
			isNotebook: false,
		};
	}
	if (pathname === '/tools/prime-factorization') {
		return {
			title: ROUTE_TITLES.primeFactorization,
			description: 'Интерактивное разложение целого числа на простые множители методом Trial Division.',
			canonicalPath: '/tools/prime-factorization',
			noindex: Boolean(forceNoindex),
			isNotebook: false,
		};
	}
	return {
		title: ROUTE_TITLES.desktop,
		description: 'Рабочий стол redlamp.me с Тетрадью LeetCode, визуализаторами алгоритмов, Winamp и классическими играми.',
		canonicalPath: '/',
		noindex: Boolean(forceNoindex),
		isNotebook: false,
	};
}

interface RenderShellOptions {
	pathname: string;
	origin?: string;
	method: string;
	status?: number;
	user?: SessionUser | null;
	noindex?: boolean;
}

export interface ShellRenderer {
	render(options: RenderShellOptions): Response;
}

function buildShellCsp(nonce: string): string {
	return (
		`default-src 'self'; ` +
		`script-src 'self' 'nonce-${nonce}'; ` +
		`style-src 'self' 'nonce-${nonce}'; ` +
		`img-src 'self'; ` +
		`media-src 'self' blob:; ` +
		`font-src 'self'; ` +
		`connect-src 'self'; ` +
		`frame-src 'none'; ` +
		`object-src 'none'; ` +
		`base-uri 'none'; ` +
		`form-action 'self'; ` +
		`frame-ancestors 'none'`
	);
}

/**
 * Load the Vite-built SPA index.html once and stamp per-request CSP nonces,
 * inline theme bootstrap, route metadata, and optional authenticated session JSON.
 */
export function createShellRenderer(assetsDir?: string): ShellRenderer {
	let template = FALLBACK_TEMPLATE;
	if (assetsDir) {
		const indexPath = path.join(assetsDir, 'index.html');
		if (existsSync(indexPath)) {
			template = readFileSync(indexPath, 'utf8');
		}
	}

	return {
		render(options: RenderShellOptions): Response {
			const status = options.status ?? 200;
			const user = options.user ?? null;
			const meta = resolvePageMeta(options.pathname, status, options.noindex);
			const nonce = randomBytes(16).toString('base64');

			let origin = (options.origin ?? '').trim();
			while (origin.endsWith('/')) origin = origin.slice(0, -1);

			const headMeta = meta.canonicalPath && !meta.noindex && origin
				? `<link rel="canonical" href="${escapeHtmlAttr(origin + meta.canonicalPath)}" />`
				: meta.noindex
					? '<meta name="robots" content="noindex, nofollow" />'
					: '';

			const sessionTag = user
				? `<script id="session" type="application/json">${encodeSafeJson(user)}</script>`
				: '';

			const safeTitle = escapeHtmlAttr(meta.title);
			const safeDesc = escapeHtmlAttr(meta.description);
			const html = template
				.replaceAll('__PAGE_TITLE__', () => safeTitle)
				.replaceAll('__PAGE_DESCRIPTION__', () => safeDesc)
				.replace('<!--__HEAD_META__-->', () => headMeta)
				.replaceAll('__CSP_NONCE__', () => nonce)
				.replace('__INLINE_THEME_SCRIPT__', () => INLINE_THEME_SCRIPT)
				.replace('<!--__SESSION_SCRIPT__-->', () => sessionTag);

			const headers = new Headers();
			headers.set('Content-Type', 'text/html; charset=utf-8');
			for (const [name, value] of COMMON_SECURITY_HEADERS) {
				headers.set(name, value);
			}
			headers.set('Referrer-Policy', meta.isNotebook ? 'no-referrer' : 'strict-origin-when-cross-origin');
			if (meta.noindex) {
				headers.set('X-Robots-Tag', 'noindex, nofollow');
			}
			headers.set('Content-Security-Policy', buildShellCsp(nonce));

			return new Response(options.method === 'HEAD' ? null : html, { status, headers });
		},
	};
}
