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

	it('starts local runner, passes /live and /run, and shuts down cleanly', async () => {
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
			}),
		});
		expect(runResp.status).toBe(200);
		const data = (await runResp.json()) as RunResponse;
		expect(data.results).toHaveLength(1);
		expect(data.results[0].output).toBe('5\n');
		expect(data.results[0].error).toBeNull();

		const url = runner.url;
		await runner.stop();
		await runner.stop();
		runner = null;

		await expect(fetch(`${url}/live`)).rejects.toThrow();
	});
});
