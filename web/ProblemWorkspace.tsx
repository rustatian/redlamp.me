import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { localDate } from '../shared/dates';
import {
	hasWork,
	type Approach,
	type Attempt,
	type AttemptSummary,
	type ChapterRef,
	type ContestProblem,
	type ContestVerdict,
	type DraftValue,
	type Figure,
	type Judgement,
	type Page,
	type PolenoProblem,
	type Problem,
	type ProblemStatement,
	type ProblemTests,
	type SessionUser,
	type SubmissionItem,
	type TestRun,
	type TestSpec,
	type WorkspaceTests,
} from '../shared/leetcode';
import { api, ApiError, message } from './api';
import { Code, CodeField } from './Code';
import { points } from './Contests';
import { Dictation } from './Dictation';
import { diffLines } from './diff';
import { Materials } from './Materials';
import { difficultyLabels, ProblemForm } from './Problems';
import { isUnauthorized, loginHref, queryKeys } from './query';
import { Failure, failures, OwnTests, Runner, usePythonLint } from './Runner';
import { EditorialPanel, Lesson } from './Sets';
import { Terms } from './Terms';
import { Tutor } from './Tutor';
import {
	codeRecoveryKey,
	useAttemptDraft,
	useCodeDraft,
	type LeaveGuard,
	type RegisterGuard,
} from './useCodeDraft';

const EMPTY_DIAGNOSTICS = [] as const;

export const understandingLabels = {
	needs_practice: 'Нужно потренироваться',
	with_help: 'Решил с подсказкой',
	independent: 'Решил сам',
};

const noteFields = [
	{ key: 'idea', label: 'Основная идея' },
	{ key: 'correctness', label: 'Почему это работает' },
	{ key: 'edgeCases', label: 'Крайние случаи' },
	{ key: 'mistakes', label: 'Ошибки и выводы' },
] as const;

const verdictText = (item: ContestVerdict) =>
	item.verdict === 'accepted'
		? 'Принято'
		: `${failures[item.verdict]} ${item.test}${item.error ? `: ${item.error}` : ''}`;

export function Panes({ left, right }: { left: ReactNode; right: ReactNode }) {
	const [split, setSplit] = useState(() => {
		try {
			return Number(localStorage.getItem('leetcode:panes')) || 50;
		} catch {
			return 50;
		}
	});
	function move(value: number) {
		const next = Math.round(Math.min(75, Math.max(25, value)));
		setSplit(next);
		try {
			localStorage.setItem('leetcode:panes', String(next));
		} catch {
			/* Keep split width in memory for this page. */
		}
	}
	return (
		<div className="panes" style={{ '--split': `${split}%` } as CSSProperties}>
			<div className="pane">{left}</div>
			<div
				className="divider"
				role="separator"
				aria-label="Граница панелей"
				aria-orientation="vertical"
				aria-valuenow={split}
				aria-valuemin={25}
				aria-valuemax={75}
				tabIndex={0}
				onKeyDown={event => {
					const step = event.key === 'ArrowLeft' ? -5 : event.key === 'ArrowRight' ? 5 : 0;
					if (step) {
						event.preventDefault();
						move(split + step);
					}
				}}
				onPointerDown={event => {
					event.preventDefault();
					event.currentTarget.setPointerCapture(event.pointerId);
				}}
				onPointerMove={event => {
					if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
					const box = event.currentTarget.parentElement!.getBoundingClientRect();
					move(((event.clientX - box.left - 9) / box.width) * 100);
				}}
			/>
			<div className="pane">{right}</div>
		</div>
	);
}

/** Progressive hint reveal accordion for set tasks. Keeps unrevealed hints out of the DOM. */
function HintsPanel({ hints }: { hints: readonly string[] }) {
	const [revealed, setRevealed] = useState(0);
	if (hints.length === 0) return null;
	return (
		<section className="card card-pad stack hints-panel" aria-label="Подсказки">
			<div className="row spread">
				<h2>Подсказки</h2>
				<span className="small">
					Открыто {revealed} из {hints.length}
				</span>
			</div>
			{revealed > 0 && (
				<ol className="messages" aria-label="Открытые подсказки">
					{hints.slice(0, revealed).map((hint, index) => (
						<li key={index} className="hint-item">
							<strong>Подсказка {index + 1}</strong>
							<p className="prose">
								<Terms text={hint} />
							</p>
						</li>
					))}
				</ol>
			)}
			<div className="row">
				{revealed < hints.length && (
					<button
						type="button"
						onClick={() => setRevealed(count => Math.min(hints.length, count + 1))}
						data-tip="Открыть следующую подсказку по задаче."
					>
						Показать подсказку {revealed + 1} из {hints.length}
					</button>
				)}
				{revealed > 0 && (
					<button type="button" onClick={() => setRevealed(0)} data-tip="Скрыть все открытые подсказки.">
						Скрыть подсказки
					</button>
				)}
			</div>
		</section>
	);
}

/** Zero-regex line-by-line code diff viewer. */
export function LineDiffView({
	before,
	after,
	label = 'Сравнение кода',
}: {
	before: string;
	after: string;
	label?: string;
}) {
	const lines = diffLines(before, after);
	const hasChanges = lines.some(line => line.kind !== 'same');
	if (!hasChanges) {
		return <p className="small">Код не изменился.</p>;
	}
	return (
		<div className="diff-view" role="region" aria-label={label}>
			<pre>
				<code>
					{lines.map((line, i) => (
						<span key={i} className={`diff-line diff-${line.kind}`}>
							<span className="diff-gutter" aria-hidden="true">
								{line.oldLine ?? ''}
							</span>
							<span className="diff-gutter" aria-hidden="true">
								{line.newLine ?? ''}
							</span>
							<span className="diff-sign" aria-hidden="true">
								{line.kind === 'del' ? '-' : line.kind === 'add' ? '+' : ' '}
							</span>
							<span className="diff-text">{line.text}</span>
						</span>
					))}
				</code>
			</pre>
		</div>
	);
}

/** Compares two consecutive saved attempts (code plus changed explanation fields). */
export function AttemptDiff({ previous, current }: { previous: Attempt; current: Attempt }) {
	const prevApproach = previous.document.approaches[0];
	const currApproach = current.document.approaches[0];
	const textComparisons: { label: string; before: string; after: string }[] = [
		{ label: 'Общие заметки', before: previous.document.notes, after: current.document.notes },
		...noteFields.map(field => ({
			label: field.label,
			before: prevApproach?.[field.key] ?? '',
			after: currApproach?.[field.key] ?? '',
		})),
		{ label: 'Время', before: prevApproach?.timeComplexity ?? '', after: currApproach?.timeComplexity ?? '' },
		{ label: 'Память', before: prevApproach?.spaceComplexity ?? '', after: currApproach?.spaceComplexity ?? '' },
	].filter(item => item.before !== item.after);

	return (
		<section className="card card-pad stack" aria-label="Сравнение попыток">
			<h3>
				Сравнение попыток: {new Date(previous.savedAt ?? previous.updatedAt).toLocaleString('ru-RU')} →{' '}
				{new Date(current.savedAt ?? current.updatedAt).toLocaleString('ru-RU')}
			</h3>
			<LineDiffView before={prevApproach?.code ?? ''} after={currApproach?.code ?? ''} label="Сравнение кода попыток" />
			{textComparisons.map(item => (
				<div key={item.label} className="stack">
					<strong>{item.label}</strong>
					<LineDiffView before={item.before} after={item.after} label={`Сравнение: ${item.label}`} />
				</div>
			))}
		</section>
	);
}

