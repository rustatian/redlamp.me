import { afterEach, describe, expect, it } from 'vitest';
import { startRunnerProcess, type RunnerProcess } from '../e2e/runner-process.ts';

interface RunResponse {
	results: {
		output: string;
		stdout: string;
		error: { message: string; line: number | null } | null;
		ms: number;
	}[];
}

describe('e2e runner-process helper', () => {
	let runner: RunnerProcess | null = null;

	afterEach(async () => {
		if (runner) {
			await runner.stop();
			runner = null;
		}
	});

	it('starts local runner, passes /live and /run, and shuts down cleanly on concurrent stop', async () => {
		runner = await startRunnerProcess();
		expect(runner.port).toBeGreaterThan(0);

		const liveResp = await fetch(`${runner.url}/live`);
		expect(liveResp.status).toBe(200);
		expect(await liveResp.text()).toBe('ok');

		const runResp = await fetch(`${runner.url}/run`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				code: 'a, b = map(int, input().split())\nprint(a + b)\n',
				spec: { mode: 'stdio' },
				inputs: ['2 3\n'],
				timeoutSec: 5,
			}),
		});
		expect(runResp.status).toBe(200);
		const data = (await runResp.json()) as RunResponse;
		expect(data.results).toHaveLength(1);
		expect(data.results[0].error).toBeNull();
		expect(data.results[0].output).toBe('5\n');

		const url = runner.url;
		const active = runner;
		runner = null;
		let firstSettled = false;
		const firstStop = active.stop().finally(() => {
			firstSettled = true;
		});
		const secondStop = active.stop();
		await secondStop;
		expect(firstSettled).toBe(true);
		await expect(fetch(`${url}/live`)).rejects.toThrow(TypeError);
		await firstStop;
	});

	it('rejects cleanly when pythonBin does not exist', async () => {
		await expect(
			startRunnerProcess({ pythonBin: '/nonexistent/python3.14-missing', startupTimeoutMs: 2_000 }),
		).rejects.toThrow('Failed to spawn redlamp-runner');
	});
});
