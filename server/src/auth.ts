import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { Context } from 'hono';
import { z } from 'zod';
import type { Role, SessionUser } from '../../shared/leetcode.ts';
import type { AccountEntry, AppContext, AppEnv, LoginLimiter } from './context.ts';
import { deriveScryptHex, isValidUsername } from './password.ts';
import { HttpError, invalidInput, methodNotAllowedError } from './errors.ts';
import { isHex64, readJsonBody } from './http.ts';

export const SITE_COOKIE = '__Host-redlamp-leetcode';
export const LOCAL_COOKIE = 'redlamp-leetcode-dev';
export const SESSION_SECONDS = 604_800;

const ROLES: readonly Role[] = ['parent', 'student'];
const LOGIN_ATTEMPTS = 10;
const LOGIN_PERIOD_SEC = 60;
const MAX_LOGIN_WINDOWS = 4096;
const DUMMY_SHA256 = '0'.repeat(64);
const DUMMY_SCRYPT_SALT = '0'.repeat(32);

function isLowerHexLength(value: string, expectedLen: number): boolean {
	if (value.length !== expectedLen) return false;
	for (let i = 0; i < expectedLen; i++) {
		const c = value.charCodeAt(i);
		const ok = (c >= 48 && c <= 57) || (c >= 97 && c <= 102);
		if (!ok) return false;
	}
	return true;
}

export function sha256Hex(value: string): string {
	return createHash('sha256').update(value, 'utf8').digest('hex');
}

function parseScryptHash(value: string): { saltHex: string; keyHex: string } | null {
	if (!value.startsWith('scrypt$')) return null;
	const rest = value.slice('scrypt$'.length);
	const sep = rest.indexOf('$');
	if (sep < 0) return null;
	const saltHex = rest.slice(0, sep);
	const keyHex = rest.slice(sep + 1);
	if (keyHex.includes('$')) return null;
	if (!isLowerHexLength(saltHex, 32) || !isLowerHexLength(keyHex, 64)) return null;
	return { saltHex, keyHex };
}

export function isValidPasswordDigest(value: string): boolean {
	return isHex64(value) || parseScryptHash(value) !== null;
}

function constantTimeHexEqual(a: string, b: string): boolean {
	const bufA = Buffer.from(a, 'utf8');
	const bufB = Buffer.from(b, 'utf8');
	if (bufA.length !== bufB.length) return false;
	return timingSafeEqual(bufA, bufB);
}

/** Verify a password against either a legacy 64-hex SHA-256 digest or a scrypt$salt$key digest. */
export async function verifyPassword(password: string, storedDigest: string): Promise<boolean> {
	const scryptParsed = parseScryptHash(storedDigest);
	if (scryptParsed) {
		const derivedHex = await deriveScryptHex(password, scryptParsed.saltHex);
		return constantTimeHexEqual(derivedHex, scryptParsed.keyHex);
	}
	if (isHex64(storedDigest)) {
		return constantTimeHexEqual(sha256Hex(password), storedDigest);
	}
	return false;
}

export function computeFingerprint(role: Role, username: string, passwordHash: string): string {
	return sha256Hex(JSON.stringify([role, username, passwordHash]));
}

const AccountEntrySchema = z.strictObject({
	username: z.string(),
	passwordHash: z.string(),
});

const AccountsSecretSchema = z.strictObject({
	parent: AccountEntrySchema,
	student: AccountEntrySchema,
});

/** Parse and validate LEETCODE_ACCOUNTS JSON secret. Returns null when invalid or missing. */
export function parseAccounts(secret: string): Record<Role, AccountEntry> | null {
	if (!secret || secret.trim().length === 0) return null;
	let raw: unknown;
	try {
		raw = JSON.parse(secret);
	} catch {
		return null;
	}
	const parsed = AccountsSecretSchema.safeParse(raw);
	if (!parsed.success) return null;
	const { parent, student } = parsed.data;
	if (
		!isValidUsername(parent.username) ||
		!isValidUsername(student.username) ||
		!isValidPasswordDigest(parent.passwordHash) ||
		!isValidPasswordDigest(student.passwordHash) ||
		parent.username === student.username
	) {
		return null;
	}
	return {
		parent: {
			username: parent.username,
			passwordHash: parent.passwordHash,
			fingerprint: computeFingerprint('parent', parent.username, parent.passwordHash),
		},
		student: {
			username: student.username,
			passwordHash: student.passwordHash,
			fingerprint: computeFingerprint('student', student.username, student.passwordHash),
		},
	};
}