/** Read-only clickable submission list with exact code viewer and optional previous-submission diff. */
function SubmissionHistory({ submissions }: { submissions: readonly SubmissionItem[] }) {
	const [openIndex, setOpenIndex] = useState<number | null>(null);
	const [diffIndex, setDiffIndex] = useState<number | null>(null);
	const [copyNote, setCopyNote] = useState('');

	return (
		<section className="card card-pad stack">
			<h2>Отправки</h2>
			{submissions.length > 0 ? (
				<ol className="messages" aria-label="Отправки">
					{submissions.map((item, index) => {
						const hasCode = typeof item.code === 'string';
						const expanded = openIndex === index;
						const prevCode = index > 0 ? submissions[index - 1].code : undefined;
						const canDiff = hasCode && typeof prevCode === 'string';
						const showingDiff = diffIndex === index && canDiff;
						const summary = `${new Date(item.createdAt).toLocaleTimeString('ru-RU')} ${verdictText(item)}`;
						return (
							<li key={index} className={item.verdict === 'accepted' ? 'pass' : 'fail'}>
								{hasCode ? (
									<>
										<button
											type="button"
											className="submission-toggle"
											aria-expanded={expanded}
											onClick={() => {
												setCopyNote('');
												setOpenIndex(prev => (prev === index ? null : index));
												if (expanded && diffIndex === index) setDiffIndex(null);
											}}
											data-tip="Показать или скрыть отправленный код."
										>
											<span>{summary}</span>
											<span className="small">{expanded ? 'Скрыть код' : 'Код'}</span>
										</button>
										{expanded && (
											<div className="stack submission-code" aria-label={`Код отправки ${index + 1}`}>
												<div className="row">
													<button
														type="button"
														onClick={async () => {
															try {
																await navigator.clipboard.writeText(item.code ?? '');
																setCopyNote('Код скопирован.');
															} catch {
																setCopyNote('Выдели и скопируй код вручную.');
															}
														}}
														data-tip="Скопировать код этой отправки."
													>
														Скопировать код
													</button>
													{canDiff && (
														<button
															type="button"
															aria-pressed={showingDiff}
															onClick={() => setDiffIndex(prev => (prev === index ? null : index))}
															data-tip="Сравнить с предыдущей отправкой."
														>
															{showingDiff ? 'Показать код целиком' : 'Сравнить с прошлой'}
														</button>
													)}
													{copyNote && <span role="status">{copyNote}</span>}
												</div>
												{showingDiff ? (
													<LineDiffView before={prevCode!} after={item.code!} label={`Сравнение отправки ${index + 1}`} />
												) : (
													<Code language="python" text={item.code!} />
												)}
											</div>
										)}
									</>
								) : (
									summary
								)}
							</li>
						);
					})}
				</ol>
			) : (
				<p>Отправок пока нет.</p>
			)}
		</section>
	);
}

// Renders one attempt (first approach) with notes, CodeField, Runner, lint coordination, and shortcuts.
export function AttemptContent({
	value,
	change,
	locked,
	chapter,
	problemId,
	tests,
	skeleton,
	runs,
	record,
	verdict,
	actions,
	onSubmit,
	submitBusy = false,
	onCancelLintRef,
	children,
}: {
	value: DraftValue;
	change?: (next: DraftValue) => void;
	locked?: boolean;
	chapter?: ReactNode;
	problemId?: string;
	tests?: ProblemTests;
	skeleton?: string;
	runs?: TestRun[];
	record?: (approachId: string, run: Pick<TestRun, 'passed' | 'total' | 'codeHash'>) => Promise<void>;
	verdict?: ReactNode;
	actions?: ReactNode;
	onSubmit?: () => void;
	submitBusy?: boolean;
	onCancelLintRef?: React.RefObject<(() => void) | null>;
	children?: ReactNode;
}) {
	const [copyState, setCopyState] = useState('');
	const [runBusy, setRunBusy] = useState(false);
	const runActionRef = useRef<(() => void) | null>(null);
	const approach = value.document.approaches[0];
	const live = Boolean(change);
	const lint = usePythonLint({
		code: approach.code,
		live,
		mode: tests?.spec?.mode ?? 'call',
		paused: submitBusy || runBusy,
	});

	useEffect(() => {
		if (onCancelLintRef) onCancelLintRef.current = lint.cancel;
		return () => {
			if (onCancelLintRef) onCancelLintRef.current = null;
		};
	}, [onCancelLintRef, lint.cancel]);

	function update(patch: Partial<Approach>) {
		change?.({
			...value,
			document: {
				...value.document,
				approaches: value.document.approaches.map((a, index) => (index ? a : { ...a, ...patch })),
			},
		});
	}

	useEffect(() => {
		if (skeleton && !approach.code.trim()) update({ code: skeleton, language: 'python3' });
	}, [skeleton]);

	const handleStartRun = useCallback(() => {
		lint.cancel();
		setRunBusy(true);
	}, [lint.cancel]);

	const handleEndRun = useCallback(() => {
		setRunBusy(false);
	}, []);

	const registerRun = useCallback((fn: (() => void) | null) => {
		runActionRef.current = fn;
	}, []);

	const triggerRun = useCallback(() => {
		runActionRef.current?.();
	}, []);

	const notes = (
		<div className="stack">
			<label>
				Общие заметки
				<textarea
					aria-label="Общие заметки"
					value={value.document.notes}
					readOnly={!change}
					onChange={event => change?.({ ...value, document: { ...value.document, notes: event.target.value } })}
				/>
				{change && <Dictation />}
			</label>
			{noteFields.map(field => (
				<label key={field.key}>
					{field.label}
					<textarea
						aria-label={field.label}
						value={approach[field.key]}
						readOnly={!change}
						onChange={event => update({ [field.key]: event.target.value })}
					/>
					{change && <Dictation />}
				</label>
			))}
			<div className="editor-grid">
				<label>
					Время
					<input
						value={approach.timeComplexity}
						readOnly={!change}
						onChange={event => update({ timeComplexity: event.target.value })}
					/>
				</label>
				<label>
					Память
					<input
						value={approach.spaceComplexity}
						readOnly={!change}
						onChange={event => update({ spaceComplexity: event.target.value })}
					/>
				</label>
			</div>
		</div>
	);

	const copy = (
		<button
			type="button"
			onClick={async () => {
				try {
					await navigator.clipboard.writeText(approach.code);
					setCopyState('Код скопирован.');
				} catch {
					setCopyState('Выдели и скопируй код вручную.');
				}
			}}
			data-tip="Скопировать код решения в буфер обмена."
		>
			Скопировать код
		</button>
	);

	const after = (
		<>
			{actions}
			{copyState && <p role="status">{copyState}</p>}
		</>
	);

	const code = (
		<div className="stack">
			<CodeField
				value={approach.code}
				readOnly={!change}
				locked={locked}
				mode={tests?.spec?.mode}
				diagnostics={live ? lint.diagnostics : EMPTY_DIAGNOSTICS}
				onChange={nextCode => update({ code: nextCode, language: 'python3' })}
				onRun={problemId && !locked ? triggerRun : undefined}
				onSubmit={live && !locked ? onSubmit : undefined}
			/>
			{verdict}
			{problemId ? (
				<Runner
					problemId={problemId}
					code={approach.code}
					tests={tests}
					live={live}
					latest={runs?.find(run => run.approachId === approach.id)}
					record={record && (run => record(approach.id, run))}
					before={copy}
					after={after}
					diagnostics={live ? lint.diagnostics : EMPTY_DIAGNOSTICS}
					onStartRun={handleStartRun}
					onEndRun={handleEndRun}
					registerRun={registerRun}
				/>
			) : (
				<div className="row">
					{copy}
					{after}
				</div>
			)}
			{children}
		</div>
	);

	return (
		<div className="stack">
			<Panes left={chapter ?? notes} right={code} />
			{chapter && notes}
		</div>
	);
}

