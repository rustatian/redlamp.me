import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';

export interface RunnerProcessOptions {
	pythonBin?: string;
	serverPath?: string;
	startupTimeoutMs?: number;
	stopTimeoutMs?: number;
}

export interface RunnerProcess {
	readonly url: string;
	readonly port: number;
	stop(): Promise<void>;
}

const DEFAULT_STARTUP_TIMEOUT_MS = 10_000;
const DEFAULT_STOP_TIMEOUT_MS = 5_000;
const POLL_INTERVAL_MS = 50;

function parsePythonVersion(output: string): { major: number; minor: number } | null {
	const trimmed = output.trim();
	if (!trimmed.startsWith('Python ')) return null;
	const versionText = trimmed.slice('Python '.length).split(' ')[0];
	const parts = versionText.split('.');
	if (parts.length < 2) return null;
	const major = Number(parts[0]);
	const minor = Number(parts[1]);
	if (!Number.isInteger(major) || !Number.isInteger(minor)) return null;
	return { major, minor };
}

function resolvePythonBin(explicit?: string): string {
	if (explicit) return explicit;
	const envPython = process.env.RUNNER_PYTHON;
	if (envPython) return envPython;
	const candidates = ['/opt/homebrew/bin/python3.14', 'python3.14', 'python3'];
	for (const candidate of candidates) {
		try {
			const out = execFileSync(candidate, ['--version'], {
				encoding: 'utf8',
				stdio: ['ignore', 'pipe', 'pipe'],
			});
			const parsed = parsePythonVersion(out);
			if (parsed && parsed.major === 3 && parsed.minor >= 12) {
				return candidate;
			}
		} catch {
			// Try the next candidate.
		}
	}
	throw new Error('Python 3.12+ binary was not found for runner/server.py');
}

function allocateFreePort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const server = net.createServer();
		server.unref();
		server.on('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const addr = server.address();
			if (!addr || typeof addr === 'string') {
				server.close();
				reject(new Error('Failed to allocate loopback port'));
				return;
			}
			const { port } = addr;
			server.close(err => {
				if (err) reject(err);
				else resolve(port);
			});
		});
	});
}

function sleep(ms: number): Promise<void> {
	return new Promise(resolve => {
		setTimeout(resolve, ms);
	});
}

async function waitForExit(
	child: ChildProcess,
	timeoutMs: number,
	getSpawnError: () => Error | null,
): Promise<boolean> {
	if (getSpawnError() !== null || child.exitCode !== null || child.signalCode !== null) return true;
	return new Promise(resolve => {
		let settled = false;
		const finish = (exited: boolean) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			child.off('exit', onExit);
			child.off('error', onError);
			resolve(exited);
		};
		const timer = setTimeout(() => finish(false), timeoutMs);
		const onExit = () => finish(true);
		const onError = () => finish(true);
		child.once('exit', onExit);
		child.once('error', onError);
	});
}

/** Start a local redlamp-runner process on a free 127.0.0.1 port and wait for GET /live. */
export async function startRunnerProcess(options: RunnerProcessOptions = {}): Promise<RunnerProcess> {
	const pythonBin = resolvePythonBin(options.pythonBin);
	const serverPath = options.serverPath ?? path.resolve(import.meta.dirname, '..', 'runner', 'server.py');
	const startupTimeoutMs = options.startupTimeoutMs ?? DEFAULT_STARTUP_TIMEOUT_MS;
	const stopTimeoutMs = options.stopTimeoutMs ?? DEFAULT_STOP_TIMEOUT_MS;
	const port = await allocateFreePort();
	const url = `http://127.0.0.1:${port}`;

	const child = spawn(pythonBin, ['-I', '-B', serverPath, '--listen', `127.0.0.1:${port}`], {
		stdio: ['ignore', 'ignore', 'pipe'],
	});

	const state: { spawnError: Error | null } = { spawnError: null };
	child.once('error', err => {
		state.spawnError = err;
	});

	let stderrLog = '';
	child.stderr?.setEncoding('utf8');
	child.stderr?.on('data', (chunk: string) => {
		if (stderrLog.length < 8192) {
			stderrLog += chunk.slice(0, 8192 - stderrLog.length);
		}
	});

	let stopPromise: Promise<void> | null = null;
	const stop = (): Promise<void> => {
		if (stopPromise) return stopPromise;
		stopPromise = (async () => {
			if (state.spawnError !== null || child.exitCode !== null || child.signalCode !== null) return;
			child.kill('SIGTERM');
			const exited = await waitForExit(child, stopTimeoutMs, () => state.spawnError);
			if (!exited && state.spawnError === null && child.exitCode === null && child.signalCode === null) {
				child.kill('SIGKILL');
				await waitForExit(child, 2_000, () => state.spawnError);
			}
		})();
		return stopPromise;
	};

	const checkChildAlive = (): void => {
		if (state.spawnError !== null) {
			throw new Error(`Failed to spawn redlamp-runner (${pythonBin}): ${state.spawnError.message}`);
		}
		if (child.exitCode !== null || child.signalCode !== null) {
			throw new Error(
				`redlamp-runner exited during startup (code=${String(child.exitCode)}, signal=${String(child.signalCode)}): ${stderrLog.trim()}`,
			);
		}
	};

	const deadline = Date.now() + startupTimeoutMs;
	while (Date.now() < deadline) {
		checkChildAlive();
		try {
			const remainingMs = Math.max(100, deadline - Date.now());
			const resp = await fetch(`${url}/live`, { signal: AbortSignal.timeout(remainingMs) });
			if (resp.status === 200 && (await resp.text()) === 'ok') {
				checkChildAlive();
				return { url, port, stop };
			}
		} catch (err) {
			checkChildAlive();
			void err;
		}
		await sleep(POLL_INTERVAL_MS);
	}

	await stop();
	throw new Error(`redlamp-runner did not pass /live within ${startupTimeoutMs} ms: ${stderrLog.trim()}`);
}
