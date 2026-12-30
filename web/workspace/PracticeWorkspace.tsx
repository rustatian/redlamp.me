import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDayMonth, localDate } from '../../shared/dates';
import {
	chapterHref,
	hasWork,
	type Approach,
	type Attempt,
	type AttemptSummary,
	type DraftValue,
	type Judgement,
	type ProblemTests,
	type SessionUser,
	type TestRun,
} from '../../shared/leetcode';
import { api, ApiError, message } from '../api';
import { CodeField } from '../Code';
import { Dictation } from '../Dictation';
import { Materials } from '../Materials';
import { difficultyLabels, ProblemForm } from '../Problems';
import { problemQueries, queryKeys, setQueries, topkaQueries } from '../query';
import { pickQueryError, QueryErrorBanner, QueryLoading } from '../QueryBanner';
import { Failure, OwnTests, Runner } from '../Runner';
import { EditorialPanel, Lesson } from '../Sets';
import { Tutor } from '../Tutor';
import { useAttemptDraft } from '../useAttemptDraft';
import type { LeaveGuard, RegisterGuard } from '../useCodeDraft';
import { useWorkspaceRunner } from './useWorkspaceRunner';
import { AttemptDiff, EMPTY_DIAGNOSTICS, HintsPanel, noteFields, Panes } from './WorkspaceShared';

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
	change?: ((next: DraftValue) => void) | undefined;
	locked?: boolean | undefined;
	chapter?: ReactNode;
	problemId?: string | undefined;
	tests?: ProblemTests | undefined;
	skeleton?: string | undefined;
	runs?: TestRun[] | undefined;
	record?: ((approachId: string, run: Pick<TestRun, 'passed' | 'total' | 'codeHash'>) => Promise<void>) | undefined;
	verdict?: ReactNode;
	actions?: ReactNode;
	onSubmit?: (() => void) | undefined;
	submitBusy?: boolean | undefined;
	onCancelLintRef?: RefObject<(() => void) | null> | undefined;
	children?: ReactNode;
}) {
	const [copyState, setCopyState] = useState('');
	const approach = value.document.approaches[0];
	const live = Boolean(change);
	const runner = useWorkspaceRunner({
		code: approach.code,
		live,
		mode: tests?.spec?.mode ?? 'call',
		submitBusy,
	});

	useEffect(() => {
		if (onCancelLintRef) onCancelLintRef.current = runner.cancelLint;
		return () => {
			if (onCancelLintRef) onCancelLintRef.current = null;
		};
	}, [onCancelLintRef, runner.cancelLint]);

	function update(patch: Partial<Approach>) {
		change?.({
			...value,
			document: {
				...value.document,
				approaches: value.document.approaches.map((a, index) => (index ? a : { ...a, ...patch })),
			},
		});
	}

	const applySkeleton = useEffectEvent((nextSkeleton: string) => {
		if (!approach.code.trim()) update({ code: nextSkeleton, language: 'python3' });
	});

	useEffect(() => {
		if (skeleton) applySkeleton(skeleton);
	}, [skeleton]);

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
						maxLength={80}
						placeholder="O(n)"
						onChange={event => update({ timeComplexity: event.target.value })}
					/>
				</label>
				<label>
					Память
					<input
						value={approach.spaceComplexity}
						readOnly={!change}
						maxLength={80}
						placeholder="O(1)"
						onChange={event => update({ spaceComplexity: event.target.value })}
					/>
				</label>
			</div>
		</div>
	);

	async function copyCode() {
		try {
			await navigator.clipboard.writeText(approach.code);
			setCopyState('Код скопирован.');
		} catch {
			setCopyState('Выдели и скопируй код вручную.');
		}
	}

	const copy = (
		<button type="button" onClick={() => void copyCode()} data-tip="Скопировать код из редактора в буфер обмена.">
			Скопировать код
		</button>
	);
	const after = (
		<>
			{actions}
			{copyState && <p role="status">{copyState}</p>}
		</>
	);
	const diagnostics = live ? runner.diagnostics : EMPTY_DIAGNOSTICS;

	const code = (
		<div className="stack">
			<CodeField
				value={approach.code}
				readOnly={!change}
				locked={locked}
				mode={tests?.spec?.mode}
				diagnostics={diagnostics}
				onChange={nextCode => update({ code: nextCode, language: 'python3' })}
				onRun={problemId && !locked ? runner.triggerRun : undefined}
				onSubmit={live && !locked ? onSubmit : undefined}
			/>
			{verdict}
			{problemId ? (
				<Runner
					problemId={problemId}
					code={approach.code}
					tests={tests}
					latest={runs?.find(run => run.approachId === approach.id)}
					record={record && (run => record(approach.id, run))}
					before={copy}
					after={after}
					diagnostics={diagnostics}
					onStartRun={runner.handleStartRun}
					onEndRun={runner.handleEndRun}
					registerRun={runner.registerRun}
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

	const tests = useQuery(problemQueries.tests(initial.problemId));

	const runs = useQuery(problemQueries.runs(initial.problemId, initial.id));

	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [progress, setProgress] = useState('');
	const [judgement, setJudgement] = useState<Judgement | null>(null);
	const [practice, setPractice] = useState('');

	const editable = user.role === 'student' && initial.state === 'draft';
	const draftRef = useRef(draft);
	const unmount = useRef<AbortController | null>(null);
	const cancelLintRef = useRef<(() => void) | null>(null);

	useLayoutEffect(() => {
		draftRef.current = draft;
	}, [draft]);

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
			setPractice(`Повторим ${formatDayMonth(day)}.`);
			void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(initial.problemId) });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(message(err));
		} finally {
			setBusy(false);
		}
	}

	async function send() {
		const controller = unmount.current;
		if (!controller) return;
		cancelLintRef.current?.();
		setBusy(true);
		setError('');
		setJudgement(null);
		setProgress('Проверяем...');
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
			{draft.recovery && (() => {
				const recovery = draft.recovery;
				return (
					<section className="notice stack" aria-label="Копия для восстановления">
						<p>
							{recovery.attemptId === initial.id
								? 'В этой вкладке есть несохранённая работа.'
								: 'В этой вкладке есть несохранённая работа из прошлой попытки. Скопируй её, прежде чем продолжить.'}
						</p>
						{recovery.attemptId !== initial.id && <pre>{JSON.stringify(recovery.value, null, 2)}</pre>}
						<div className="row">
							{recovery.attemptId === initial.id && (
								<button
									type="button"
									onClick={draft.recover}
									data-tip="Вернуть в редактор работу, которая не успела сохраниться."
								>
									Восстановить несохранённую работу
								</button>
							)}
							<button
								type="button"
								onClick={async () => {
									try {
										await navigator.clipboard.writeText(JSON.stringify(recovery.value, null, 2));
									} catch {
										setError('Выдели и скопируй текст для восстановления вручную.');
									}
								}}
								data-tip="Скопировать копию для восстановления в буфер обмена."
							>
								Скопировать восстановленную работу
							</button>
							<button type="button" onClick={useServerCopy} data-tip="Заменить работу в редакторе копией с сервера.">
								Использовать копию с сервера
							</button>
						</div>
					</section>
				);
			})()}
			{(error || draft.error) && (
				<div className="error" role="alert">
					{error || draft.error}
					<div className="row">
						{draft.status === 'login_required' ? (
							<button type="button" onClick={draft.signIn} data-tip="Войти снова, чтобы сохранить работу.">
								Войти снова
							</button>
						) : (
							!draft.conflict && (
								<button type="button" onClick={() => void draft.flush()} data-tip="Попробовать сохранить работу ещё раз.">
									Повторить сохранение
								</button>
							)
						)}
						{!draft.conflict && (
							<button type="button" onClick={copyWork} data-tip="Скопировать работу из редактора в буфер обмена.">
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
						<button type="button" onClick={copyWork} data-tip="Скопировать работу из редактора в буфер обмена.">
							Скопировать несохранённую работу
						</button>
						<button type="button" onClick={useServerCopy} data-tip="Заменить работу в редакторе копией с сервера.">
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
		...problemQueries.attempt(problemId, currentSummary?.id ?? ''),
		enabled: open && Boolean(currentSummary),
	});

	const previousAttempt = useQuery({
		...problemQueries.attempt(problemId, previousSummary?.id ?? ''),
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
					<QueryErrorBanner error={pickQueryError(currentAttempt.error, previousAttempt.error)} />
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

export function PracticeWorkspace({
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

	const problem = useQuery(problemQueries.detail(id));
	const attempts = useQuery({
		...problemQueries.attempts(id, 0),
		gcTime: 0,
	});
	const problemSets = useQuery(problemQueries.sets(id));
	const chapter = problemSets.data?.chapters[0];
	const isTopkaChapter = chapter?.track === 'topka';
	const setLesson = useQuery({
		...setQueries.lesson(chapter?.set ?? '', chapter?.number ?? 0),
		enabled: Boolean(chapter) && !isTopkaChapter,
	});
	const topkaLesson = useQuery({
		...topkaQueries.lesson(chapter?.set ?? '', chapter?.number ?? 0),
		enabled: Boolean(chapter) && isTopkaChapter,
	});
	const lesson = isTopkaChapter ? topkaLesson : setLesson;
	const statementQuery = useQuery(problemQueries.statement(id));
	const statement = statementQuery.data;

	const [work, setWork] = useState<string>();
	const latest = attempts.data?.items[0];
	const attemptId = student ? (work ?? (latest?.state === 'draft' ? latest.id : undefined)) : latest?.id;

	const current = useQuery({
		...problemQueries.attempt(id, attemptId ?? ''),
		enabled: Boolean(attemptId),
		gcTime: 0,
	});

	const [editing, setEditing] = useState(false);
	const [hasCode, setHasCode] = useState(false);
	const [notice, setNotice] = useState<ReactNode>('');
	const [error, setError] = useState<unknown>(null);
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
		async (copyAttemptId?: string): Promise<boolean> => {
			if (openingRef.current) return false;
			openingRef.current = true;
			try {
				const attempt = await api<Attempt>(`/problems/${id}/attempts`, {
					method: 'POST',
					body: JSON.stringify(copyAttemptId ? { copyAttemptId } : {}),
				});
				qc.setQueryData(queryKeys.problems.attempt(id, attempt.id), attempt);
				setWork(attempt.id);
				void qc.invalidateQueries({ queryKey: queryKeys.problems.attempts(id, 0) });
				return true;
			} catch (err) {
				if (err instanceof ApiError && err.fields?.attemptId) {
					setWork(err.fields.attemptId);
					void qc.invalidateQueries({ queryKey: queryKeys.problems.attempts(id, 0) });
					return true;
				}
				setError(err);
				return false;
			} finally {
				openingRef.current = false;
			}
		},
		[id, qc],
	);

	const needsNewDraft = student && !work && Boolean(attempts.data) && latest?.state !== 'draft';
	useEffect(() => {
		if (!needsNewDraft) return;
		async function createDraft() {
			await open(latest?.id);
		}
		void createDraft();
	}, [needsNewDraft, latest?.id, open]);

	async function saved(attempt: Attempt, action?: 'save' | 'judge') {
		if (attempt.state === 'draft') {
			qc.setQueryData(queryKeys.problems.attempt(id, attempt.id), attempt);
			void qc.invalidateQueries({ queryKey: queryKeys.problems.attempts(id, 0) });
		} else {
			const switched = await open(attempt.id);
			if (!switched) {
				qc.setQueryData(queryKeys.problems.attempt(id, attempt.id), attempt);
				void qc.invalidateQueries({ queryKey: queryKeys.problems.attempts(id, 0) });
			}
			if (action) {
				setNotice(action === 'judge' ? <span className="tag good">Принято</span> : 'Попытка сохранена.');
			}
		}
		void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
		void qc.invalidateQueries({ queryKey: queryKeys.problems.lists });
		void qc.invalidateQueries({ queryKey: queryKeys.game });
		void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		void qc.invalidateQueries({ queryKey: queryKeys.sets.all });
		void qc.invalidateQueries({ queryKey: queryKeys.topka.all });
	}

	async function archive() {
		const record = problem.data;
		if (!record) return;
		if (guard.current && !(await guard.current.flush())) return;
		if (!confirm('Отправить задачу в архив? Её можно вернуть позже.')) return;
		setError(null);
		try {
			await api(`/problems/${id}/archive`, {
				method: 'POST',
				body: JSON.stringify({ version: record.version }),
			});
			void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
			void qc.invalidateQueries({ queryKey: queryKeys.problems.lists });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(err);
		}
	}

	async function restore() {
		const record = problem.data;
		if (!record) return;
		setError(null);
		try {
			await api(`/problems/${id}/restore`, {
				method: 'POST',
				body: JSON.stringify({ version: record.version }),
			});
			void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
			void qc.invalidateQueries({ queryKey: queryKeys.problems.lists });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(err);
		}
	}

	const record = problem.data;
	if (!record) {
		return <QueryLoading error={problem.error} />;
	}

	const chapterPane = chapter && lesson.data && (
		<section className="stack">
			<h2>
				<a href={chapterHref(chapter)}>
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
					{record.url !== null && (
						<a href={record.url} target="_blank" rel="noopener noreferrer">
							{record.slug.startsWith('cf-') ? 'Codeforces' : 'LeetCode'} ↗
						</a>
					)}
					{student && (
						<Tutor
							context={{ kind: 'problem', id: record.id }}
							title={record.title}
							flush={() => guard.current?.flush()}
							lesson={chapterPane && current.data ? article : undefined}
							evaluate={hasCode}
						/>
					)}
					<button type="button" onClick={() => setEditing(true)} data-tip="Открыть форму изменения задачи.">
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
					<button type="button" onClick={restore} data-tip="Вернуть задачу в список задач.">
						Вернуть из архива
					</button>
				) : (
					<button type="button" onClick={archive} data-tip="Убрать задачу в архив.">
						В архив
					</button>
				)}
			</div>
			<QueryErrorBanner error={pickQueryError(error, problem.error, attempts.error, current.error)} />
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
						void qc.invalidateQueries({ queryKey: queryKeys.problems.lists });
					}}
				/>
			)}
		</div>
	);
}
