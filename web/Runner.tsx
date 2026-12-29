import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
	sha256,
	type Expected,
	type Judgement,
	type ProblemTests,
	type TestCase,
	type TestRun,
	type TestSpec,
	type WorkspaceScope,
} from '../shared/leetcode';
import { api, message } from './api';
import { diffInline } from './diff';
import { checkCode, runTests, type Diagnostic, type PythonMode, type RunResult } from './python';
import { previewText } from './text';

const notes = {
	constraints: 'Ввод нарушает ограничения задачи.',
	input: 'Решение-образец не смогло прочитать ввод.',
	size: 'Верный ответ слишком большой для проверки.',
	none: 'Для этой задачи нет решения-образца.',
};
type Case = TestCase & { note?: string | undefined };
const ownCase = (input: string, answer: Expected): Case => ({
	input,
	expected: answer && 'value' in answer ? answer.value : null,
	note: answer ? ('error' in answer ? notes[answer.error] : undefined) : notes.none,
});

const EMPTY_DIAGNOSTICS: Diagnostic[] = [];

/** Debounced 400 ms Python linter that cancels immediately when Run or Submit starts and resumes cleanly once idle. */
export function usePythonLint({
	code,
	live,
	mode,
	paused,
}: {
	code: string;
	live: boolean;
	mode: PythonMode;
	paused: boolean;
}) {
	const [rawDiagnostics, setRawDiagnostics] = useState<Diagnostic[]>(EMPTY_DIAGNOSTICS);
	const enabled = live && code.trim().length > 0;
	const [prevEnabled, setPrevEnabled] = useState(enabled);
	if (prevEnabled !== enabled) {
		setPrevEnabled(enabled);
		if (!enabled) setRawDiagnostics(EMPTY_DIAGNOSTICS);
	}
	const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const abortRef = useRef<AbortController | null>(null);
	const lintedKeyRef = useRef<string>('');

	const cancel = useCallback(() => {
		clearTimeout(timerRef.current);
		timerRef.current = undefined;
		abortRef.current?.abort();
		abortRef.current = null;
	}, []);

	useEffect(() => {
		if (!enabled) {
			cancel();
			lintedKeyRef.current = '';
			return;
		}
		if (paused) {
			cancel();
			return;
		}
		const key = `${mode}\0${code}`;
		if (lintedKeyRef.current === key) return;

		let active = true;
		const controller = new AbortController();
		abortRef.current = controller;
		timerRef.current = setTimeout(() => {
			void checkCode(code, mode, controller.signal).then(
				value => {
					if (active && !controller.signal.aborted) {
						lintedKeyRef.current = key;
						setRawDiagnostics(value.length === 0 ? EMPTY_DIAGNOSTICS : value);
					}
				},
				() => {
					if (active && !controller.signal.aborted) setRawDiagnostics(EMPTY_DIAGNOSTICS);
				},
			);
		}, 400);

		return () => {
			active = false;
			clearTimeout(timerRef.current);
			timerRef.current = undefined;
			controller.abort();
			if (abortRef.current === controller) abortRef.current = null;
		};
	}, [code, enabled, mode, paused, cancel]);

	return { diagnostics: enabled ? rawDiagnostics : EMPTY_DIAGNOSTICS, cancel };
}

/** Deterministic contract badges rendered directly from typed problem.spec fields. */
function SpecNotices({ spec }: { spec?: TestSpec | null | undefined }) {
	if (!spec) return null;
	const notices: string[] = [];
	if (spec.mode === 'call' && (spec.order === 'any' || spec.order === 'any-nested')) {
		notices.push('Порядок элементов в ответе не важен');
	}
	if (spec.mode === 'stdio' && spec.ignoreCase) {
		notices.push('Регистр букв в ответе не важен');
	}
	if (notices.length === 0) return null;
	return (
		<div className="tags spec-notices" role="note" aria-label="Правила проверки">
			{notices.map(text => (
				<span className="tag" key={text}>
					{text}
				</span>
			))}
		</div>
	);
}

function stripTrailingNewlines(text: string): string {
	let end = text.length;
	while (end > 0 && (text[end - 1] === '\n' || text[end - 1] === '\r')) end--;
	return text.slice(0, end);
}