function DraftEditor({
	initial,
	user,
	registerGuard,
	saved,
	chapter,
	onHasCode,
	notice,
}: {
	initial: Attempt;
	user: SessionUser;
	registerGuard: RegisterGuard;
	saved: (attempt: Attempt, action?: 'save' | 'judge') => Promise<void>;
	chapter?: ReactNode;
	onHasCode: (hasCode: boolean) => void;
	notice?: ReactNode;
}) {
	const qc = useQueryClient();
	const draft = useAttemptDraft(initial, user);
	const hasCode = Boolean(draft.value.document.approaches[0].code.trim());
	useEffect(() => onHasCode(hasCode), [hasCode, onHasCode]);

	const tests = useQuery({
		queryKey: queryKeys.problems.tests(initial.problemId),
		queryFn: ({ signal }) => api<ProblemTests>(`/problems/${initial.problemId}/tests`, { signal }),
	});

	const runs = useQuery({
		queryKey: queryKeys.problems.runs(initial.problemId, initial.id),
		queryFn: ({ signal }) => api<TestRun[]>(`/problems/${initial.problemId}/runs?attemptId=${initial.id}`, { signal }),
	});

	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [progress, setProgress] = useState('');
	const [judgement, setJudgement] = useState<Judgement | null>(null);
	const [practice, setPractice] = useState('');

	const editable = user.role === 'student' && initial.state === 'draft';
	const draftRef = useRef(draft);
	draftRef.current = draft;
	const unmount = useRef(new AbortController());
	const cancelLintRef = useRef<(() => void) | null>(null);

	useEffect(() => {
		registerGuard({
			flush: () => draftRef.current.flush(),
			discard: () => draftRef.current.discard(),
		});
		return () => registerGuard(null);
	}, [registerGuard]);

	useEffect(() => {
		const controller = new AbortController();
		unmount.current = controller;
		return () => controller.abort();
	}, []);

	async function useServerCopy() {
		const server = await draft.reload();
		if (server) await saved(server);
	}

	async function solve() {
		cancelLintRef.current?.();
		setBusy(true);
		setError('');
		try {
			const persisted = await draft.flush();
			if (persisted && !hasWork(persisted.document, tests.data?.skeleton)) {
				setError('Добавь объяснение, заметки или код перед отправкой.');
			} else if (persisted) {
				await saved(
					await api<Attempt>(`/problems/${initial.problemId}/solved`, {
						method: 'POST',
						body: JSON.stringify({ attemptId: persisted.id }),
					}),
					'save',
				);
			}
		} catch (err) {
			setError(message(err));
		} finally {
			setBusy(false);
		}
	}

	async function repeat() {
		setBusy(true);
		setError('');
		try {
			const { nextReviewDate: day } = await api<{ nextReviewDate: string }>(
				`/problems/${initial.problemId}/practice`,
				{ method: 'POST', body: JSON.stringify({ today: localDate() }) },
			);
			setPractice(`Повторим ${day.slice(8)}.${day.slice(5, 7)}.`);
			void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(initial.problemId) });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(message(err));
		} finally {
			setBusy(false);
		}
	}

	async function send() {
		cancelLintRef.current?.();
		setBusy(true);
		setError('');
		setJudgement(null);
		setProgress('Проверяем...');
		const controller = unmount.current;
		try {
			const persisted = await draft.flush();
			if (!persisted || controller.signal.aborted) return;
			type JudgeResponse = { verdict: 'accepted'; failed: null; attempt: Attempt } | Exclude<Judgement, { failed: null }>;
			const result = await api<JudgeResponse>(`/problems/${initial.problemId}/judge`, {
				method: 'POST',
				body: JSON.stringify({
					attemptId: persisted.id,
					version: persisted.version,
					code: persisted.document.approaches[0].code,
				}),
				signal: controller.signal,
			});
			if (controller.signal.aborted) return;
			if (result.failed) setJudgement(result);
			else await saved(result.attempt, 'judge');
		} catch (err) {
			if (!controller.signal.aborted) setError(message(err));
		} finally {
			if (!controller.signal.aborted) {
				setBusy(false);
				setProgress('');
			}
		}
	}

	async function record(approachId: string, run: Pick<TestRun, 'passed' | 'total' | 'codeHash'>) {
		await api(`/problems/${initial.problemId}/runs`, {
			method: 'POST',
			body: JSON.stringify({ attemptId: initial.id, approachId, ...run, runOn: localDate() }),
		});
		void qc.invalidateQueries({ queryKey: queryKeys.problems.runs(initial.problemId, initial.id) });
		void qc.invalidateQueries({ queryKey: queryKeys.game });
		void qc.invalidateQueries({ queryKey: queryKeys.today.all });
	}

	async function copyWork() {
		try {
			await navigator.clipboard.writeText(JSON.stringify(draft.value, null, 2));
		} catch {
			setError('Выдели и скопируй текст из редактора вручную.');
		}
	}

	const skeleton = draft.recovery ? undefined : tests.data?.skeleton;
	const triggerSubmit = editable && tests.data ? (tests.data.source === 'set' ? () => void send() : () => void solve()) : undefined;
	const finish =
		editable &&
		tests.data &&
		(tests.data.source === 'set' ? (
			<button
				type="button"
				className="primary"
				onClick={() => void send()}
				data-tip="Проверить решение на тестах, которые сайт не показывает. Если всё верно, задача засчитывается (Ctrl/Cmd+Shift+Enter)."
			>
				Отправить
			</button>
		) : (
			<button
				type="button"
				className="primary"
				onClick={() => void solve()}
				data-tip="Засчитать задачу как решённую (Ctrl/Cmd+Shift+Enter)."
			>
				Решено
			</button>
		));

	const statusLine = progress || (judgement ? '' : notice);
	const locked = busy || Boolean(draft.recovery);

	return (
		<div className="stack">
			{editable && (
				<p role="status" aria-label="Состояние сохранения" aria-live="polite">
					{
						{
							saved: 'Сохранено',
							saving: 'Сохраняем',
							unsaved: 'Не сохранено',
							conflict: 'На сервере другая копия',
							login_required: 'Войди, чтобы сохранить',
						}[draft.status]
					}
				</p>
			)}
			{draft.storageError && (
				<p className="notice" role="status">
					{draft.storageError}
				</p>
			)}
			{draft.recovery && (
				<section className="notice stack" aria-label="Копия для восстановления">
					<p>
						{draft.recovery.attemptId === initial.id
							? 'В этой вкладке есть несохранённая работа.'
							: 'В этой вкладке есть несохранённая работа из прошлой попытки. Скопируй её, прежде чем продолжить.'}
					</p>
					{draft.recovery.attemptId !== initial.id && <pre>{JSON.stringify(draft.recovery.value, null, 2)}</pre>}
					<div className="row">
						{draft.recovery.attemptId === initial.id && (
							<button
								onClick={draft.recover}
								data-tip="Вернуть в редактор работу, которая не успела сохраниться."
							>
								Восстановить несохранённую работу
							</button>
						)}
						<button
							onClick={async () => {
								try {
									await navigator.clipboard.writeText(JSON.stringify(draft.recovery!.value, null, 2));
								} catch {
									setError('Выдели и скопируй текст для восстановления вручную.');
								}
							}}
							data-tip="Скопировать копию для восстановления в буфер обмена."
						>
							Скопировать восстановленную работу
						</button>
						<button onClick={useServerCopy} data-tip="Заменить работу в редакторе копией с сервера.">
							Использовать копию с сервера
						</button>
					</div>
				</section>
			)}
			{(error || draft.error) && (
				<div className="error" role="alert">
					{error || draft.error}
					<div className="row">
						{draft.status === 'login_required' ? (
							<button onClick={draft.signIn} data-tip="Войти снова, чтобы сохранить работу.">
								Войти снова
							</button>
						) : (
							!draft.conflict && (
								<button onClick={() => void draft.flush()} data-tip="Попробовать сохранить работу ещё раз.">
									Повторить сохранение
								</button>
							)
						)}
						{!draft.conflict && (
							<button onClick={copyWork} data-tip="Скопировать работу из редактора в буфер обмена.">
								Скопировать несохранённую работу
							</button>
						)}
					</div>
				</div>
			)}
			{draft.conflict && (
				<section className="notice stack">
					<h2>Копия с сервера</h2>
					<p>В редакторе осталась твоя локальная копия. Скопируй её, прежде чем заменить.</p>
					<pre>{JSON.stringify(draft.conflict.document, null, 2)}</pre>
					<div className="row">
						<button onClick={copyWork} data-tip="Скопировать работу из редактора в буфер обмена.">
							Скопировать несохранённую работу
						</button>
						<button onClick={useServerCopy} data-tip="Заменить работу в редакторе копией с сервера.">
							Использовать копию с сервера
						</button>
					</div>
				</section>
			)}
			<fieldset disabled={locked}>
				<AttemptContent
					value={draft.value}
					change={editable ? draft.change : undefined}
					locked={locked}
					chapter={chapter}
					problemId={initial.problemId}
					tests={tests.data}
					skeleton={skeleton}
					runs={runs.data}
					record={user.role === 'student' ? record : undefined}
					verdict={judgement?.failed && <Failure {...judgement} />}
					onSubmit={triggerSubmit}
					submitBusy={busy}
					onCancelLintRef={cancelLintRef}
					actions={
						<>
							{finish}
							{statusLine && <p role="status">{statusLine}</p>}
						</>
					}
				>
					{tests.data?.spec && (
						<OwnTests
							scope="problem"
							refId={initial.problemId}
							tests={tests.data}
							changed={() => {
								void qc.invalidateQueries({ queryKey: queryKeys.problems.tests(initial.problemId) });
							}}
						/>
					)}
					<div className="row">
						<button
							type="button"
							onClick={() => void repeat()}
							data-tip="Отметить, что задачу нужно потренировать, и назначить повторение."
						>
							Нужно потренироваться
						</button>
						{practice && <p role="status">{practice}</p>}
					</div>
				</AttemptContent>
			</fieldset>
		</div>
	);
}

