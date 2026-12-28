import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
	ContestProblem,
	ContestVerdict,
	Editorial,
	PolenoProblem,
	ProblemTests,
	SessionUser,
	SubmissionItem,
	TestSpec,
	WorkspaceScope,
	WorkspaceTests,
} from '../../shared/leetcode';
import { api, ApiError, message } from '../api';
import { CodeField } from '../Code';
import { points } from '../Contests';
import { contestDifficultyLabels } from '../Problems';
import { loginHref, queryKeys } from '../query';
import { QueryErrorBanner, QueryLoading } from '../QueryBanner';
import { OwnTests, Runner } from '../Runner';
import { EditorialPanel, Lesson } from '../Sets';
import { codeRecoveryKey, useCodeDraft, type RegisterGuard } from '../useCodeDraft';
import { useWorkspaceRunner } from './useWorkspaceRunner';
import { EMPTY_DIAGNOSTICS, Panes, SubmissionHistory, verdictText } from './WorkspaceShared';

interface StdioEditorProps {
	scope: Exclude<WorkspaceScope, 'problem'>;
	workspaceRef: string;
	savePath: string;
	submitPath: string;
	initialCode: string;
	editable: boolean;
	student: boolean;
	recoveryKey?: string;
	ignoreCase: boolean;
	checker?: string;
	examples: readonly { input: string; output: string }[];
	submissions: readonly SubmissionItem[];
	statementHtml: string | null;
	removedText?: string;
	sourceText: string;
	externalUrl?: string | null;
	editorial?: Editorial | null;
	parentHref: string;
	parentLabel: string;
	headingTitle: string;
	tags: ReactNode;
	topNotice?: ReactNode;
	queryError?: unknown;
	registerGuard: RegisterGuard;
	beforeSubmitSave?: () => boolean;
	onConflictCode?: (code?: string) => void;
	onSubmitted?: (sent: string, result: SubmissionItem) => void;
	onSubmitError?: (err: unknown) => void;
	onSubmitFinally?: () => void;
}