function TestResultDiff({ expected, actual }: { expected: string; actual: string }) {
	const diff = diffInline(stripTrailingNewlines(expected), stripTrailingNewlines(actual));
	if (diff.mode === 'inline') {
		return (
			<div className="test-diff" aria-label="Сравнение ответов">
				<span className="diff-row">
					<span className="diff-sign">-</span>
					<code>
						{diff.prefix}
						{diff.expectedMid && <del className="diff-del">{diff.expectedMid}</del>}
						{diff.suffix}
					</code>
				</span>
				<span className="diff-row">
					<span className="diff-sign">+</span>
					<code>
						{diff.prefix}
						{diff.actualMid && <ins className="diff-ins">{diff.actualMid}</ins>}
						{diff.suffix}
					</code>
				</span>
			</div>
		);
	}
	return (
		<div className="test-diff" aria-label="Сравнение ответов">
			{diff.lines.map((line, i) => (
				<span key={i} className={`diff-row diff-${line.kind}`}>
					<span className="diff-sign">{line.kind === 'del' ? '-' : line.kind === 'add' ? '+' : ' '}</span>
					<code>{line.text}</code>
				</span>
			))}
		</div>
	);
}

// Runs visible tests and optional scratchpad input against the isolated server runner.
export function Runner({
	problemId,
	code,
	tests,
	latest,
	record,
	checker,
	before,
	after,
	diagnostics = EMPTY_DIAGNOSTICS,
	onStartRun,
	onEndRun,
	registerRun,
}: {
	problemId?: string | undefined;
	code: string;
	tests?: ProblemTests | undefined;
	latest?: TestRun | undefined;
	record?: ((run: Pick<TestRun, 'passed' | 'total' | 'codeHash'>) => Promise<void>) | undefined;
	checker?: string | undefined;
	before: ReactNode;
	after: ReactNode;
	diagnostics?: readonly Diagnostic[] | undefined;
	onStartRun?: (() => void) | undefined;
	onEndRun?: (() => void) | undefined;
	registerRun?: ((fn: (() => void) | null) => void) | undefined;
}) {
	const [results, setResults] = useState<RunResult[]>([]);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [hash, setHash] = useState('');
	const [ran, setRan] = useState<Case[]>([]);
	const [scratchInput, setScratchInput] = useState('');
	const [scratchBusy, setScratchBusy] = useState(false);
	const [scratchResult, setScratchResult] = useState<RunResult | null>(null);
	const [scratchError, setScratchError] = useState('');

	const total = ran.filter(item => item.expected !== null).length;
	const activeRun = useRef<AbortController | null>(null);
	const activeScratch = useRef<AbortController | null>(null);
	const shownDiagnostics = diagnostics;

	useEffect(
		() => () => {
			activeRun.current?.abort();
			activeScratch.current?.abort();
		},
		[],
	);

	useEffect(() => {
		let current = true;
		void sha256(code).then(value => {
			if (current) setHash(value);
		});
		return () => {
			current = false;
		};
	}, [code]);

	const canRunTests = Boolean(tests?.spec && tests.standard.length + tests.own.length > 0 && code.trim() && !busy);

	const run = useCallback(async () => {
		if (!tests?.spec || tests.standard.length + tests.own.length === 0 || !code.trim()) return;
		activeRun.current?.abort();
		const controller = new AbortController();
		activeRun.current = controller;
		onStartRun?.();
		setBusy(true);
		setError('');
		setResults([]);
		setRan([]);
		let passed = 0;
		try {
			const { own, standard, spec } = tests;
			const answers =
				problemId && own.length
					? (
							await api<{ expected: Expected[] }>(`/problems/${problemId}/tests/expected`, {
								method: 'POST',
								body: JSON.stringify({ inputs: own.map(test => test.input) }),
								signal: controller.signal,
							})
						).expected
					: [];
			if (controller.signal.aborted) return;
			const cases = [
				...standard,
				...own.map((test, index) => (problemId ? ownCase(test.input, answers[index]) : { input: test.input, expected: null })),
			];
			setRan(cases);
			const runSpec = checker ? { ...spec, checker } : spec;
			await runTests(
				code,
				runSpec,
				cases,
				result => {
					passed += Number(result.ok === true);
					setResults(items => [...items, result]);
				},
				2,
				controller.signal,
			);
			if (controller.signal.aborted) return;
			await record?.({ passed, total: cases.filter(item => item.expected !== null).length, codeHash: await sha256(code) });
		} catch (err) {
			if (!controller.signal.aborted) setError(message(err));
		} finally {
			if (activeRun.current === controller) {
				activeRun.current = null;
				setBusy(false);
			}
			onEndRun?.();
		}
	}, [tests, code, problemId, checker, record, onStartRun, onEndRun]);

	useEffect(() => {
		if (!registerRun) return;
		registerRun(canRunTests ? () => void run() : null);
		return () => registerRun(null);
	}, [registerRun, canRunTests, run]);

	async function runScratchpad() {
		if (!code.trim() || scratchBusy) return;
		activeScratch.current?.abort();
		const controller = new AbortController();
		activeScratch.current = controller;
		onStartRun?.();
		setScratchBusy(true);
		setScratchError('');
		setScratchResult(null);
		try {
			const baseSpec: TestSpec = tests?.spec ?? { mode: 'stdio' };
			const runSpec = checker ? { ...baseSpec, checker } : baseSpec;
			await runTests(
				code,
				runSpec,
				[{ input: scratchInput, expected: null }],
				result => {
					if (!controller.signal.aborted) setScratchResult(result);
				},
				2,
				controller.signal,
			);
		} catch (err) {
			if (!controller.signal.aborted) setScratchError(message(err));
		} finally {
			if (activeScratch.current === controller) {
				activeScratch.current = null;
				setScratchBusy(false);
			}
			onEndRun?.();
		}
	}

	return (
		<div className="stack">
			{shownDiagnostics.length > 0 && (
				<ul className="messages" aria-label="Замечания к коду">
					{shownDiagnostics.map((item, index) => (
						<li key={index}>{item.message}</li>
					))}
				</ul>
			)}
			<SpecNotices spec={tests?.spec} />
			<div className="row">
				{before}
				{tests &&
					(tests.spec && tests.standard.length + tests.own.length > 0 ? (
						<button
							type="button"
							disabled={busy || !code.trim()}
							onClick={() => void run()}
							data-tip="Запустить код на видимых тестах (Ctrl/Cmd+Enter)."
						>
							Запустить тесты
						</button>
					) : (
						<p>Тестов для этой задачи пока нет.</p>
					))}
				{after}
			</div>
			{latest &&
				latest.total > 0 &&
				latest.codeHash === hash &&
				(latest.passed === latest.total ? (
					<p>
						<span className="tag good">Тесты пройдены</span>
					</p>
				) : (
					!record && (
						<p>
							Последний запуск: пройдено {latest.passed} из {latest.total}
						</p>
					)
				))}
			{error && (
				<p className="error" role="alert">
					{error}
				</p>
			)}
			{results.length > 0 && (
				<ol className="messages" aria-label="Результаты тестов">
					{results.map((result, index) => {
						const testCase = ran[index];
						const expected = testCase.expected;
						return (
							<li
								key={index}
								aria-label={`Тест ${index + 1}`}
								className={result.ok === null ? undefined : result.ok ? 'pass' : 'fail'}
							>
								<div className="row spread">
									<strong>
										Тест {index + 1}: {result.ok === null ? 'без проверки' : result.ok ? '✓' : '✗'}
									</strong>
									<span className="small test-ms">{result.ms} мс</span>
								</div>
								<span className="prose">
									Ввод: <code>{testCase.input}</code>
								</span>
								{expected !== null ? (
									<span className="prose">
										Верный ответ: <code>{expected}</code>
									</span>
								) : (
									testCase.note && <span>{testCase.note}</span>
								)}
								{result.output && (
									<span className="prose">
										Твой ответ: <code>{previewText(result.output)}</code>
									</span>
								)}
								{result.ok === false && expected !== null && result.output && !result.error && (
									<TestResultDiff expected={expected} actual={previewText(result.output)} />
								)}
								{result.stdout && (
									<span className="prose">
										Печать: <code>{previewText(result.stdout)}</code>
									</span>
								)}
								{result.error && (
									<span className="error">
										{result.error.line ? `Строка ${result.error.line}: ` : ''}
										{result.error.message}
									</span>
								)}
							</li>
						);
					})}
				</ol>
			)}
			{!busy && results.length > 0 && total > 0 && (
				<p role="status">
					Пройдено {results.filter(result => result.ok).length} из {total}
				</p>
			)}
			<details className="scratchpad card card-pad">
				<summary>Черновик запуска</summary>
				<div className="stack">
					<label>
						Ввод для черновика
						<textarea
							value={scratchInput}
							maxLength={10_000}
							rows={2}
							placeholder={
								tests?.spec?.mode === 'call'
									? 'Аргументы списком, например: [[2, 7, 11, 15], 9]'
									: 'Ввод программы (stdin), можно оставить пустым'
							}
							onChange={event => setScratchInput(event.target.value)}
						/>
					</label>
					<div className="row">
						<button
							type="button"
							disabled={scratchBusy || !code.trim()}
							onClick={() => void runScratchpad()}
							data-tip="Запустить код с этим вводом без проверки ответа."
						>
							{scratchBusy ? 'Запускаем...' : 'Запустить черновик'}
						</button>
					</div>
					{scratchError && (
						<p className="error" role="alert">
							{scratchError}
						</p>
					)}
					{scratchResult && (
						<div className="stack" role="status" aria-label="Результат черновика">
							<span className="small test-ms">{scratchResult.ms} мс</span>
							{scratchResult.output && (
								<span className="prose">
									Твой ответ: <code>{previewText(scratchResult.output)}</code>
								</span>
							)}
							{scratchResult.stdout && (
								<span className="prose">
									Печать: <code>{previewText(scratchResult.stdout)}</code>
								</span>
							)}
							{scratchResult.error && (
								<span className="error">
									{scratchResult.error.line ? `Строка ${scratchResult.error.line}: ` : ''}
									{scratchResult.error.message}
								</span>
							)}
							{!scratchResult.output && !scratchResult.stdout && !scratchResult.error && (
								<span>Программа ничего не напечатала.</span>
							)}
						</div>
					)}
				</div>
			</details>
		</div>
	);
}

