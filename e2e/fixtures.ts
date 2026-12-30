import { test as base, expect, type Page } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer as createHttpServer, request as httpRequest, type ClientRequest, type IncomingMessage } from 'node:http';
import { createServer, type AddressInfo } from 'node:net';
import path from 'node:path';
import { Client, escapeIdentifier } from 'pg';
import { hashPasswordScrypt } from '../server/src/password';
import type { Attempt, Problem, Role, TutorKind } from '../shared/leetcode';
import type { SetJson, TopkaSetJson, TourJson } from '../shared/schemas';

// The Node bundles that e2e/global-setup.ts builds.
const SERVER_DIST = 'server/dist';
const RUNNER_STATE_PATH = '.playwright/runner.json';
const STRIPPED_SERVER_ENV = new Set([
	'VERTEX_PROJECT',
	'VERTEX_LOCATION',
	'GOOGLE_CLOUD_PROJECT',
	'GOOGLE_CLOUD_LOCATION',
	'GOOGLE_APPLICATION_CREDENTIALS',
]);

function databaseUrlWithSchema(baseUrl: string, schema: string): string {
	const parsed = new URL(baseUrl);
	const existingOptions = parsed.searchParams.get('options');
	const searchPathOpt = `-c search_path=${schema}`;
	parsed.searchParams.set('options', existingOptions ? `${existingOptions} ${searchPathOpt}` : searchPathOpt);
	return parsed.toString();
}

const passwords: Record<Role, string> = { parent: 'parent-test-password-001', student: 'student-test-password-01' };
let accountsPromise: Promise<string> | undefined;

// Build and memoize the LEETCODE_ACCOUNTS secret using the server scrypt$salt$key helper.
function getTestAccountsJson(): Promise<string> {
	if (!accountsPromise) {
		accountsPromise = Promise.all([
			hashPasswordScrypt(passwords.parent),
			hashPasswordScrypt(passwords.student),
		]).then(([parentHash, studentHash]) =>
			JSON.stringify({
				parent: { username: 'parent-test', passwordHash: parentHash },
				student: { username: 'student-test', passwordHash: studentHash },
			}),
		);
	}
	return accountsPromise;
}

export interface Gate {
	readonly promise: Promise<void>;
	open(): void;
}

export function createGate(): Gate {
	let open!: () => void;
	const promise = new Promise<void>(resolve => {
		open = resolve;
	});
	return { promise, open };
}

export function loadSetJsons(): SetJson[] {
	const setsDir = 'content/sets';
	return readdirSync(setsDir)
		.map(slug => JSON.parse(readFileSync(path.join(setsDir, slug, 'set.json'), 'utf8')) as SetJson)
		.sort((a, b) => a.order - b.order);
}

export function loadTopkaJsons(): TopkaSetJson[] {
	const topkaDir = 'content/topka';
	if (!existsSync(topkaDir)) return [];
	return readdirSync(topkaDir, { withFileTypes: true })
		.filter(entry => entry.isDirectory())
		.map(entry => JSON.parse(readFileSync(path.join(topkaDir, entry.name, 'set.json'), 'utf8')) as TopkaSetJson)
		.sort((a, b) => a.order - b.order);
}

export function loadTourJsons(): TourJson[] {
	const toursDir = 'content/tours';
	return readdirSync(toursDir)
		.filter(file => file.endsWith('.json'))
		.map(file => JSON.parse(readFileSync(path.join(toursDir, file), 'utf8')) as TourJson)
		.sort((a, b) => a.order - b.order);
}

export function resolveRunnerUrl(): string {
	const fromEnv = process.env.RUNNER_URL?.trim();
	if (fromEnv) return fromEnv;
	if (existsSync(RUNNER_STATE_PATH)) {
		const parsed = JSON.parse(readFileSync(RUNNER_STATE_PATH, 'utf8')) as { url?: string };
		if (parsed.url) return parsed.url;
	}
	throw new Error('RUNNER_URL is not set and .playwright/runner.json was not created by globalSetup.');
}

