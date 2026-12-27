import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { cp } from 'node:fs/promises';
import { build } from 'esbuild';
import { startRunnerProcess } from './runner-process';

const RUNNER_STATE_PATH = '.playwright/runner.json';

// Builds the Node server once and starts one shared runner/server.py for the Playwright run.
// Each test spawns its own server with an isolated PostgreSQL schema in e2e/fixtures.ts.
export default async function globalSetup(): Promise<() => Promise<void>> {
	if (!process.env.TEST_DATABASE_URL) {
		throw new Error('Set TEST_DATABASE_URL to a PostgreSQL connection string, for example postgres://postgres:test@127.0.0.1:54329/postgres?sslmode=disable.');
	}

	await build({
		entryPoints: ['server/src/index.ts', 'server/src/migrate.ts'],
		outdir: 'server/dist',
		outExtension: { '.js': '.mjs' },
		bundle: true,
		platform: 'node',
		format: 'esm',
		packages: 'external',
	});
	await cp('server/src/ai/prompts', 'server/dist/prompts', { recursive: true });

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
