import { randomBytes } from 'node:crypto';
import type { SessionUser } from '../../shared/leetcode.ts';

function encodeSafeJson(value: unknown): string {
	return JSON.stringify(value)
		.replaceAll('<', '\\u003c')
		.replaceAll('>', '\\u003e')
		.replaceAll('&', '\\u0026');
}

/**
 * Render the HTML shell that boots the notebook client with a fresh 128-bit CSP nonce.
 * user is null on /leetcode/login.
 */
export function renderShellResponse(user: SessionUser | null, method: string): Response {
	const nonce = randomBytes(16).toString('base64');
	const sessionTag = user
		? `<script id="session" type="application/json">${encodeSafeJson(user)}</script>`
		: '';
	const html =
		'<!doctype html>\n' +
		'<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n' +
		`<title>Тетрадь LeetCode | redlamp</title><link rel="icon" href="/leetcode/assets/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/leetcode/assets/style.css"><meta name="csp-nonce" nonce="${nonce}">\n` +
		`${sessionTag}<script type="module" src="/leetcode/assets/main.js"></script></head>\n` +
		'<body><div id="root"></div><noscript>Включите JavaScript, чтобы пользоваться тетрадью.</noscript></body></html>';

	const headers = new Headers();
	headers.set('Content-Type', 'text/html; charset=utf-8');
	headers.set(
		'Content-Security-Policy',
		`default-src 'self'; script-src 'self'; style-src 'self' 'nonce-${nonce}'; connect-src 'self'; media-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'`,
	);
	return new Response(method === 'HEAD' ? null : html, { status: 200, headers });
}