/** Shared stdio problem workspace for Contest (Мясорубка) and Olympiad (Полено) modes. */
function StdioProblemEditor({
	scope,
	workspaceRef,
	savePath,
	submitPath,
	initialCode,
	editable,
	student,
	recoveryKey,
	ignoreCase,
	checker,
	examples,
	submissions,
	statementHtml,
	removedText,
	sourceText,
	externalUrl,
	editorial,
	parentHref,
	parentLabel,
	headingTitle,
	tags,
	topNotice,
	queryError,
	registerGuard,
	beforeSubmitSave,
	onConflictCode,
	onSubmitted,
	onSubmitError,
	onSubmitFinally,
}: StdioEditorProps) {
	const qc = useQueryClient();
	const [error, setError] = useState('');
	const [submitAuth, setSubmitAuth] = useState(false);
	const [busy, setBusy] = useState(false);
	const [progress, setProgress] = useState('');
	const [verdict, setVerdict] = useState<ContestVerdict | null>(null);
	const statement = useRef<HTMLElement>(null);
	const unmount = useRef(new AbortController());

	const workspaceTests = useQuery({
		queryKey: queryKeys.workspace.target(scope, workspaceRef),
		queryFn: ({ signal }) => api<WorkspaceTests>(`/workspace/${scope}/${encodeURIComponent(workspaceRef)}`, { signal }),
	});

	const draft = useCodeDraft({
		initialCode,
		savePath,
		editable,
		recoveryKey,
		registerGuard,
		onConflictCode,
	});

	const canEditNow = editable && draft.staleRecovery === null;
	const runner = useWorkspaceRunner({
		code: draft.code,
		live: canEditNow,
		mode: 'stdio',
		submitBusy: busy,
	});

	useEffect(() => {
		const controller = new AbortController();
		unmount.current = controller;
		return () => controller.abort();
	}, []);

	const spec: TestSpec = { mode: 'stdio', ignoreCase };
	const tests: ProblemTests = {
		spec,
		source: 'set',
		standard: examples.map(e => ({ input: e.input, expected: e.output })),
		own: workspaceTests.data?.own ?? [],
		skeleton: '',
	};

	const submit = useCallback(async () => {
		if (!canEditNow || busy || !draft.latestRef.current.trim()) return;
		runner.cancelLint();
		setBusy(true);
		setError('');
		setSubmitAuth(false);
		setVerdict(null);
		setProgress('Проверяем...');
		const controller = unmount.current;
		try {
			if (!beforeSubmitSave || beforeSubmitSave()) await draft.save();
			if (controller.signal.aborted) return;
			const sent = draft.latestRef.current;
			const result = await api<SubmissionItem>(submitPath, {
				method: 'POST',
				body: JSON.stringify({ code: sent }),
				signal: controller.signal,
			});
			if (controller.signal.aborted) return;
			draft.markSaved(sent);
			setVerdict(result);
			onSubmitted?.(sent, result);
		} catch (err) {
			if (controller.signal.aborted) return;
			onSubmitError?.(err);
			setError(message(err));
			setSubmitAuth(err instanceof ApiError && err.status === 401);
		} finally {
			if (!controller.signal.aborted) {
				setBusy(false);
				setProgress('');
				onSubmitFinally?.();
			}
		}
	}, [
		canEditNow,
		busy,
		draft,
		runner.cancelLint,
		beforeSubmitSave,
		submitPath,
		onSubmitted,
		onSubmitError,
		onSubmitFinally,
	]);

	const left = (
		<section className="stack">
			<h2>Условие</h2>
			{statementHtml === null ? (
				<p className="notice">{removedText ?? 'Задача недоступна'}</p>
			) : (
				<>
					<Lesson html={statementHtml} ref={statement} />
					<p className="small">Источник: {sourceText}</p>
				</>
			)}
			{externalUrl && (
				<p>
					<a href={externalUrl} target="_blank" rel="noopener noreferrer">
						Задача на Codeforces ↗
					</a>
				</p>
			)}
			{editorial && <EditorialPanel editorial={editorial} />}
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

	const diagnostics = canEditNow ? runner.diagnostics : EMPTY_DIAGNOSTICS;
	const showAuthLink = error ? submitAuth : draft.saveAuth;

	const right = (
		<div className="stack">
			{topNotice}
			<QueryErrorBanner error={queryError} />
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
					{showAuthLink && (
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
					readOnly={!canEditNow}
					locked={busy}
					mode="stdio"
					diagnostics={diagnostics}
					onChange={draft.change}
					onRun={!busy && draft.staleRecovery === null ? runner.triggerRun : undefined}
					onSubmit={canEditNow && !busy ? () => void submit() : undefined}
				/>
				<Runner
					code={draft.code}
					tests={tests}
					checker={checker}
					before={null}
					after={after}
					diagnostics={diagnostics}
					onStartRun={runner.handleStartRun}
					onEndRun={runner.handleEndRun}
					registerRun={runner.registerRun}
				/>
				{student && (
					<OwnTests
						scope={scope}
						refId={workspaceRef}
						tests={tests}
						changed={() => {
							void qc.invalidateQueries({ queryKey: queryKeys.workspace.target(scope, workspaceRef) });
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
						<a href={parentHref}>{parentLabel}</a>
					</p>
					<h1>{headingTitle}</h1>
					<div className="tags">{tags}</div>
				</div>
			</div>
			<Panes left={left} right={right} />
		</div>
	);
}

function ContestProblemEditor({
	contestId,
	position,
	problem,
	student,
	queryError,
	registerGuard,
}: {
	contestId: string;
	position: number;
	problem: ContestProblem;
	student: boolean;
	queryError?: unknown;
	registerGuard: RegisterGuard;
}) {
	const qc = useQueryClient();
	const path = `/contests/${contestId}/problems/${position}`;
	const workspaceRef = `${contestId}:${position}`;

	const [deadline] = useState(() => Date.now() + Date.parse(problem.endsAt) - Date.parse(problem.now));
	const [over, setOver] = useState(() => Date.now() >= deadline);
	const [accepted, setAccepted] = useState(false);

	const reloadProblem = useCallback(() => {
		void qc.invalidateQueries({ queryKey: queryKeys.contests.problem(contestId, position) });
		void qc.invalidateQueries({ queryKey: queryKeys.contests.detail(contestId) });
		void qc.invalidateQueries({ queryKey: queryKeys.contests.all });
	}, [qc, contestId, position]);

	useEffect(() => {
		if (Date.now() >= deadline) return;
		const end = setTimeout(() => {
			setOver(true);
			reloadProblem();
		}, deadline - Date.now());
		return () => clearTimeout(end);
	}, [deadline, reloadProblem]);

	const solved = problem.solved || accepted;
	const editable = student && !over && !solved;

	return (
		<StdioProblemEditor
			scope="contest"
			workspaceRef={workspaceRef}
			savePath={`${path}/code`}
			submitPath={`${path}/submit`}
			initialCode={problem.code}
			editable={editable}
			student={student}
			ignoreCase={problem.ignoreCase}
			examples={problem.examples}
			submissions={problem.submissions}
			statementHtml={problem.statement}
			removedText="Задача убрана из банка"
			sourceText={problem.source || 'Codeforces, набор open-r1/codeforces (CC BY 4.0)'}
			externalUrl={problem.url}
			editorial={problem.editorial}
			parentHref={`/leetcode/contests/${contestId}`}
			parentLabel="Контест"
			headingTitle={`${problem.position}. ${problem.title}`}
			tags={
				<>
					<span className={`tag ${problem.difficulty}`}>{contestDifficultyLabels[problem.difficulty]}</span>
					<span className="small">{points(problem.points)}</span>
					{solved && <span className="tag good">Решена</span>}
				</>
			}
			topNotice={
				over && (
					<p className="notice">
						Контест закончился. <a href={`/leetcode/contests/${contestId}`}>Результат</a>
					</p>
				)
			}
			queryError={queryError}
			registerGuard={registerGuard}
			beforeSubmitSave={() => Date.now() < deadline}
			onConflictCode={code => {
				if (code === 'contest_over') setOver(true);
				else reloadProblem();
			}}
			onSubmitted={(_sent, result) => {
				if (result.verdict === 'accepted') setAccepted(true);
			}}
			onSubmitError={err => {
				if (err instanceof ApiError && err.code === 'contest_over') setOver(true);
			}}
			onSubmitFinally={reloadProblem}
		/>
	);
}

export function ContestProblemWorkspace({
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
		return <QueryLoading error={view.error} />;
	}
	return (
		<ContestProblemEditor
			key={`${contestId}:${position}`}
			contestId={contestId}
			position={position}
			problem={view.data}
			student={user.role === 'student'}
			queryError={view.error}
			registerGuard={registerGuard}
		/>
	);
}

function PolenoProblemEditor({
	slug,
	problem,
	username,
	student,
	queryError,
	registerGuard,
}: {
	slug: string;
	problem: PolenoProblem;
	username: string;
	student: boolean;
	queryError?: unknown;
	registerGuard: RegisterGuard;
}) {
	const qc = useQueryClient();
	const path = `/poleno/${slug}`;
	const recoveryKey = codeRecoveryKey(username, 'poleno', slug);
	const [submissions, setSubmissions] = useState<SubmissionItem[]>(problem.submissions);
	const solved = problem.solved || submissions.some(item => item.verdict === 'accepted');

	return (
		<StdioProblemEditor
			scope="poleno"
			workspaceRef={slug}
			savePath={`${path}/code`}
			submitPath={`${path}/submit`}
			initialCode={problem.code}
			editable={student}
			student={student}
			recoveryKey={recoveryKey}
			ignoreCase={problem.ignoreCase}
			checker={problem.checker}
			examples={problem.examples}
			submissions={submissions}
			statementHtml={problem.statement}
			sourceText={problem.source}
			editorial={problem.editorial}
			parentHref="/leetcode/poleno"
			parentLabel="Полено"
			headingTitle={`${problem.letter}. ${problem.title}`}
			tags={
				<>
					<span className={`tag ${problem.difficulty}`}>{contestDifficultyLabels[problem.difficulty]}</span>
					{problem.topics.map(topic => (
						<span className="tag" key={topic}>
							{topic}
						</span>
					))}
					{solved && <span className="tag good">Решена</span>}
				</>
			}
			queryError={queryError}
			registerGuard={registerGuard}
			onSubmitted={(sent, result) => {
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
			}}
		/>
	);
}

export function PolenoProblemWorkspace({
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
		return <QueryLoading error={view.error} />;
	}
	return (
		<PolenoProblemEditor
			key={slug}
			slug={slug}
			problem={view.data}
			username={user.username}
			student={user.role === 'student'}
			queryError={view.error}
			registerGuard={registerGuard}
		/>
	);
}