export async function signIn(page: Page, role: Role = 'student') {
	await page.goto('/leetcode/login');
	await page.getByLabel('Имя пользователя').fill(`${role}-test`);
	await page.getByLabel('Пароль').fill(passwords[role]);
	await page.getByRole('button', { name: 'Войти', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible();
}

// One minute between messages, so the order is fixed.
export async function addMessages(db: Client, kind: TutorKind, ref: string, messages: { author: 'student' | 'assistant'; body: string; quote?: string }[], start = '2026-10-09T10:00:00.000Z') {
	for (const [i, m] of messages.entries()) await db.query('INSERT INTO tutor_messages (id,context_kind,context_ref,author,body,quote,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)', [crypto.randomUUID(), kind, ref, m.author, m.body, m.quote ?? null, new Date(Date.parse(start) + i * 60_000).toISOString()]);
}

async function admin(sql: string) {
	const client = new Client({ connectionString: process.env.TEST_DATABASE_URL });
	await client.connect();
	try { await client.query(sql); } finally { await client.end(); }
}

async function freePort() {
	const server = createServer().listen(0, '127.0.0.1');
	await once(server, 'listening');
	const { port } = server.address() as AddressInfo;
	server.close();
	await once(server, 'close');
	return port;
}

interface WorkerServer {
	origin: string;
	db: Client;
	beginTest: (ip: string) => Promise<void>;
	logLength: () => number;
	logSlice: (start: number) => string;
}

let testSeq = 0;

// Each Playwright worker owns one PostgreSQL schema, one Node server, and one local proxy that drains in-flight requests and injects X-Forwarded-For across all contexts.
export const test = base.extend<
	{ server: { origin: string; db: Client }; db: Client; notebook: { problem: Problem; attempt: Attempt } },
	{ workerServer: WorkerServer }
>({
	workerServer: [async ({ browserName }, use) => {
		if (browserName !== 'chromium') throw new Error('Use Chromium for these checks.');
		const schema = `e2e_${randomBytes(8).toString('hex')}`;
		const apiPort = await freePort();
		const proxyPort = await freePort();
		const origin = `http://localhost:${proxyPort}`;
		const url = databaseUrlWithSchema(process.env.TEST_DATABASE_URL!, schema);
		const runnerUrl = resolveRunnerUrl();
		const accounts = await getTestAccountsJson();
		await admin(`CREATE SCHEMA ${escapeIdentifier(schema)}`);
		let log = '';
		let dbClient: Client | undefined;
		let proxy: ReturnType<typeof createHttpServer> | undefined;
		try {
			execFileSync(process.execPath, [`${SERVER_DIST}/migrate.mjs`, '--database-url', url], { stdio: 'pipe' });
			// Without VERTEX_PROJECT the server has no tutor client. The proxy on the discard port refuses each request to leetcode.com.
			const env: Record<string, string | undefined> = {
				...Object.fromEntries(Object.entries(process.env).filter(([name]) => !STRIPPED_SERVER_ENV.has(name))),
				PUBLIC_ORIGIN: origin,
				LEETCODE_ACCOUNTS: accounts,
				RUNNER_URL: runnerUrl,
				HTTPS_PROXY: 'http://127.0.0.1:9',
				NO_PROXY: '127.0.0.1,localhost',
			};
			const api = spawn(
				process.execPath,
				['--use-env-proxy', `${SERVER_DIST}/index.mjs`, '--listen', `127.0.0.1:${apiPort}`, '--database-url', url, '--assets', 'dist', '--content', 'content'],
				{ env, stdio: ['ignore', 'ignore', 'pipe'] },
			);
			const exited = once(api, 'exit');
			api.stderr.setEncoding('utf8').on('data', (chunk: string) => { log += chunk; });
			try {
				const readyDeadline = Date.now() + 15_000;
				for (;;) {
					if ((api.exitCode ?? api.signalCode) !== null) throw new Error(`The server stopped:\n${log}`);
					const ready = await fetch(`http://127.0.0.1:${apiPort}/ready`, { signal: AbortSignal.timeout(1_000) })
						.then(res => res.ok, () => false);
					if (ready) break;
					if (Date.now() >= readyDeadline) throw new Error(`The server does not answer:\n${log}`);
					await new Promise(resolve => setTimeout(resolve, 50));
				}

				const DRAIN_TIMEOUT_MS = 10_000;
				const inFlight = new Map<ClientRequest, string>();
				let activeRequests = 0;
				let currentIp = '10.0.0.1';
				const drainWaiters: (() => void)[] = [];
				proxy = createHttpServer((req, res) => {
					activeRequests++;
					let finished = false;
					let gotResponse = false;
					let resClosed = false;
					let upstreamResRef: IncomingMessage | undefined;
					const finish = () => {
						if (finished) return;
						finished = true;
						inFlight.delete(upstreamReq);
						activeRequests--;
						if (activeRequests === 0) {
							for (const waiter of drainWaiters.splice(0)) waiter();
						}
					};
					const headers = { ...req.headers };
					if (headers['x-forwarded-for'] === undefined) {
						headers['x-forwarded-for'] = currentIp;
					}
					const upstreamReq = httpRequest(
						{
							hostname: '127.0.0.1',
							port: apiPort,
							method: req.method,
							path: req.url,
							headers,
						},
						upstreamRes => {
							gotResponse = true;
							upstreamResRef = upstreamRes;
							upstreamRes.once('end', finish);
							upstreamRes.once('close', finish);
							upstreamRes.once('error', () => {
								res.destroy();
								finish();
							});
							if (resClosed || res.destroyed || res.writableEnded) {
								upstreamRes.resume();
								return;
							}
							res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
							upstreamRes.pipe(res);
						},
					);
					inFlight.set(upstreamReq, `${req.method ?? 'GET'} ${req.url ?? '/'}`);
					upstreamReq.once('error', () => {
						if (!res.headersSent && !res.writableEnded && !res.destroyed) {
							res.writeHead(502);
							res.end('Bad Gateway');
						} else {
							res.destroy();
						}
						finish();
					});
					upstreamReq.once('close', () => {
						if (!gotResponse) finish();
					});
					req.once('error', () => {
						req.unpipe(upstreamReq);
						upstreamReq.destroy();
						finish();
					});
					req.once('close', () => {
						if (!req.complete) {
							req.unpipe(upstreamReq);
							upstreamReq.destroy();
							finish();
						}
					});
					res.once('error', () => {
						resClosed = true;
						if (upstreamResRef) {
							upstreamResRef.unpipe(res);
							upstreamResRef.resume();
						} else {
							upstreamReq.destroy();
							finish();
						}
					});
					res.once('close', () => {
						resClosed = true;
						if (!res.writableFinished && upstreamResRef) {
							upstreamResRef.unpipe(res);
							upstreamResRef.resume();
						}
					});
					req.pipe(upstreamReq);
				});
				await new Promise<void>((resolve, reject) => {
					proxy!.once('error', reject);
					proxy!.listen(proxyPort, '127.0.0.1', () => {
						proxy!.off('error', reject);
						resolve();
					});
				});

				dbClient = new Client({ connectionString: process.env.TEST_DATABASE_URL, options: `-c search_path=${schema}` });
				await dbClient.connect();
				const tableRes = await dbClient.query<{ tablename: string }>(
					"SELECT tablename FROM pg_tables WHERE schemaname = $1 AND tablename <> 'schema_migrations' ORDER BY tablename",
					[schema],
				);
				const tables = tableRes.rows.map(row => escapeIdentifier(row.tablename));
				const truncateSql = tables.length > 0 ? `TRUNCATE ${tables.join(', ')} RESTART IDENTITY CASCADE` : '';
				const activeDb = dbClient;
				await use({
					origin,
					db: activeDb,
					beginTest: async (ip: string) => {
						const deadline = Date.now() + DRAIN_TIMEOUT_MS;
						for (;;) {
							if (activeRequests === 0) break;
							const remaining = deadline - Date.now();
							if (remaining <= 0) {
								const stuck = [...inFlight.values()].join(', ');
								for (const req of inFlight.keys()) req.destroy();
								throw new Error(`Worker proxy still had ${activeRequests} active request(s) after ${DRAIN_TIMEOUT_MS} ms: ${stuck}`);
							}
							await new Promise<void>(resolve => {
								let settled = false;
								const done = () => {
									if (settled) return;
									settled = true;
									clearTimeout(timer);
									const idx = drainWaiters.indexOf(done);
									if (idx >= 0) drainWaiters.splice(idx, 1);
									resolve();
								};
								const timer = setTimeout(done, remaining);
								drainWaiters.push(done);
							});
						}
						currentIp = ip;
						if (truncateSql) await activeDb.query(truncateSql);
					},
					logLength: () => log.length,
					logSlice: (start: number) => log.slice(start),
				});
			} finally {
				if (proxy) {
					proxy.closeAllConnections();
					await new Promise<void>(resolve => {
						proxy!.close(() => resolve());
					});
				}
				await dbClient?.end().catch(() => {});
				if ((api.exitCode ?? api.signalCode) === null) {
					api.kill('SIGTERM');
				}
				let killTimer: ReturnType<typeof setTimeout> | undefined;
				const killEscalation = new Promise<void>(resolve => {
					killTimer = setTimeout(() => {
						if ((api.exitCode ?? api.signalCode) === null) {
							api.kill('SIGKILL');
						}
						resolve();
					}, 3_000);
				});
				try {
					await Promise.race([exited, killEscalation]);
					await exited;
				} finally {
					if (killTimer !== undefined) clearTimeout(killTimer);
				}
			}
		} finally {
			await admin(`DROP SCHEMA ${escapeIdentifier(schema)} CASCADE`);
		}
	}, { scope: 'worker' }],
	server: async ({ workerServer }, use, testInfo) => {
		const seq = testSeq++;
		const ip = `10.${(testInfo.parallelIndex % 250) + 1}.${Math.floor(seq / 254) % 256}.${(seq % 254) + 1}`;
		await workerServer.beginTest(ip);
		const logStart = workerServer.logLength();
		try {
			await use({ origin: workerServer.origin, db: workerServer.db });
		} finally {
			if (testInfo.status !== testInfo.expectedStatus) {
				await testInfo.attach('server log', { body: workerServer.logSlice(logStart), contentType: 'text/plain' });
			}
		}
	},
	baseURL: async ({ server }, use) => { await use(server.origin); },
	db: async ({ server }, use) => {
		await use(server.db);
	},
	notebook: async ({ page, baseURL }, use) => {
		await signIn(page);
		const headers = { Origin: new URL(baseURL!).origin };
		const created = await page.request.post('/leetcode/api/problems', { headers, data: { url: 'https://leetcode.com/problems/two-sum/', number: 1, title: 'Two Sum', difficulty: 'easy', topics: ['Arrays'], summary: 'Find two values with the target sum.' } });
		expect(created.status()).toBe(201);
		const problem = await created.json() as Problem;
		const response = await page.request.post(`/leetcode/api/problems/${problem.id}/attempts`, { headers, data: {} });
		expect(response.status()).toBe(201);
		const attempt = await response.json() as Attempt;
		// The server gets the two-sum examples and statement from leetcode.com. The routes cover every page of the context. A test that needs them adds its own page route, which comes first.
		await page.context().route('**/leetcode/api/problems/*/tests', route => route.fulfill({ json: { spec: null, source: 'none', standard: [], own: [], skeleton: '' } }));
		await page.context().route('**/leetcode/api/problems/*/statement', route => route.fulfill({ json: { html: null, text: null, editorial: null } }));
		await page.goto(`/leetcode/problems/${problem.id}`);
		await expect(page.getByLabel('Основная идея', { exact: true })).toBeVisible();
		await use({ problem, attempt });
	},
});

export type CSPViolation = { directive: string; blocked: string; file: string };

export async function watchSiteCSP(page: Page) {
	const pageErrors: string[] = [];
	const violations: CSPViolation[] = [];
	const documentHeaders: { path: string; csp: string | undefined; xfo: string | undefined }[] = [];
	page.on('pageerror', err => pageErrors.push(err.message));
	page.on('response', res => {
		if (res.request().resourceType() !== 'document') return;
		const status = res.status();
		if (status >= 300 && status < 400) return;
		const { pathname } = new URL(res.url());
		documentHeaders.push({
			path: pathname,
			csp: res.headers()['content-security-policy'],
			xfo: res.headers()['x-frame-options'],
		});
	});
	const bindingName = `__redlampRecordCsp_${randomBytes(6).toString('hex')}`;
	await page.exposeFunction(bindingName, (violation: CSPViolation) => {
		violations.push(violation);
	});
	await page.addInitScript(fnName => {
		document.addEventListener('securitypolicyviolation', event => {
			const record = (window as unknown as Record<string, ((v: CSPViolation) => void) | undefined>)[fnName];
			if (record) {
				record({
					directive: event.violatedDirective,
					blocked: event.blockedURI,
					file: event.sourceFile,
				});
			}
		});
	}, bindingName);
	return {
		pageErrors,
		violations: async () => {
			await page.evaluate(() => {});
			return [...violations];
		},
		assertHeaders: () => {
			expect(documentHeaders.length).toBeGreaterThan(0);
			for (const entry of documentHeaders) {
				expect(entry.csp, `Content-Security-Policy header on ${entry.path}`).toContain("default-src 'self'");
				expect(entry.csp, `Content-Security-Policy header on ${entry.path}`).toContain("frame-src 'none'");
				expect(entry.csp, `Content-Security-Policy header on ${entry.path}`).toContain("frame-ancestors 'none'");
				expect(entry.csp, `Content-Security-Policy header on ${entry.path}`).not.toContain('fonts.googleapis');
				expect(entry.xfo, `X-Frame-Options header on ${entry.path}`).toBe('DENY');
			}
		},
	};
}

export { expect };