/** Unified persisted own-tests panel backed by /leetcode/api/workspace/:scope/:ref/own-tests. */
export function OwnTests({
	scope,
	refId,
	tests,
	changed,
}: {
	scope: WorkspaceScope;
	refId: string;
	tests: ProblemTests;
	changed: () => void;
}) {
	const [input, setInput] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	async function send(suffix: string, init: Parameters<typeof api>[1]): Promise<boolean> {
		setBusy(true);
		setError('');
		try {
			await api(`/workspace/${scope}/${encodeURIComponent(refId)}/own-tests${suffix}`, init);
			changed();
			return true;
		} catch (err) {
			setError(message(err));
			return false;
		} finally {
			setBusy(false);
		}
	}

	const example = tests.standard[0]?.input.trimEnd();
	const placeholder = `${tests.spec?.mode === 'call' ? 'Аргументы списком' : 'Входные данные, как в условии'}${example ? `, например:\n${example}` : ''}`;

	return (
		<section className="card card-pad stack">
			<h2>Мои тесты</h2>
			{error && (
				<p className="error" role="alert">
					{error}
				</p>
			)}
			{tests.own.length > 0 ? (
				<ol className="messages" aria-label="Мои тесты">
					{tests.own.map((test, index) => (
						<li key={test.id}>
							<strong>Тест {tests.standard.length + index + 1}</strong>
							<span className="prose">
								Ввод: <code>{test.input}</code>
							</span>
							<button
								type="button"
								disabled={busy}
								aria-label={`Удалить тест ${tests.standard.length + index + 1}`}
								onClick={() => void send(`/${test.id}`, { method: 'DELETE' })}
								data-tip="Удалить этот тест."
							>
								Удалить
							</button>
						</li>
					))}
				</ol>
			) : (
				<p>Своих тестов пока нет.</p>
			)}
			<form
				className="stack"
				onSubmit={async event => {
					event.preventDefault();
					if (await send('', { method: 'POST', body: JSON.stringify({ input }) })) setInput('');
				}}
			>
				<label>
					Ввод
					<textarea
						value={input}
						required
						maxLength={10_000}
						rows={placeholder.split('\n').length}
						placeholder={placeholder}
						onChange={event => setInput(event.target.value)}
					/>
				</label>
				<button type="submit" disabled={busy} data-tip="Добавить твой тест к этой задаче.">
					Добавить тест
				</button>
			</form>
		</section>
	);
}

export const failures = {
	wrong: 'Неверный ответ на тесте',
	timeout: 'Превышено время на тесте',
	error: 'Ошибка выполнения на тесте',
};

// The first hidden test that the code failed.
export function Failure({ verdict, failed }: Exclude<Judgement, { failed: null }>) {
	return (
		<div className="error stack" role="alert" aria-label="Результат проверки">
			<strong>
				{failures[verdict]} {failed.index + 1}
				{verdict === 'error' && `: ${failed.output}`}
			</strong>
			{verdict === 'wrong' && (
				<>
					<span className="prose">
						Ввод: <code>{failed.input}</code>
					</span>
					<span className="prose">
						Верный ответ: <code>{failed.expected}</code>
					</span>
					<span className="prose">
						Твой ответ: <code>{failed.output}</code>
					</span>
				</>
			)}
		</div>
	);
}