/** Saved attempt history and consecutive-attempt diff panel for Practice workspace. */
function SavedAttemptsDiff({ problemId, saved }: { problemId: string; saved: readonly AttemptSummary[] }) {
	const [open, setOpen] = useState(false);
	const [selected, setSelected] = useState('');
	const currentIndex = Math.max(
		0,
		saved.findIndex(item => item.id === selected),
	);
	const currentSummary = saved[currentIndex];
	const previousSummary = saved[currentIndex + 1];

	const currentAttempt = useQuery({
		queryKey: queryKeys.problems.attempt(problemId, currentSummary?.id ?? ''),
		queryFn: ({ signal }) => api<Attempt>(`/problems/${problemId}/attempts/${currentSummary!.id}`, { signal }),
		enabled: open && Boolean(currentSummary),
	});

	const previousAttempt = useQuery({
		queryKey: queryKeys.problems.attempt(problemId, previousSummary?.id ?? ''),
		queryFn: ({ signal }) => api<Attempt>(`/problems/${problemId}/attempts/${previousSummary!.id}`, { signal }),
		enabled: open && Boolean(previousSummary),
	});

	if (saved.length < 2) return null;

	return (
		<section className="card card-pad stack">
			<div className="row spread">
				<h2>История попыток</h2>
				<button
					type="button"
					aria-expanded={open}
					onClick={() => setOpen(value => !value)}
					data-tip="Сравнить сохранённые попытки по этой задаче."
				>
					{open ? 'Скрыть сравнение' : `Сравнить попытки (${saved.length})`}
				</button>
			</div>
			{open && (
				<div className="stack">
					<label>
						Выбери сохранённую попытку
						<select
							aria-label="Выбери сохранённую попытку"
							value={currentSummary?.id ?? ''}
							onChange={event => setSelected(event.target.value)}
						>
							{saved.slice(0, -1).map(item => (
								<option key={item.id} value={item.id}>
									{new Date(item.savedAt ?? item.updatedAt).toLocaleString('ru-RU')}
								</option>
							))}
						</select>
					</label>
					{(currentAttempt.error || previousAttempt.error) && (
						<p className="error" role="alert">
							{message(currentAttempt.error ?? previousAttempt.error)}
						</p>
					)}
					{currentAttempt.data && previousAttempt.data ? (
						<AttemptDiff previous={previousAttempt.data} current={currentAttempt.data} />
					) : (
						!currentAttempt.error && !previousAttempt.error && <p role="status">Загружаем сравнение попыток...</p>
					)}
				</div>
			)}
		</section>
	);
}

