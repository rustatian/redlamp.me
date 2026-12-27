import { randomInt as cryptoRandomInt } from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createAdaptorServer, type HttpBindings } from '@hono/node-server';
import { createApp, pingWithRetry } from './app.ts';
import {
	cookieNameForOrigin,
	MemoryLoginLimiter,
	parseAccounts,
	validatePublicOrigin,
} from './auth.ts';
import { loadContentStore, resolveContentDir } from './content.ts';
import type { AppContext } from './context.ts';
import { openCloudSql, openDatabaseUrl, type ManagedDbPool } from './db.ts';
import { createLeetCodeClient } from './leetcode.ts';
import { createRunnerClient } from './runnerClient.ts';
import { createShellRenderer } from './shell.ts';
import { createStaticHandler } from './static.ts';

function logJson(severity: 'INFO' | 'WARNING' | 'ERROR', message: string, fields: Record<string, unknown> = {}): void {
	console.error(JSON.stringify({ severity, message, ...fields }));
}

interface ServerCliFlags {
	listen: string;
	databaseUrl: string;
	assetsDir: string;
	contentDir: string;
}

function parseServerArgs(argv: readonly string[]): ServerCliFlags {
	const flags: ServerCliFlags = {
		listen: '',
		databaseUrl: '',
		assetsDir: '',
		contentDir: '',
	};
	for (let i = 0; i < argv.length; i++) {
		let arg = argv[i];
		if (!arg.startsWith('-')) {
			throw new Error(`unexpected argument: ${arg}`);
		}
		while (arg.startsWith('-')) arg = arg.slice(1);
		let name = arg;
		let value: string | undefined;
		const eq = arg.indexOf('=');
		if (eq >= 0) {
			name = arg.slice(0, eq);
			value = arg.slice(eq + 1);
		} else {
			value = argv[++i];
			if (value === undefined) {
				throw new Error(`missing value for --${name}`);
			}
		}
		if (name === 'listen') flags.listen = value;
		else if (name === 'database-url') flags.databaseUrl = value;
		else if (name === 'assets') flags.assetsDir = value;
		else if (name === 'content') flags.contentDir = value;
		else throw new Error(`unknown flag --${name}`);
	}
	return flags;
}

function parseListenAddr(listenAddr: string): { host: string; port: number } {
	const trimmed = listenAddr.trim();
	if (trimmed.startsWith(':')) {
		const port = Number(trimmed.slice(1));
		if (!Number.isInteger(port) || port < 0 || port > 65535) {
			throw new Error(`invalid listen port in ${JSON.stringify(listenAddr)}`);
		}
		return { host: '0.0.0.0', port };
	}
	const lastColon = trimmed.lastIndexOf(':');
	if (lastColon < 0) {
		throw new Error(`listen address must have host:port or :port form: ${JSON.stringify(listenAddr)}`);
	}
	let host = trimmed.slice(0, lastColon);
	if (host.startsWith('[') && host.endsWith(']')) {
		host = host.slice(1, -1);
	}
	const port = Number(trimmed.slice(lastColon + 1));
	if (!Number.isInteger(port) || port < 0 || port > 65535) {
		throw new Error(`invalid listen port in ${JSON.stringify(listenAddr)}`);
	}
	return { host: host || '0.0.0.0', port };
}

async function openDatabase(dbUrl: string): Promise<ManagedDbPool> {
	if (dbUrl) {
		return openDatabaseUrl(dbUrl, { max: 5 });
	}
	return openCloudSql({
		instance: process.env.CLOUDSQL_INSTANCE ?? '',
		user: process.env.CLOUDSQL_USER ?? '',
		database: process.env.CLOUDSQL_DATABASE || 'postgres',
		max: 3,
	});
}

function createVertexClient(): GoogleGenAI | null {
	const project = process.env.VERTEX_PROJECT?.trim() ?? '';
	if (!project) return null;
	const location = process.env.VERTEX_LOCATION?.trim() || 'eu';
	try {
		return new GoogleGenAI({ vertexai: true, project, location });
	} catch (err) {
		logJson('WARNING', 'vertex ai client unavailable', {
			err: err instanceof Error ? err.message : String(err),
		});
		return null;
	}
}

