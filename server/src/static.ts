import { existsSync, realpathSync, statSync } from 'node:fs';
import { open, readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import path from 'node:path';

export const SVG_CSP =
	"default-src 'self'; script-src 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'";

const MIME_TYPES: Record<string, string> = {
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

const ROOT_STATIC_FILES = new Set([
	'/favicon.svg',
	'/favicon.ico',
	'/robots.txt',
	'/sitemap.xml',
]);

/** Return true when pathname addresses a non-HTML static asset served from dist/. */
export function isStaticAssetPath(pathname: string): boolean {
	if (pathname.startsWith('/assets/') || pathname.startsWith('/music/')) return true;
	return ROOT_STATIC_FILES.has(pathname);
}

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
	headers.set('Content-Security-Policy', SVG_CSP);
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

async function readByteRange(filePath: string, start: number, end: number): Promise<Uint8Array<ArrayBuffer>> {
	const length = end - start + 1;
	const buffer = new Uint8Array(new ArrayBuffer(length));
	const handle = await open(filePath, 'r');
	try {
		let offset = 0;
		while (offset < length) {
			const { bytesRead } = await handle.read(buffer, offset, length - offset, start + offset);
			if (bytesRead === 0) break;
			offset += bytesRead;
		}
		return buffer.subarray(0, offset);
	} finally {
		await handle.close();
	}
}

export interface StaticHandler {
	serve(req: Request, pathname: string): Promise<Response>;
}

/**
 * Serve static non-HTML assets from dist/ with path confinement,
 * immutable Vite chunk caching, async byte ranges, and SVG-only CSP.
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

	const serveAssetNotFound = (method: string): Response => {
		const headers = new Headers();
		headers.set('Content-Type', 'text/plain; charset=utf-8');
		headers.set('Cache-Control', 'no-store');
		headers.set('X-Content-Type-Options', 'nosniff');
		return new Response(method === 'HEAD' ? null : '404 not found\n', { status: 404, headers });
	};

	return {
		async serve(req: Request, pathname: string): Promise<Response> {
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
				return serveAssetNotFound(method);
			}

			const cleaned = path.posix.normalize(`/${decodedPath}`);
			const rel = cleaned.startsWith('/') ? cleaned.slice(1) : cleaned;
			if (!rel || rel.endsWith('.html') || rel.endsWith('.htm')) {
				return serveAssetNotFound(method);
			}

			const entry = resolveContainedFile(rel);
			if (!entry) {
				return serveAssetNotFound(method);
			}

			const ext = path.posix.extname(rel).toLowerCase();
			const headers = new Headers();
			let assetCache = 'public, max-age=86400';
			if (cleaned.startsWith('/assets/katex/')) {
				assetCache = 'public, max-age=0, must-revalidate';
			} else if (cleaned.startsWith('/assets/')) {
				assetCache = 'public, max-age=31536000, immutable';
			} else if (cleaned.startsWith('/music/')) {
				assetCache = 'public, max-age=86400';
			}

			setAssetHeaders(headers, assetCache);
			if (ext === '.svg') {
				setSvgSecurityHeaders(headers);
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
					const rangeLen = parsedRange.end - parsedRange.start + 1;
					headers.set('Content-Range', `bytes ${parsedRange.start}-${parsedRange.end}/${entry.size}`);
					headers.set('Content-Length', String(rangeLen));
					if (method === 'HEAD') {
						return new Response(null, { status: 206, headers });
					}
					const slice = await readByteRange(entry.filePath, parsedRange.start, parsedRange.end);
					return new Response(slice, { status: 206, headers });
				}
			}

			if (method === 'HEAD') {
				headers.set('Content-Length', String(entry.size));
				return new Response(null, { status: 200, headers });
			}
			const data = await readFile(entry.filePath);
			headers.set('Content-Length', String(data.byteLength));
			return new Response(data, { status: 200, headers });
		},
	};
}
