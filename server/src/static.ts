import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isIP } from 'node:net';
import path from 'node:path';

/**
 * Exact inline theme bootstrap script embedded by backend/internal/site/assets/theme-init.js.
 * SITE_CSP hashes this string at startup so static templates and response headers match.
 */
export const INLINE_THEME_SCRIPT =
	"try{var d=document.documentElement.dataset,t='';try{t=localStorage.getItem('leetcode:appearance')}catch(e){}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.theme=t;var h='';try{h=localStorage.getItem('redlamp:holiday')}catch(e){}if(h!=='on'&&h!=='off'){var n=new Date(),m=n.getMonth(),k=n.getDate();h=(m===11&&k>=15)||(m===0&&k<=15)?'on':'off'}d.holiday=h}catch(e){}";

const THEME_SCRIPT_HASH = createHash('sha256').update(INLINE_THEME_SCRIPT, 'utf8').digest('base64');

export const SITE_CSP =
	`default-src 'self'; script-src 'self' 'sha256-${THEME_SCRIPT_HASH}'; img-src 'self' data:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-src 'self'; frame-ancestors 'self'; style-src 'self'`;

const MIME_TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.htm': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.webp': 'image/webp',
	'.gif': 'image/gif',
	'.ico': 'image/x-icon',
	'.woff2': 'font/woff2',
	'.woff': 'font/woff',
	'.ttf': 'font/ttf',
	'.mp3': 'audio/mpeg',
	'.ogg': 'audio/ogg',
	'.wav': 'audio/wav',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
	'.webmanifest': 'application/manifest+json; charset=utf-8',
	'.map': 'application/json; charset=utf-8',
};

function stripPortFromHost(hostHeader: string): string {
	let value = hostHeader.trim();
	if (value.startsWith('[')) {
		const close = value.indexOf(']');
		if (close > 1) value = value.slice(1, close);
	} else {
		const colon = value.lastIndexOf(':');
		if (colon > 0 && value.indexOf(':') === colon) {
			value = value.slice(0, colon);
		}
	}
	while (value.endsWith('.')) value = value.slice(0, -1);
	return value;
}

/**
 * Return a 302 redirect response from www.<host> to the canonical publicOrigin,
 * or null when the request does not target the www subdomain.
 */
export function buildWwwRedirect(publicOrigin: string, req: Request): Response | null {
	let origin = publicOrigin.trim();
	while (origin.endsWith('/')) origin = origin.slice(0, -1);
	if (!origin) return null;
	let parsed: URL;
	try {
		parsed = new URL(origin);
	} catch {
		return null;
	}
	if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
	const host = parsed.hostname;
	if (!host || host.toLowerCase() === 'localhost' || isIP(host) !== 0 || host.toLowerCase().startsWith('www.')) {
		return null;
	}
	const wwwHost = `www.${host.toLowerCase()}`;
	const reqHostHeader = req.headers.get('host') ?? new URL(req.url).host;
	if (stripPortFromHost(reqHostHeader).toLowerCase() !== wwwHost) {
		return null;
	}
	const reqUrl = new URL(req.url);
	let targetUri = `${reqUrl.pathname}${reqUrl.search}`;
	if (targetUri.startsWith('?')) {
		targetUri = `/${targetUri}`;
	} else if (!targetUri.startsWith('/')) {
		targetUri = '/';
	}
	return new Response(null, {
		status: 302,
		headers: { Location: `${origin}${targetUri}` },
	});
}

function setAssetHeaders(headers: Headers, cacheControl: string): void {
	headers.set('Cache-Control', cacheControl);
	headers.set('X-Content-Type-Options', 'nosniff');
	headers.set('Cross-Origin-Resource-Policy', 'same-origin');
}

function setSvgSecurityHeaders(headers: Headers): void {
	headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
	headers.set('Content-Security-Policy', SITE_CSP);
}

export function setSiteSecurityHeaders(headers: Headers): void {
	headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
	headers.set('X-Content-Type-Options', 'nosniff');
	headers.set('X-Frame-Options', 'SAMEORIGIN');
	headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	headers.set('Content-Security-Policy', SITE_CSP);
	headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
	headers.set('Permissions-Policy', 'geolocation=(), microphone=(self), camera=()');
	headers.set('Cross-Origin-Opener-Policy', 'same-origin');
	headers.set('Cross-Origin-Resource-Policy', 'same-origin');
}

function parseByteRange(rangeHeader: string, size: number): { start: number; end: number } | 'unsatisfiable' | null {
	if (!rangeHeader.startsWith('bytes=')) return null;
	const spec = rangeHeader.slice('bytes='.length).trim();
	if (spec.includes(',')) return null;
	const dash = spec.indexOf('-');
	if (dash < 0) return null;
	const startStr = spec.slice(0, dash).trim();
	const endStr = spec.slice(dash + 1).trim();
	if (size <= 0) return 'unsatisfiable';

	const parseNonNegInt = (s: string): number | null => {
		if (s.length === 0) return null;
		for (let i = 0; i < s.length; i++) {
			const c = s.charCodeAt(i);
			if (c < 48 || c > 57) return null;
		}
		const n = Number(s);
		return Number.isSafeInteger(n) ? n : null;
	};

	if (startStr === '') {
		const suffix = parseNonNegInt(endStr);
		if (suffix === null || suffix === 0) return 'unsatisfiable';
		const start = Math.max(0, size - suffix);
		return { start, end: size - 1 };
	}
	const start = parseNonNegInt(startStr);
	if (start === null || start >= size) return 'unsatisfiable';
	if (endStr === '') return { start, end: size - 1 };
	const rawEnd = parseNonNegInt(endStr);
	if (rawEnd === null || rawEnd < start) return 'unsatisfiable';
	return { start, end: Math.min(rawEnd, size - 1) };
}