function PracticeWorkspace({
	problemId: id,
	user,
	registerGuard,
}: {
	problemId: string;
	user: SessionUser;
	registerGuard: RegisterGuard;
}) {
	const qc = useQueryClient();
	const student = user.role === 'student';

	const problem = useQuery({
		queryKey: queryKeys.problems.detail(id),
		queryFn: ({ signal }) => api<Problem>(`/problems/${id}`, { signal }),
	});
	const attempts = useQuery({
		queryKey: queryKeys.problems.attempts(id, 0),
		queryFn: ({ signal }) => api<Page<AttemptSummary>>(`/problems/${id}/attempts`, { signal }),
		gcTime: 0,
	});
	const problemSets = useQuery({
		queryKey: queryKeys.problems.sets(id),
		queryFn: ({ signal }) => api<{ chapters: ChapterRef[] }>(`/problems/${id}/sets`, { signal }),
	});
	const chapter = problemSets.data?.chapters[0];
	const lesson = useQuery({
		queryKey: queryKeys.sets.lesson(chapter?.set ?? '', chapter?.number ?? 0),
		queryFn: ({ signal }) =>
			api<{ html: string; figures: Figure[] }>(`/sets/${chapter!.set}/lesson/${chapter!.number}`, { signal }),
		enabled: Boolean(chapter),
	});
	const statementQuery = useQuery({
		queryKey: queryKeys.problems.statement(id),
		queryFn: ({ signal }) => api<ProblemStatement>(`/problems/${id}/statement`, { signal }),
	});
	const statement = statementQuery.data;

	const [work, setWork] = useState<string>();
	const latest = attempts.data?.items[0];
	const attemptId = student ? work : latest?.id;

	const current = useQuery({
		queryKey: queryKeys.problems.attempt(id, attemptId ?? ''),
		queryFn: ({ signal }) => api<Attempt>(`/problems/${id}/attempts/${attemptId}`, { signal }),
		enabled: Boolean(attemptId),
		gcTime: 0,
	});

	const [editing, setEditing] = useState(false);
	const [hasCode, setHasCode] = useState(false);
	const [notice, setNotice] = useState<ReactNode>('');
	const [error, setError] = useState('');
	const guard = useRef<LeaveGuard | null>(null);
	const article = useRef<HTMLElement>(null);
	const statementRoot = useRef<HTMLElement>(null);
	const openingRef = useRef(false);

	const register = useCallback<RegisterGuard>(
		value => {
			guard.current = value;
			registerGuard(value);
		},
		[registerGuard],
	);

	const open = useCallback(
		async (copyAttemptId?: string) => {
			if (openingRef.current) return;
			openingRef.current = true;
			try {
				const attempt = await api<Attempt>(`/problems/${id}/attempts`, {
					method: 'POST',
					body: JSON.stringify(copyAttemptId ? { copyAttemptId } : {}),
				});
				qc.setQueryData(queryKeys.problems.attempt(id, attempt.id), attempt);
				setWork(attempt.id);
				void qc.invalidateQueries({ queryKey: queryKeys.problems.attempts(id, 0) });
			} catch (err) {
				if (err instanceof ApiError && err.fields?.attemptId) {
					setWork(err.fields.attemptId);
				} else {
					setError(message(err));
				}
			} finally {
				openingRef.current = false;
			}
		},
		[id, qc],
	);

	const ready = student && !work && Boolean(attempts.data);
	useEffect(() => {
		if (!ready) return;
		if (latest?.state === 'draft') setWork(latest.id);
		else void open(latest?.id);
	}, [ready, latest?.id, latest?.state, open]);

	async function saved(attempt: Attempt, action?: 'save' | 'judge') {
		void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
		void qc.invalidateQueries({ queryKey: queryKeys.problems.attempts(id, 0) });
		void qc.invalidateQueries({ queryKey: queryKeys.problems.all });
		void qc.invalidateQueries({ queryKey: queryKeys.game });
		void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		void qc.invalidateQueries({ queryKey: queryKeys.sets.all });
		if (attempt.state === 'draft') {
			qc.setQueryData(queryKeys.problems.attempt(id, attempt.id), attempt);
			return;
		}
		await open(attempt.id);
		if (action) {
			setNotice(action === 'judge' ? <span className="tag good">Принято</span> : 'Попытка сохранена.');
		}
	}

	async function archive() {
		if (guard.current && !(await guard.current.flush())) return;
		if (!confirm('Отправить задачу в архив? Её можно вернуть позже.')) return;
		setError('');
		try {
			await api(`/problems/${id}/archive`, {
				method: 'POST',
				body: JSON.stringify({ version: problem.data!.version }),
			});
			void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
			void qc.invalidateQueries({ queryKey: queryKeys.problems.all });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(message(err));
		}
	}

	async function restore() {
		setError('');
		try {
			await api(`/problems/${id}/restore`, {
				method: 'POST',
				body: JSON.stringify({ version: problem.data!.version }),
			});
			void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
			void qc.invalidateQueries({ queryKey: queryKeys.problems.all });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(message(err));
		}
	}

	const record = problem.data;
	if (!record) {
		return (
			<p role="status">
				{problem.error ? message(problem.error) : 'Открываем задачу...'}
				{isUnauthorized(problem.error) && (
					<>
						{' '}
						<a href={loginHref()}>Войти снова</a>
					</>
				)}
			</p>
		);
	}

	const chapterPane = chapter && lesson.data && (
		<section className="stack">
			<h2>
				<a href={`/leetcode/sets/${chapter.set}/${chapter.number}`}>
					Глава {chapter.number}. {chapter.title}
				</a>
			</h2>
			<Lesson html={lesson.data.html} figures={lesson.data.figures} ref={article} />
		</section>
	);

	const savedAttempts = attempts.data?.items.filter(item => item.state === 'saved') ?? [];

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>{record.title}</h1>
					<div className="tags">
						<span className={`tag ${record.difficulty}`}>{difficultyLabels[record.difficulty]}</span>
						{record.topics.map(topic => (
							<span className="tag" key={topic}>
								{topic}
							</span>
						))}
						{record.archivedAt && <span className="tag">В архиве</span>}
					</div>
				</div>
				<div className="row">
					<a href={record.url} target="_blank" rel="noopener noreferrer">
						{record.slug.startsWith('cf-') ? 'Codeforces' : 'LeetCode'} ↗
					</a>
					{student && (
						<Tutor
							context={{ kind: 'problem', id: record.id }}
							title={record.title}
							flush={() => guard.current?.flush()}
							lesson={chapterPane && current.data ? article : undefined}
							evaluate={hasCode}
						/>
					)}
					<button onClick={() => setEditing(true)} data-tip="Открыть форму изменения задачи.">
						Изменить задачу
					</button>
				</div>
			</div>
			{statement?.html ? (
				<Lesson html={statement.html} ref={statementRoot} />
			) : (
				statement &&
				(statement.text ?? record.summary) && <p className="prose">{statement.text ?? record.summary}</p>
			)}
			{statement?.hints && statement.hints.length > 0 && <HintsPanel hints={statement.hints} />}
			{statement?.editorial && <EditorialPanel editorial={statement.editorial} />}
			<div className="row">
				<a href={`/leetcode/problems/${record.id}/review`}>Повторить задачу</a>
				{record.archivedAt ? (
					<button onClick={restore} data-tip="Вернуть задачу в список задач.">
						Вернуть из архива
					</button>
				) : (
					<button onClick={archive} data-tip="Убрать задачу в архив.">
						В архив
					</button>
				)}
			</div>
			{(error || attempts.error || current.error) && (
				<p className="error" role="alert">
					{error || message(attempts.error ?? current.error)}
					{(isUnauthorized(attempts.error) || isUnauthorized(current.error)) && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			)}
			{current.data ? (
				<DraftEditor
					key={`${current.data.id}:${current.data.state}`}
					initial={current.data}
					user={user}
					registerGuard={register}
					saved={saved}
					chapter={chapterPane}
					onHasCode={setHasCode}
					notice={notice}
				/>
			) : (
				<>
					{chapterPane}
					<p className="empty">
						{!student && attempts.data?.items.length === 0 ? 'Ученик ещё не начал работу.' : 'Открываем работу...'}
					</p>
				</>
			)}
			<SavedAttemptsDiff problemId={record.id} saved={savedAttempts} />
			<Materials problemId={record.id} user={user} />
			{editing && (
				<ProblemForm
					problem={record}
					student={student}
					close={() => setEditing(false)}
					saved={() => {
						setEditing(false);
						void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
						void qc.invalidateQueries({ queryKey: queryKeys.problems.all });
					}}
				/>
			)}
		</div>
	);
}

