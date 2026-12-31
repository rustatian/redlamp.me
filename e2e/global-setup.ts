import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildServer } from '../scripts/build';
import { startRunnerProcess } from './runner-process';

const RUNNER_STATE_PATH = '.playwright/runner.json';

function latestMtimeMs(targetPath: string): number {
	const stat = statSync(targetPath);
	if (!stat.isDirectory()) return stat.mtimeMs;
	let latest = stat.mtimeMs;
	for (const entry of readdirSync(targetPath, { withFileTypes: true })) {
		const childMtime = latestMtimeMs(path.join(targetPath, entry.name));
		if (childMtime > latest) latest = childMtime;
	}
	return latest;
}

function isServerBuildFresh(): boolean {
	const promptOutputs = readdirSync('server/src/ai/prompts').map(name => path.join('server/dist/prompts', name));
	const outputs = ['server/dist/index.mjs', 'server/dist/migrate.mjs', 'server/dist/content-bundle.json', ...promptOutputs];
	if (outputs.some(out => !existsSync(out))) return false;
	const oldestOutput = Math.min(...outputs.map(out => statSync(out).mtimeMs));
	const newestSource = Math.max(
		latestMtimeMs('server/src'),
		latestMtimeMs('shared'),
		latestMtimeMs('content'),
	);
	return oldestOutput >= newestSource;
}

// Ensures the Node server bundle is up to date and starts one shared runner/server.py for the Playwright run.
// Each Playwright worker spawns one server with an isolated PostgreSQL schema in e2e/fixtures.ts, and each test drains requests, rotates X-Forwarded-For, and truncates tables.
export default async function globalSetup(): Promise<() => Promise<void>> {
	if (!process.env.TEST_DATABASE_URL) {
		throw new Error('Set TEST_DATABASE_URL to a PostgreSQL connection string, for example postgres://postgres:test@127.0.0.1:54329/postgres?sslmode=disable.');
	}

	if (!isServerBuildFresh()) {
		await buildServer();
	}

	mkdirSync('.playwright', { recursive: true });
	const externalRunnerUrl = process.env.RUNNER_URL?.trim();
	if (externalRunnerUrl) {
		writeFileSync(RUNNER_STATE_PATH, JSON.stringify({ url: externalRunnerUrl }));
		return async () => {
			rmSync(RUNNER_STATE_PATH, { force: true });
		};
	}

	const runner = await startRunnerProcess();
	process.env.RUNNER_URL = runner.url;
	writeFileSync(RUNNER_STATE_PATH, JSON.stringify({ url: runner.url }));
	return async () => {
		try {
			await runner.stop();
		} finally {
			rmSync(RUNNER_STATE_PATH, { force: true });
		}
	};
}