async function drainActiveTasks(tasks: Set<Promise<unknown>>, timeoutMs: number): Promise<void> {
	if (tasks.size === 0) return;
	const snapshot = [...tasks].map(p => p.catch(() => {}));
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		await Promise.race([
			Promise.all(snapshot),
			new Promise<void>(resolve => {
				timer = setTimeout(resolve, timeoutMs);
			}),
		]);
	} finally {
		if (timer) clearTimeout(timer);
	}
}

async function run(): Promise<void> {
	const flags = parseServerArgs(process.argv.slice(2));
	const listenAddr = flags.listen || `:${process.env.PORT || '8080'}`;
	const dbUrl = flags.databaseUrl || process.env.DATABASE_URL || '';
	const assetsDir = flags.assetsDir || process.env.SITE_DIR || '';
	const contentDir = resolveContentDir(flags.contentDir || undefined);
	const publicOrigin = validatePublicOrigin(process.env.PUBLIC_ORIGIN ?? '');

	const pool = await openDatabase(dbUrl);
	let closedPool = false;
	const closePoolOnce = async () => {
		if (closedPool) return;
		closedPool = true;
		await pool.close();
	};

	try {
		await pingWithRetry(() => pool.ping(), 5, 200);
		const content = loadContentStore(contentDir);
		const staticHandler = assetsDir ? createStaticHandler(assetsDir) : null;
		const shellRenderer = createShellRenderer(assetsDir || undefined);
		const accounts = parseAccounts(process.env.LEETCODE_ACCOUNTS ?? '');
		if (!accounts) {
			logJson('WARNING', 'the accounts secret is not valid, so sign-in is not available');
		}
		const ai = createVertexClient();
		const runner = createRunnerClient(process.env.RUNNER_URL);

		const ctx: AppContext = {
			db: pool,
			content,
			runner,
			origin: publicOrigin,
			cookieName: cookieNameForOrigin(publicOrigin),
			accounts,
			logins: new MemoryLoginLimiter(),
			leetcode: createLeetCodeClient(),
			ai,
			activeTutorTasks: new Set(),
			tutorLocks: new Set(),
			thinkingEveryMs: 10_000,
			now: () => new Date(),
			randomInt: max => cryptoRandomInt(max),
		};

		const app = createApp({
			ctx,
			staticHandler,
			shellRenderer,
			getRemoteAddr: c => {
				const env = c.env as Partial<HttpBindings> | undefined;
				return env?.incoming?.socket?.remoteAddress;
			},
		});

		const { host, port } = parseListenAddr(listenAddr);
		const server = createAdaptorServer({ fetch: app.fetch }) as HttpServer;
		// Allow 9-minute Vertex AI SSE streaming while bounding slow headers and requests.
		server.requestTimeout = 60_000;
		server.timeout = 0;
		server.headersTimeout = 15_000;
		server.keepAliveTimeout = 120_000;

		await new Promise<void>((resolve, reject) => {
			server.once('error', reject);
			server.listen(port, host, () => {
				server.off('error', reject);
				resolve();
			});
		});

		const address = server.address();
		const boundAddr = typeof address === 'string'
			? address
			: address
				? `${address.address}:${address.port}`
				: listenAddr;
		logJson('INFO', 'listening', { addr: boundAddr });

		let shuttingDown = false;
		const shutdown = async () => {
			if (shuttingDown) return;
			shuttingDown = true;
			logJson('INFO', 'shutting down');
			const closePromise = new Promise<void>(resolve => {
				server.close(() => resolve());
			});
			// Share one 8s deadline across task drain and HTTP close so closePoolOnce fits inside Cloud Run's 10s SIGTERM window.
			let timer: ReturnType<typeof setTimeout> | undefined;
			const deadline = new Promise<void>(resolve => {
				timer = setTimeout(resolve, 8_000);
			});
			try {
				await Promise.race([
					Promise.all([drainActiveTasks(ctx.activeTutorTasks, 8_000), closePromise]),
					deadline,
				]);
			} finally {
				if (timer !== undefined) clearTimeout(timer);
			}
			server.closeAllConnections?.();
			await closePoolOnce();
			process.exit(0);
		};

		process.on('SIGTERM', () => {
			void shutdown();
		});
		process.on('SIGINT', () => {
			void shutdown();
		});
	} catch (err) {
		await closePoolOnce();
		throw err;
	}
}

const isEntrypoint = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
	run().catch(err => {
		logJson('ERROR', 'server stopped with error', {
			err: err instanceof Error ? err.message : String(err),
		});
		process.exit(1);
	});
}