function ContestProblemEditor({
	contestId,
	position,
	problem,
	student,
	registerGuard,
}: {
	contestId: string;
	position: number;
	problem: ContestProblem;
	student: boolean;
	registerGuard: RegisterGuard;
}) {
	const qc = useQueryClient();
	const path = `/contests/${contestId}/problems/${position}`;
	const workspaceRef = `${contestId}:${position}`;

	const [deadline] = useState(() => Date.now() + Date.parse(problem.endsAt) - Date.parse(problem.now));
	const [over, setOver] = useState(() => Date.now() >= deadline);
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const [runBusy, setRunBusy] = useState(false);
	const [progress, setProgress] = useState('');
	const [verdict, setVerdict] = useState<ContestVerdict | null>(null);
	const statement = useRef<HTMLElement>(null);
	const unmount = useRef(new AbortController());
	const runActionRef = useRef<(() => void) | null>(null);

	const workspaceTests = useQuery({
		queryKey: queryKeys.workspace.target('contest', workspaceRef),
		queryFn: ({ signal }) => api<WorkspaceTests>(`/workspace/contest/${encodeURIComponent(workspaceRef)}`, { signal }),
	});

	const solved = problem.solved || verdict?.verdict === 'accepted';
	const editable = student && !over && !solved;

	const reloadProblem = useCallback(() => {
		void qc.invalidateQueries({ queryKey: queryKeys.contests.problem(contestId, position) });
		void qc.invalidateQueries({ queryKey: queryKeys.contests.detail(contestId) });
		void qc.invalidateQueries({ queryKey: queryKeys.contests.all });
	}, [qc, contestId, position]);

	const draft = useCodeDraft({
		initialCode: problem.code,
		savePath: `${path}/code`,
		editable,
		registerGuard,
		onConflictCode: code => {
			if (code === 'contest_over') setOver(true);
			else reloadProblem();
		},
	});

	const lint = usePythonLint({
		code: draft.code,
		live: editable,
		mode: 'stdio',
		paused: busy || runBusy,
	});

	useEffect(() => {
		const controller = new AbortController();
		unmount.current = controller;
		return () => controller.abort();
	}, []);

	useEffect(() => {
		if (Date.now() >= deadline) return;
		const end = setTimeout(() => {
			setOver(true);
			reloadProblem();
		}, deadline - Date.now());
		return () => clearTimeout(end);
	}, [deadline, reloadProblem]);

	const spec: TestSpec = { mode: 'stdio', ignoreCase: problem.ignoreCase };
	const tests: ProblemTests = {
		spec,
		source: 'set',
		standard: problem.examples.map(e => ({ input: e.input, expected: e.output })),
		own: workspaceTests.data?.own ?? [],
		skeleton: '',
	};

	const submit = useCallback(async () => {
		if (!editable || busy || !draft.latestRef.current.trim()) return;
		lint.cancel();
		setBusy(true);
		setError('');
		setVerdict(null);
		setProgress('Проверяем...');
		const controller = unmount.current;
		try {
			if (Date.now() < deadline) await draft.save();
			if (controller.signal.aborted) return;
			const sent = draft.latestRef.current;
			const result = await api<SubmissionItem>(`${path}/submit`, {
				method: 'POST',
				body: JSON.stringify({ code: sent }),
				signal: controller.signal,
			});
			if (controller.signal.aborted) return;
			setVerdict(result);
			draft.markSaved(sent);
		} catch (err) {
			if (controller.signal.aborted) return;
			if (err instanceof ApiError && err.code === 'contest_over') setOver(true);
			setError(message(err));
		} finally {
			if (!controller.signal.aborted) {
				setBusy(false);
				setProgress('');
				reloadProblem();
			}
		}
	}, [editable, busy, draft, deadline, lint, path, reloadProblem]);

	const handleStartRun = useCallback(() => {
		lint.cancel();
		setRunBusy(true);
	}, [lint.cancel]);

	const handleEndRun = useCallback(() => {
		setRunBusy(false);
	}, []);

	const registerRun = useCallback((fn: (() => void) | null) => {
		runActionRef.current = fn;
	}, []);

	const triggerRun = useCallback(() => {
		runActionRef.current?.();
	}, []);

	const source = problem.source || 'Codeforces, набор open-r1/codeforces (CC BY 4.0)';
	const left = (
		<section className="stack">
			<h2>Условие</h2>
			{problem.statement === null ? (
				<p className="notice">Задача убрана из банка</p>
			) : (
				<>
					<Lesson html={problem.statement} ref={statement} />
					<p className="small">Источник: {source}</p>
				</>
			)}
			{problem.url && (
				<p>
					<a href={problem.url} target="_blank" rel="noopener noreferrer">
						Задача на Codeforces ↗
					</a>
				</p>
			)}
			{problem.editorial && <EditorialPanel editorial={problem.editorial} />}
		</section>
	);

	const after = (
		<>
			{editable && (
				<button
					type="button"
					className="primary"
					disabled={busy || !draft.code.trim()}
					onClick={() => void submit()}
					data-tip="Проверить решение на скрытых тестах. Тесты сайт не показывает (Ctrl/Cmd+Shift+Enter)."
				>
					Отправить
				</button>
			)}
			{progress && <p role="status">{progress}</p>}
			{verdict &&
				(verdict.verdict === 'accepted' ? (
					<p role="status">
						<span className="tag good">Принято</span>
					</p>
				) : (
					<p className="error" role="alert" aria-label="Результат проверки">
						{verdictText(verdict)}
					</p>
				))}
		</>
	);

	const right = (
		<div className="stack">
			{over && (
				<p className="notice">
					Контест закончился. <a href={`/leetcode/contests/${contestId}`}>Результат</a>
				</p>
			)}
			{editable && (
				<p role="status" aria-label="Состояние сохранения" aria-live="polite">
					{{ saved: 'Сохранено', saving: 'Сохраняем', unsaved: 'Не сохранено' }[draft.status]}
				</p>
			)}
			{(error || draft.saveError) && (
				<p className="error" role="alert">
					{error || draft.saveError}
					{draft.saveAuth && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			)}
			<fieldset disabled={busy} className="stack">
				<CodeField
					value={draft.code}
					readOnly={!editable}
					locked={busy}
					mode="stdio"
					diagnostics={editable ? lint.diagnostics : EMPTY_DIAGNOSTICS}
					onChange={draft.change}
					onRun={!busy ? triggerRun : undefined}
					onSubmit={editable && !busy ? () => void submit() : undefined}
				/>
				<Runner
					code={draft.code}
					tests={tests}
					live={editable}
					before={null}
					after={after}
					diagnostics={editable ? lint.diagnostics : EMPTY_DIAGNOSTICS}
					onStartRun={handleStartRun}
					onEndRun={handleEndRun}
					registerRun={registerRun}
				/>
				{student && (
					<OwnTests
						scope="contest"
						refId={workspaceRef}
						tests={tests}
						changed={() => {
							void qc.invalidateQueries({ queryKey: queryKeys.workspace.target('contest', workspaceRef) });
						}}
					/>
				)}
			</fieldset>
			<SubmissionHistory submissions={problem.submissions} />
		</div>
	);

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<p className="small">
						<a href={`/leetcode/contests/${contestId}`}>Контест</a>
					</p>
					<h1>
						{problem.position}. {problem.title}
					</h1>
					<div className="tags">
						<span className={`tag ${problem.difficulty}`}>{difficultyLabels[problem.difficulty]}</span>
						<span className="small">{points(problem.points)}</span>
						{solved && <span className="tag good">Решена</span>}
					</div>
				</div>
			</div>
			<Panes left={left} right={right} />
		</div>
	);
}