export interface StaticHandler {
	serve(req: Request, pathname: string): Response;
}

/**
 * Create a static file handler matching backend/internal/site/handler.go:
 * clean URLs, custom 404.html, path confinement, security headers, and byte ranges.
 */
export function createStaticHandler(dir: string): StaticHandler {
	const rootReal = realpathSync(dir);
	const rootPrefix = rootReal.endsWith(path.sep) ? rootReal : `${rootReal}${path.sep}`;

	const resolveContainedFile = (relPosix: string): { filePath: string; mtime: Date; size: number } | null => {
		if (relPosix.includes('\0') || relPosix.includes('\\')) return null;
		const candidate = path.resolve(rootReal, relPosix);
		if (candidate !== rootReal && !candidate.startsWith(rootPrefix)) return null;
		if (!existsSync(candidate)) return null;
		let real: string;
		try {
			real = realpathSync(candidate);
		} catch {
			return null;
		}
		if (!real.startsWith(rootPrefix)) return null;
		try {
			const st = statSync(real);
			if (!st.isFile()) return null;
			return { filePath: real, mtime: st.mtime, size: st.size };
		} catch {
			return null;
		}
	};

	const notFoundEntry = resolveContainedFile('404.html');
	const notFoundBody = notFoundEntry ? readFileSync(notFoundEntry.filePath) : null;

	const serveNotFound = (method: string): Response => {
		const headers = new Headers();
		setSiteSecurityHeaders(headers);
		if (!notFoundBody) {
			headers.set('Content-Type', 'text/plain; charset=utf-8');
			return new Response(method === 'HEAD' ? null : '404 page not found\n', { status: 404, headers });
		}
		headers.set('Content-Type', 'text/html; charset=utf-8');
		headers.set('Content-Length', String(notFoundBody.byteLength));
		return new Response(method === 'HEAD' ? null : notFoundBody, { status: 404, headers });
	};

	return {
		serve(req: Request, pathname: string): Response {
			const method = req.method;
			if (method !== 'GET' && method !== 'HEAD') {
				return new Response('Method Not Allowed\n', {
					status: 405,
					headers: { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' },
				});
			}

			let decodedPath: string;
			try {
				decodedPath = decodeURIComponent(pathname);
			} catch {
				return serveNotFound(method);
			}

			const hasTrailingSlash = decodedPath.endsWith('/');
			const cleaned = path.posix.normalize(`/${decodedPath}`);
			let rel = cleaned.startsWith('/') ? cleaned.slice(1) : cleaned;
			if (rel === '') {
				rel = 'index.html';
			} else if (hasTrailingSlash) {
				rel = `${rel}/index.html`;
			} else if (path.posix.extname(rel) === '') {
				rel = `${rel}.html`;
			}

			const entry = resolveContainedFile(rel);
			if (!entry) {
				return serveNotFound(method);
			}

			const ext = path.posix.extname(rel).toLowerCase();
			const headers = new Headers();
			let assetCache = '';
			if (cleaned.startsWith('/assets/')) {
				assetCache = 'public, max-age=31536000, immutable';
			} else if (cleaned.startsWith('/leetcode/assets/')) {
				assetCache = 'public, max-age=0, must-revalidate';
			} else if (cleaned.startsWith('/music/')) {
				assetCache = 'public, max-age=86400';
			}

			if (assetCache) {
				setAssetHeaders(headers, assetCache);
				if (ext === '.svg') {
					setSvgSecurityHeaders(headers);
				}
			} else {
				setSiteSecurityHeaders(headers);
			}

			const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
			headers.set('Content-Type', contentType);
			headers.set('Accept-Ranges', 'bytes');
			const mtimeSec = Math.floor(entry.mtime.getTime() / 1000) * 1000;
			headers.set('Last-Modified', new Date(mtimeSec).toUTCString());

			const ifModifiedSince = req.headers.get('if-modified-since');
			if (ifModifiedSince) {
				const parsedSince = Date.parse(ifModifiedSince);
				if (!Number.isNaN(parsedSince) && mtimeSec <= parsedSince) {
					return new Response(null, { status: 304, headers });
				}
			}

			const rangeHeader = req.headers.get('range');
			if (rangeHeader) {
				const parsedRange = parseByteRange(rangeHeader, entry.size);
				if (parsedRange === 'unsatisfiable') {
					headers.set('Content-Range', `bytes */${entry.size}`);
					return new Response(null, { status: 416, headers });
				}
				if (parsedRange) {
					const data = readFileSync(entry.filePath);
					const slice = data.subarray(parsedRange.start, parsedRange.end + 1);
					headers.set('Content-Range', `bytes ${parsedRange.start}-${parsedRange.end}/${entry.size}`);
					headers.set('Content-Length', String(slice.byteLength));
					return new Response(method === 'HEAD' ? null : slice, { status: 206, headers });
				}
			}

			const data = readFileSync(entry.filePath);
			headers.set('Content-Length', String(data.byteLength));
			return new Response(method === 'HEAD' ? null : data, { status: 200, headers });
		},
	};
}