export function cookieNameForOrigin(publicOrigin: string): string {
	const u = new URL(publicOrigin);
	if (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) {
		return LOCAL_COOKIE;
	}
	return SITE_COOKIE;
}

export function validatePublicOrigin(publicOrigin: string): string {
	let u: URL;
	try {
		u = new URL(publicOrigin);
	} catch {
		throw new Error(`the public origin ${JSON.stringify(publicOrigin)} does not have the form https://host`);
	}
	if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.host.length === 0) {
		throw new Error(`the public origin ${JSON.stringify(publicOrigin)} does not have the form https://host`);
	}
	const normalized = `${u.protocol}//${u.host}`.toLowerCase();
	if (publicOrigin !== normalized) {
		throw new Error(`the public origin ${JSON.stringify(publicOrigin)} does not have the form https://host`);
	}
	return publicOrigin;
}

export function formatSessionCookie(cookieName: string, value: string, maxAgeSeconds: number): string {
	const base = `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
	if (cookieName === LOCAL_COOKIE) return base;
	return `${base}; Secure`;
}

export function extractSessionToken(cookieHeader: string | null, cookieName: string): string {
	if (!cookieHeader) return '';
	const prefix = `${cookieName}=`;
	for (const part of cookieHeader.split(';')) {
		const trimmed = part.trim();
		if (trimmed.startsWith(prefix)) {
			const value = trimmed.slice(prefix.length);
			return isHex64(value) ? value : '';
		}
	}
	return '';
}

function requireConfiguredAccounts(ctx: AppContext): Record<Role, AccountEntry> {
	if (!ctx.accounts) {
		throw new HttpError(503, 'setup_required', 'Аккаунты тетради не настроены.');
	}
	return ctx.accounts;
}

/** Read and validate the authenticated session user from the request cookie. */
export async function readSession(ctx: AppContext, req: Request): Promise<SessionUser | null> {
	const accounts = requireConfiguredAccounts(ctx);
	const token = extractSessionToken(req.headers.get('cookie'), ctx.cookieName);
	if (!token) return null;
	const nowMs = ctx.now().getTime();
	const res = await ctx.db.query<{ role: Role; credential_fingerprint: string }>(
		'SELECT role, credential_fingerprint FROM sessions WHERE token_hash = $1 AND expires_at > $2',
		[sha256Hex(token), nowMs],
	);
	const row = res.rows[0];
	if (!row) return null;
	const account = accounts[row.role];
	if (!account || row.credential_fingerprint !== account.fingerprint) {
		return null;
	}
	return { role: row.role, username: account.username };
}

function normalizeIpCandidate(raw: string): string | null {
	let value = raw.trim();
	if (value.length === 0) return null;
	if (value.startsWith('[')) {
		const close = value.indexOf(']');
		if (close > 1) {
			value = value.slice(1, close);
		}
	} else {
		const firstColon = value.indexOf(':');
		const lastColon = value.lastIndexOf(':');
		if (firstColon > 0 && firstColon === lastColon) {
			value = value.slice(0, firstColon);
		}
	}
	const lower = value.toLowerCase();
	if (lower.startsWith('::ffff:')) {
		const mapped = lower.slice('::ffff:'.length);
		if (isIP(mapped) === 4) return mapped;
	}
	const kind = isIP(value);
	if (kind === 4) return value;
	if (kind === 6) return lower;
	return null;
}

/**
 * Extract client IP for login rate limiting.
 * Cloud Run appends the verified peer IP to the rightmost end of X-Forwarded-For.
 */
export function extractClientIp(req: Request, remoteAddr?: string): string {
	const xff = req.headers.get('x-forwarded-for');
	if (xff) {
		const parts = xff.split(',');
		for (let i = parts.length - 1; i >= 0; i--) {
			const ip = normalizeIpCandidate(parts[i]);
			if (ip) return ip;
		}
	}
	if (remoteAddr) {
		const ip = normalizeIpCandidate(remoteAddr);
		if (ip) return ip;
	}
	return 'local';
}

interface LimiterWindow {
	startSec: number;
	count: number;
}

export class MemoryLoginLimiter implements LoginLimiter {
	private windows = new Map<string, LimiterWindow>();
	private sweptSec = 0;

	private sweep(nowSec: number): void {
		if (this.windows.size === 0) {
			this.sweptSec = nowSec;
			return;
		}
		const active = new Map<string, LimiterWindow>();
		for (const [key, win] of this.windows) {
			if (nowSec - win.startSec < LOGIN_PERIOD_SEC) {
				active.set(key, win);
			}
		}
		this.windows = active;
		this.sweptSec = nowSec;
	}

	allow(key: string, now: Date = new Date()): boolean {
		const nowSec = Math.floor(now.getTime() / 1000);
		if (nowSec - this.sweptSec >= LOGIN_PERIOD_SEC) {
			this.sweep(nowSec);
		}
		let win = this.windows.get(key);
		if (!win && this.windows.size >= MAX_LOGIN_WINDOWS) {
			this.sweep(nowSec);
			if (this.windows.size >= MAX_LOGIN_WINDOWS) {
				return false;
			}
		}
		if (!win || nowSec - win.startSec >= LOGIN_PERIOD_SEC) {
			win = { startSec: nowSec, count: 0 };
		}
		win.count++;
		this.windows.set(key, win);
		return win.count <= LOGIN_ATTEMPTS;
	}
}

const SignInSchema = z.strictObject({
	username: z.string(),
	password: z.string(),
});

export async function handleSessionRoute(c: Context<AppEnv>, remoteAddr?: string): Promise<Response> {
	const method = c.req.method;
	if (method !== 'GET' && method !== 'POST' && method !== 'DELETE') {
		throw methodNotAllowedError(['GET', 'POST', 'DELETE']);
	}
	const ctx = c.get('ctx');
	if (method === 'POST') {
		return handleSignIn(c, ctx, remoteAddr);
	}
	const user = await readSession(ctx, c.req.raw);
	if (method === 'DELETE') {
		const token = extractSessionToken(c.req.header('cookie') ?? null, ctx.cookieName);
		if (token) {
			await ctx.db.query('DELETE FROM sessions WHERE token_hash = $1', [sha256Hex(token)]);
		}
		c.header('Set-Cookie', formatSessionCookie(ctx.cookieName, '', 0));
		return c.body(null, 204);
	}
	if (!user) {
		throw new HttpError(401, 'unauthorized', 'Войдите, чтобы продолжить.');
	}
	return c.json(user, 200);
}

async function handleSignIn(c: Context<AppEnv>, ctx: AppContext, remoteAddr?: string): Promise<Response> {
	const ip = extractClientIp(c.req.raw, remoteAddr);
	if (!ctx.logins.allow(ip, ctx.now())) {
		throw new HttpError(429, 'rate_limited', 'Слишком много попыток входа. Попробуйте снова через минуту.');
	}
	const raw = await readJsonBody(c, 4096);
	const parsed = SignInSchema.safeParse(raw);
	if (!parsed.success) {
		throw invalidInput('Проверьте поля запроса.');
	}
	const { username, password } = parsed.data;
	if (username.length > 40 || username.trim().length === 0 || password.length > 256) {
		throw invalidInput('Проверьте текстовые поля.');
	}
	const accounts = requireConfiguredAccounts(ctx);

	let matchedRole: Role | null = null;
	let expectedDigest = DUMMY_SHA256;
	let anyScrypt = false;
	for (const candidate of ROLES) {
		if (accounts[candidate].passwordHash.startsWith('scrypt$')) {
			anyScrypt = true;
		}
		if (accounts[candidate].username === username) {
			matchedRole = candidate;
			expectedDigest = accounts[candidate].passwordHash;
		}
	}
	if (matchedRole === null && anyScrypt) {
		expectedDigest = `scrypt$${DUMMY_SCRYPT_SALT}$${DUMMY_SHA256}`;
	}
	const matches = await verifyPassword(password, expectedDigest);
	if (matchedRole === null || !matches) {
		throw new HttpError(401, 'invalid_credentials', 'Неверное имя пользователя или пароль.');
	}

	const token = randomBytes(32).toString('hex');
	const tokenHash = sha256Hex(token);
	const nowMs = ctx.now().getTime();
	const expiresMs = nowMs + SESSION_SECONDS * 1000;
	const fingerprint = accounts[matchedRole].fingerprint;

	await ctx.db.tx(async client => {
		await client.query('DELETE FROM sessions WHERE expires_at <= $1', [nowMs]);
		await client.query(
			'INSERT INTO sessions (token_hash, role, credential_fingerprint, created_at, expires_at) VALUES ($1, $2, $3, $4, $5)',
			[tokenHash, matchedRole, fingerprint, nowMs, expiresMs],
		);
	});

	c.header('Set-Cookie', formatSessionCookie(ctx.cookieName, token, SESSION_SECONDS));
	const user: SessionUser = { role: matchedRole, username };
	return c.json(user, 200);
}