function ContestProblemWorkspace({
	contestId,
	position,
	user,
	registerGuard,
}: {
	contestId: string;
	position: number;
	user: SessionUser;
	registerGuard: RegisterGuard;
}) {
	const view = useQuery({
		queryKey: queryKeys.contests.problem(contestId, position),
		queryFn: ({ signal }) => api<ContestProblem>(`/contests/${contestId}/problems/${position}`, { signal }),
		gcTime: 0,
	});
	if (!view.data) {
		return (
			<p role="status">
				{view.error ? message(view.error) : 'Открываем задачу...'}
				{isUnauthorized(view.error) && (
					<>
						{' '}
						<a href={loginHref()}>Войти снова</a>
					</>
				)}
			</p>
		);
	}
	return (
		<ContestProblemEditor
			key={`${contestId}:${position}`}
			contestId={contestId}
			position={position}
			problem={view.data}
			student={user.role === 'student'}
			registerGuard={registerGuard}
		/>
	);
}

function PolenoProblemEditor({
	slug,
	problem,
	username,
	student,
	registerGuard,
}: {
	slug: string;
	problem: PolenoProblem;
	username: string;
	student: boolean;
	registerGuard: RegisterGuard;
}) {
	const qc = useQueryClient();
	const path = `/poleno/${slug}`;
	const recoveryKey = codeRecoveryKey(username, 'poleno', slug);

	const [error, setError] = useState('');
	const [submitAuth, setSubmitAuth] = useState(false);
	const [busy, setBusy] = useState(false);
	const [runBusy, setRunBusy] = useState(false);
	const [progress, setProgress] = useState('');
	const [verdict, setVerdict] = useState<ContestVerdict | null>(null);
	const [submissions, setSubmissions] = useState<SubmissionItem[]>(problem.submissions);
	const statement = useRef<HTMLElement>(null);
	const submitController = useRef(new AbortController());
	const runActionRef = useRef<(() => void) | null>(null);

	const workspaceTests = useQuery({
		queryKey: queryKeys.workspace.target('poleno', slug),
		queryFn: ({ signal }) => api<WorkspaceTests>(`/workspace/poleno/${encodeURIComponent(slug)}`, { signal }),
	});

	const draft = useCodeDraft({
		initialCode: problem.code,
		savePath: `${path}/code`,
		editable: student,
		recoveryKey,
		registerGuard,
	});

	const editable = student;
	const lint = usePythonLint({
		code: draft.code,
		live: editable && draft.staleRecovery === null,
		mode: 'stdio',
		paused: busy || runBusy,
	});

	useEffect(() => {
		const controller = new AbortController();
		submitController.current = controller;
		return () => controller.abort();
	}, []);

	const solved = problem.solved || submissions.some(item => item.verdict === 'accepted');
	const spec: TestSpec = { mode: 'stdio', ignoreCase: problem.ignoreCase };
	const tests: ProblemTests = {
		spec,
		source: 'set',
		standard: problem.examples.map(e => ({ input: e.input, expected: e.output })),
		own: workspaceTests.data?.own ?? [],
		skeleton: '',
	};

	const submit = useCallback(async () => {
		if (!editable || busy || draft.staleRecovery !== null || !draft.latestRef.current.trim()) return;
		lint.cancel();
		setBusy(true);
		setError('');
		setSubmitAuth(false);
		setVerdict(null);
		setProgress('Проверяем...');
		const controller = submitController.current;
		try {
			await draft.save();
			if (controller.signal.aborted) return;
			const sent = draft.latestRef.current;
			const result = await api<SubmissionItem>(`${path}/submit`, {
				method: 'POST',
				body: JSON.stringify({ code: sent }),
				signal: controller.signal,
			});
			if (controller.signal.aborted) return;
			draft.markSaved(sent);
			setVerdict(result);
			setSubmissions(items => [...items, result]);
			qc.setQueryData<PolenoProblem>(queryKeys.poleno.problem(slug), prev =>
				prev
					? {
							...prev,
							code: sent,
							solved: prev.solved || result.verdict === 'accepted',
							submissions: [...prev.submissions, result],
						}
					: prev,
			);
			void qc.invalidateQueries({ queryKey: queryKeys.poleno.all });
		} catch (err) {
			if (controller.signal.aborted) return;
			setError(message(err));
			setSubmitAuth(err instanceof ApiError && err.status === 401);
		} finally {
			if (!controller.signal.aborted) {
				setBusy(false);
				setProgress('');
			}
		}
	}, [editable, busy, draft, lint, path, qc, slug]);

	const handleStartRun = useCallback(() => {
		lint.cancel();
		setRunBusy(true);
	}, [lint.cancel]);

	const handleEndRun = useCallback(() => {
		setRunBusy(false);
	}, []);

	const registerRun = useCallback((fn: (() => void) | null) => {
		runActionRef.current = fn;
	}, []);

	const triggerRun = useCallback(() => {
		runActionRef.current?.();
	}, []);

	const left = (
		<section className="stack">
			<h2>Условие</h2>
			<Lesson html={problem.statement} ref={statement} />
			<p className="small">Источник: {problem.source}</p>
			{problem.editorial && <EditorialPanel editorial={problem.editorial} />}
		</section>
	);

	const after = (
		<>
			{editable && (
				<button
					type="button"
					className="primary"
					disabled={busy || !draft.code.trim()}
					onClick={() => void submit()}
					data-tip="Проверить решение на скрытых тестах. Тесты сайт не показывает (Ctrl/Cmd+Shift+Enter)."
				>
					Отправить
				</button>
			)}
			{progress && <p role="status">{progress}</p>}
			{verdict &&
				(verdict.verdict === 'accepted' ? (
					<p role="status">
						<span className="tag good">Принято</span>
					</p>
				) : (
					<p className="error" role="alert" aria-label="Результат проверки">
						{verdictText(verdict)}
					</p>
				))}
		</>
	);

	const right = (
		<div className="stack">
			{editable && (
				<p role="status" aria-label="Состояние сохранения" aria-live="polite">
					{{ saved: 'Сохранено', saving: 'Сохраняем', unsaved: 'Не сохранено' }[draft.status]}
				</p>
			)}
			{editable && draft.recovered && (
				<div className="row" role="status">
					<p>Восстановлена несохранённая копия кода.</p>
					<button
						type="button"
						disabled={busy || draft.status === 'saving'}
						onClick={draft.resetRecovery}
						data-tip="Удалить восстановленную копию и вернуть код с сервера."
					>
						Сбросить копию
					</button>
				</div>
			)}
			{editable && draft.staleRecovery !== null && (
				<div className="row" role="status">
					<p>Найдена устаревшая несохранённая копия кода. Код на сервере изменился.</p>
					<button
						type="button"
						disabled={busy || draft.status === 'saving'}
						onClick={draft.restoreStale}
						data-tip="Заменить код в редакторе на сохранённую в браузере копию."
					>
						Восстановить копию
					</button>
					<button
						type="button"
						disabled={busy || draft.status === 'saving'}
						onClick={draft.resetRecovery}
						data-tip="Удалить устаревшую копию и оставить код с сервера."
					>
						Сбросить копию
					</button>
				</div>
			)}
			{(error || draft.saveError) && (
				<p className="error" role="alert">
					{error || draft.saveError}
					{(error ? submitAuth : draft.saveAuth) && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			)}
			<fieldset disabled={busy} className="stack">
				<CodeField
					value={draft.code}
					readOnly={!editable || draft.staleRecovery !== null}
					locked={busy}
					mode="stdio"
					diagnostics={editable && draft.staleRecovery === null ? lint.diagnostics : EMPTY_DIAGNOSTICS}
					onChange={draft.change}
					onRun={!busy && draft.staleRecovery === null ? triggerRun : undefined}
					onSubmit={editable && !busy && draft.staleRecovery === null ? () => void submit() : undefined}
				/>
				<Runner
					code={draft.code}
					tests={tests}
					live={editable && draft.staleRecovery === null}
					checker={problem.checker}
					before={null}
					after={after}
					diagnostics={editable && draft.staleRecovery === null ? lint.diagnostics : EMPTY_DIAGNOSTICS}
					onStartRun={handleStartRun}
					onEndRun={handleEndRun}
					registerRun={registerRun}
				/>
				{student && (
					<OwnTests
						scope="poleno"
						refId={slug}
						tests={tests}
						changed={() => {
							void qc.invalidateQueries({ queryKey: queryKeys.workspace.target('poleno', slug) });
						}}
					/>
				)}
			</fieldset>
			<SubmissionHistory submissions={submissions} />
		</div>
	);

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<p className="small">
						<a href="/leetcode/poleno">Полено</a>
					</p>
					<h1>
						{problem.letter}. {problem.title}
					</h1>
					<div className="tags">
						<span className={`tag ${problem.difficulty}`}>{difficultyLabels[problem.difficulty]}</span>
						{problem.topics.map(topic => (
							<span className="tag" key={topic}>
								{topic}
							</span>
						))}
						{solved && <span className="tag good">Решена</span>}
					</div>
				</div>
			</div>
			<Panes left={left} right={right} />
		</div>
	);
}

function PolenoProblemWorkspace({
	slug,
	user,
	registerGuard,
}: {
	slug: string;
	user: SessionUser;
	registerGuard: RegisterGuard;
}) {
	const view = useQuery({
		queryKey: queryKeys.poleno.problem(slug),
		queryFn: ({ signal }) => api<PolenoProblem>(`/poleno/${slug}`, { signal }),
		gcTime: 0,
	});
	if (!view.data) {
		return (
			<p role="status">
				{view.error ? message(view.error) : 'Открываем задачу...'}
				{isUnauthorized(view.error) && (
					<>
						{' '}
						<a href={loginHref()}>Войти снова</a>
					</>
				)}
			</p>
		);
	}
	return (
		<PolenoProblemEditor
			key={slug}
			slug={slug}
			problem={view.data}
			username={user.username}
			student={user.role === 'student'}
			registerGuard={registerGuard}
		/>
	);
}

/** Review mode saved-attempt browser with consecutive attempt diff view. */
function ReviewSavedWork({ problemId }: { problemId: string }) {
	const [offset, setOffset] = useState(0);
	const [selected, setSelected] = useState('');
	const [showDiff, setShowDiff] = useState(false);

	const attempts = useQuery({
		queryKey: queryKeys.problems.attempts(problemId, offset),
		queryFn: ({ signal }) => api<Page<AttemptSummary>>(`/problems/${problemId}/attempts?offset=${offset}`, { signal }),
	});

	const saved = attempts.data?.items.filter(a => a.state === 'saved');
	const selectedIndex = saved ? Math.max(0, saved.findIndex(a => a.id === selected)) : -1;
	const id = saved && selectedIndex >= 0 ? saved[selectedIndex]?.id : undefined;
	const previousId = saved && selectedIndex >= 0 ? saved[selectedIndex + 1]?.id : undefined;

	const work = useQuery({
		queryKey: queryKeys.problems.attempt(problemId, id ?? ''),
		queryFn: ({ signal }) => api<Attempt>(`/problems/${problemId}/attempts/${id}`, { signal }),
		enabled: Boolean(id),
	});

	const previousWork = useQuery({
		queryKey: queryKeys.problems.attempt(problemId, previousId ?? ''),
		queryFn: ({ signal }) => api<Attempt>(`/problems/${problemId}/attempts/${previousId}`, { signal }),
		enabled: showDiff && Boolean(previousId),
	});

	return (
		<div className="stack">
			{(attempts.error || work.error || previousWork.error) && (
				<p className="error" role="alert">
					{message(attempts.error ?? work.error ?? previousWork.error)}
					{(isUnauthorized(attempts.error) || isUnauthorized(work.error)) && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			)}
			{!saved ? (
				!attempts.error && <p role="status">Загружаем сохранённые попытки...</p>
			) : saved.length === 0 ? (
				<p>Сохранённой работы пока нет. Нажми «Отправить» или «Решено» в тетради.</p>
			) : (
				<>
					<div className="row">
						<label className="grow">
							Сохранённая попытка
							<select
								aria-label="Сохранённая попытка"
								value={id ?? ''}
								onChange={event => {
									setSelected(event.target.value);
									setShowDiff(false);
								}}
							>
								{saved.map(a => (
									<option key={a.id} value={a.id}>
										{new Date(a.savedAt!).toLocaleString('ru-RU')}
									</option>
								))}
							</select>
						</label>
						{previousId && (
							<button
								type="button"
								aria-expanded={showDiff}
								onClick={() => setShowDiff(value => !value)}
								data-tip="Показать отличия от предыдущей сохранённой попытки."
							>
								{showDiff ? 'Скрыть сравнение' : 'Сравнить с прошлой попыткой'}
							</button>
						)}
					</div>
					{showDiff && work.data && previousWork.data && (
						<AttemptDiff previous={previousWork.data} current={work.data} />
					)}
					{work.data && <AttemptContent value={work.data} />}
				</>
			)}
			<div className="row">
				{offset > 0 && (
					<button
						onClick={() => {
							setOffset(offset - 50);
							setShowDiff(false);
						}}
						data-tip="Показать более новые сохранённые попытки."
					>
						Новые попытки
					</button>
				)}
				{attempts.data?.nextOffset != null && (
					<button
						onClick={() => {
							setOffset(attempts.data!.nextOffset!);
							setShowDiff(false);
						}}
						data-tip="Показать более старые сохранённые попытки."
					>
						Старые попытки
					</button>
				)}
			</div>
		</div>
	);
}

export type ProblemWorkspaceProps =
	| { mode: 'practice'; problemId: string; user: SessionUser; registerGuard: RegisterGuard }
	| { mode: 'contest'; contestId: string; position: number; user: SessionUser; registerGuard: RegisterGuard }
	| { mode: 'olympiad'; slug: string; user: SessionUser; registerGuard: RegisterGuard }
	| { mode: 'review'; problemId: string };

/** Unified problem workspace supporting practice, contest, olympiad (Poleno), and review modes. */
export function ProblemWorkspace(props: ProblemWorkspaceProps) {
	switch (props.mode) {
		case 'practice':
			return (
				<PracticeWorkspace
					key={props.problemId}
					problemId={props.problemId}
					user={props.user}
					registerGuard={props.registerGuard}
				/>
			);
		case 'contest':
			return (
				<ContestProblemWorkspace
					contestId={props.contestId}
					position={props.position}
					user={props.user}
					registerGuard={props.registerGuard}
				/>
			);
		case 'olympiad':
			return <PolenoProblemWorkspace slug={props.slug} user={props.user} registerGuard={props.registerGuard} />;
		case 'review':
			return <ReviewSavedWork problemId={props.problemId} />;
	}
}
