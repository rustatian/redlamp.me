import { useEffect, useRef, useState } from 'react';
import { checkGardenerMars } from '../shared/answers';
import type { ContestVerdict, OwnTest, PolenoList, PolenoProblem, ProblemTests, SessionUser, TestSpec } from '../shared/leetcode';
import { api, ApiError, message } from './api';
import { hiddenOutputs } from './acceptance';
import { CodeField } from './Code';
import { difficultyLabels } from './Problems';
import { failures, Runner } from './Runner';
import { EditorialPanel, Lesson } from './Sets';
import { loginHref, useResource } from './useResource';
import type { LeaveGuard, RegisterGuard } from './useDraft';
import { Panes } from './Workspace';

type SubmissionItem = ContestVerdict & { createdAt: string };
const verdictText = (item: ContestVerdict) => item.verdict === 'accepted' ? 'Принято' : `${failures[item.verdict]} ${item.test}${item.error ? `: ${item.error}` : ''}`;

type PolenoRecovery = { code: string; base: string; token: string };
export type PolenoRecoveryState = { kind: 'restored' | 'stale'; code: string };

function parseRecoveryEntry(raw: string | null): PolenoRecovery | null {
	if (!raw) return null;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (
			parsed !== null &&
			typeof parsed === 'object' &&
			!Array.isArray(parsed) &&
			'code' in parsed && typeof parsed.code === 'string' &&
			'base' in parsed && typeof parsed.base === 'string' &&
			'token' in parsed && typeof parsed.token === 'string'
		) {
			return { code: parsed.code, base: parsed.base, token: parsed.token };
		}
	} catch { /* No valid recovery entry is available. */ }
	return null;
}

export const polenoRecoveryKey = (username: string, slug: string) => `leetcode:draft:${username}:poleno:${slug}`;

export function readPolenoRecovery(key: string, serverCode: string): PolenoRecoveryState | null {
	try {
		const entry = parseRecoveryEntry(sessionStorage.getItem(key));
		if (!entry) return null;
		if (entry.code === serverCode) {
			sessionStorage.removeItem(key);
			return null;
		}
		return { kind: entry.base === serverCode ? 'restored' : 'stale', code: entry.code };
	} catch { /* No recovery storage is available. */ }
	return null;
}

export function writePolenoRecovery(key: string, code: string, base: string, token: string) {
	try {
		sessionStorage.setItem(key, JSON.stringify({ code, base, token }));
	} catch { /* No recovery storage is available. */ }
}

export function clearPolenoRecoveryIfOwned(key: string, token: string) {
	try {
		const entry = parseRecoveryEntry(sessionStorage.getItem(key));
		if (entry?.token === token) sessionStorage.removeItem(key);
	} catch { /* No recovery storage is available. */ }
}

function clearRecovery(key: string) {
	try { sessionStorage.removeItem(key); } catch { /* No recovery storage is available. */ }
}

const activeEditors = new Map<string, { token: string; abort: () => void }>();

export function claimPolenoEditor(key: string, token: string, abort: () => void) {
	const previous = activeEditors.get(key);
	if (previous && previous.token !== token) previous.abort();
	activeEditors.set(key, { token, abort });
}

export function isPolenoEditorSuperseded(key: string, token: string, signal: AbortSignal): boolean {
	if (signal.aborted) return true;
	const active = activeEditors.get(key);
	return active !== undefined && active.token !== token;
}

export function releasePolenoEditor(key: string, token: string) {
	if (activeEditors.get(key)?.token === token) activeEditors.delete(key);
}

export function Poleno() {
	const { data, error, unauthorized } = useResource<PolenoList>('/poleno');
	if (!data) return <div className="stack"><h1>Полено</h1><p role="status">{error || 'Открываем задачи...'}{unauthorized && <> <a href={loginHref()}>Войти снова</a></>}</p></div>;
	return <div className="stack">
		<div className="heading"><div><h1>Полено</h1><p>Задачи олимпиад для спокойной практики. Разбор можно открыть в любой момент.</p></div></div>
		{data.tours.map(tour => {
			const headingId = `poleno-tour-${tour.slug}`;
			return <section className="card" key={tour.slug}>
				<header className="card-head"><h2 id={headingId}>{tour.title}</h2></header>
				<div className="results" tabIndex={0} role="region" aria-labelledby={headingId}>
					<table>
						<thead><tr><th scope="col">Задача</th><th scope="col">Сложность</th><th scope="col">Темы</th><th scope="col">Состояние</th><th scope="col">Неверные отправки</th></tr></thead>
						<tbody>{tour.problems.map(p => <tr key={p.slug}>
							<td>{p.letter}. <a href={`/leetcode/poleno/${p.slug}`}>{p.title}</a></td>
							<td><span className={`tag ${p.difficulty}`}>{difficultyLabels[p.difficulty]}</span></td>
							<td><div className="tags">{p.topics.map(topic => <span className="tag" key={topic}>{topic}</span>)}</div></td>
							<td>{p.solved ? <span className="tag good">Решена</span> : 'Не решена'}</td>
							<td>{p.wrong}</td>
						</tr>)}</tbody>
					</table>
				</div>
			</section>;
		})}
	</div>;
}

export function PolenoProblemPage({ slug, user, registerGuard }: { slug: string; user: SessionUser; registerGuard: RegisterGuard }) {
	const view = useResource<PolenoProblem>(`/poleno/${slug}`);
	if (!view.data) return <p role="status">{view.error || 'Открываем задачу...'}{view.unauthorized && <> <a href={loginHref()}>Войти снова</a></>}</p>;
	return <PolenoEditor path={`/poleno/${slug}`} problem={view.data} username={user.username} student={user.role === 'student'} registerGuard={registerGuard} />;
}

function PolenoEditor({ path, problem, username, student, registerGuard }: { path: string; problem: PolenoProblem; username: string; student: boolean; registerGuard: RegisterGuard }) {
	const recoveryKey = polenoRecoveryKey(username, problem.slug);
	const editorToken = useRef(crypto.randomUUID());
	const [initialRecovery] = useState(() => student ? readPolenoRecovery(recoveryKey, problem.code) : null);
	const initialCode = initialRecovery?.kind === 'restored' ? initialRecovery.code : problem.code;
	const [recovered, setRecovered] = useState(initialRecovery?.kind === 'restored');
	const [staleRecovery, setStaleRecovery] = useState<string | null>(initialRecovery?.kind === 'stale' ? initialRecovery.code : null);
	const [code, setCode] = useState(initialCode), [status, setStatus] = useState<'saved' | 'saving' | 'unsaved'>(initialRecovery?.kind === 'restored' ? 'unsaved' : 'saved');
	const [saveError, setSaveError] = useState(''), [saveAuth, setSaveAuth] = useState(false), [error, setError] = useState(''), [submitAuth, setSubmitAuth] = useState(false), [busy, setBusy] = useState(false), [progress, setProgress] = useState(''), [verdict, setVerdict] = useState<ContestVerdict | null>(null);
	const [submissions, setSubmissions] = useState<SubmissionItem[]>(problem.submissions);
	const [own, setOwn] = useState<OwnTest[]>([]), [input, setInput] = useState('');
	const latest = useRef(initialCode), stored = useRef(problem.code), inFlight = useRef<Promise<boolean> | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined), statement = useRef<HTMLElement>(null);
	const alive = useRef(true), leaving = useRef(false), saveController = useRef(new AbortController()), submitController = useRef(new AbortController()), flushing = useRef(0);
	const solved = problem.solved || submissions.some(item => item.verdict === 'accepted'), editable = student;
	const editableRef = useRef(editable);
	editableRef.current = editable;
	const spec: TestSpec = { mode: 'stdio', ignoreCase: problem.ignoreCase }, tests: ProblemTests = { spec, source: 'set', standard: problem.examples.map(e => ({ input: e.input, expected: e.output })), own, skeleton: '' };
	const dirty = () => editableRef.current && latest.current !== stored.current;
	const superseded = () => isPolenoEditorSuperseded(recoveryKey, editorToken.current, saveController.current.signal);
	const releaseEditor = () => {
		if (!alive.current && inFlight.current === null && flushing.current === 0) {
			releasePolenoEditor(recoveryKey, editorToken.current);
		}
	};
	function scheduleSave() {
		clearTimeout(timer.current);
		timer.current = setTimeout(() => void save(), 1500);
	}
	function save(): Promise<boolean> {
		clearTimeout(timer.current);
		const prev = inFlight.current ?? Promise.resolve(true);
		const next: Promise<boolean> = prev.then(async () => {
			try {
				const sent = latest.current;
				if (!editableRef.current || sent === stored.current || superseded()) return true;
				clearTimeout(timer.current);
				if (alive.current) setStatus('saving');
				await api(`${path}/code`, { method: 'PUT', body: JSON.stringify({ code: sent }), signal: saveController.current.signal });
				if (superseded()) return true;
				stored.current = sent;
				if (latest.current === sent) {
					clearPolenoRecoveryIfOwned(recoveryKey, editorToken.current);
				} else if (alive.current) {
					writePolenoRecovery(recoveryKey, latest.current, stored.current, editorToken.current);
					if (inFlight.current === next) scheduleSave();
				}
				if (alive.current) {
					setSaveError('');
					setSaveAuth(false);
					if (latest.current === sent) setRecovered(false);
				}
				return true;
			} catch (error) {
				if (superseded()) return true;
				if (alive.current) {
					setSaveError(message(error));
					setSaveAuth(error instanceof ApiError && error.status === 401);
				}
				return false;
			} finally {
				if (inFlight.current === next) inFlight.current = null;
				releaseEditor();
				if (alive.current) setStatus(inFlight.current !== null ? 'saving' : latest.current === stored.current ? 'saved' : 'unsaved');
			}
		});
		inFlight.current = next;
		return next;
	}
	async function flush(): Promise<boolean> {
		flushing.current++;
		try {
			if (inFlight.current) await inFlight.current;
			while (dirty() && !superseded()) { if (!(await save())) return false; }
			return true;
		} finally {
			flushing.current--;
			releaseEditor();
		}
	}
	function discard() {
		leaving.current = true;
		clearTimeout(timer.current);
		clearPolenoRecoveryIfOwned(recoveryKey, editorToken.current);
	}
	function applyChange(value: string) {
		latest.current = value; setCode(value);
		if (value !== stored.current || inFlight.current !== null) writePolenoRecovery(recoveryKey, value, stored.current, editorToken.current);
		else clearPolenoRecoveryIfOwned(recoveryKey, editorToken.current);
		if (value === stored.current && inFlight.current === null) setRecovered(false);
		setStatus(inFlight.current !== null ? 'saving' : value === stored.current ? 'saved' : 'unsaved');
		scheduleSave();
	}
	function restoreStale() {
		if (staleRecovery === null) return;
		const value = staleRecovery;
		setStaleRecovery(null);
		applyChange(value);
		if (value !== stored.current) setRecovered(true);
	}
	function resetRecovery() {
		clearTimeout(timer.current);
		clearRecovery(recoveryKey);
		latest.current = stored.current;
		setCode(stored.current);
		setRecovered(false);
		setStaleRecovery(null);
		setStatus('saved');
		setSaveError('');
		setSaveAuth(false);
	}
	const guardActions = useRef<LeaveGuard>({ flush, discard });
	guardActions.current = { flush, discard };
	useEffect(() => {
		registerGuard({ flush: () => guardActions.current.flush(), discard: () => guardActions.current.discard() });
		return () => registerGuard(null);
	}, [registerGuard]);
	useEffect(() => {
		alive.current = true;
		const saveCtrl = new AbortController();
		const submitCtrl = new AbortController();
		saveController.current = saveCtrl;
		submitController.current = submitCtrl;
		claimPolenoEditor(recoveryKey, editorToken.current, () => saveCtrl.abort());
		if (student && initialRecovery?.kind === 'restored' && latest.current === initialRecovery.code && latest.current !== stored.current) {
			writePolenoRecovery(recoveryKey, initialRecovery.code, stored.current, editorToken.current);
		}
		function beforeUnload(event: BeforeUnloadEvent) { if (!leaving.current && (dirty() || inFlight.current !== null)) event.preventDefault(); }
		window.addEventListener('beforeunload', beforeUnload);
		return () => {
			alive.current = false;
			clearTimeout(timer.current);
			submitCtrl.abort();
			releaseEditor();
			window.removeEventListener('beforeunload', beforeUnload);
		};
	}, []);
	function change(value: string) {
		if (staleRecovery !== null) return;
		applyChange(value);
	}
	async function submit() {
		setBusy(true); setError(''); setSubmitAuth(false); setVerdict(null);
		const controller = submitController.current;
		try {
			await save();
			if (controller.signal.aborted) return;
			const sent = latest.current, { inputs } = await api<{ inputs: string[] }>(`${path}/check`, { method: 'POST', signal: controller.signal });
			const outputs = await hiddenOutputs(sent, spec, inputs, (done, total) => setProgress(`Проверяем: ${done} из ${total}`), controller.signal);
			const result = await api<SubmissionItem>(`${path}/submissions`, { method: 'POST', body: JSON.stringify({ code: sent, outputs }), signal: controller.signal });
			if (controller.signal.aborted) return;
			stored.current = sent;
			if (latest.current === sent) clearPolenoRecoveryIfOwned(recoveryKey, editorToken.current);
			setVerdict(result);
			setSubmissions(items => [...items, result]);
			setSaveError(''); setSaveAuth(false); setStatus(latest.current === sent ? 'saved' : 'unsaved');
			if (latest.current === sent) setRecovered(false);
		} catch (error) {
			if (controller.signal.aborted) return;
			setError(message(error));
			setSubmitAuth(error instanceof ApiError && error.status === 401);
		} finally {
			if (!controller.signal.aborted) { setBusy(false); setProgress(''); }
		}
	}
	const example = problem.examples[0]?.input.trimEnd(), placeholder = `Входные данные, как в условии${example ? `, например:\n${example}` : ''}`;
	const left = <section className="stack"><h2>Условие</h2><Lesson html={problem.statement} ref={statement} /><p className="small">Источник: {problem.source}</p>{problem.editorial && <EditorialPanel editorial={problem.editorial} />}</section>;
	const after = <>{editable && <button type="button" className="primary" disabled={busy || !code.trim()} onClick={() => void submit()} data-tip="Проверить решение на скрытых тестах. Тесты сайт не показывает.">Отправить</button>}{progress && <p role="status">{progress}</p>}{verdict && (verdict.verdict === 'accepted' ? <p role="status"><span className="tag good">Принято</span></p> : <p className="error" role="alert" aria-label="Результат проверки">{verdictText(verdict)}</p>)}</>;
	const right = <div className="stack">
		{editable && <p role="status" aria-label="Состояние сохранения" aria-live="polite">{{ saved: 'Сохранено', saving: 'Сохраняем', unsaved: 'Не сохранено' }[status]}</p>}
		{editable && recovered && <div className="row" role="status"><p>Восстановлена несохранённая копия кода.</p><button type="button" disabled={busy || status === 'saving'} onClick={resetRecovery} data-tip="Удалить восстановленную копию и вернуть код с сервера.">Сбросить копию</button></div>}
		{editable && staleRecovery !== null && <div className="row" role="status"><p>Найдена устаревшая несохранённая копия кода. Код на сервере изменился.</p><button type="button" disabled={busy || status === 'saving'} onClick={restoreStale} data-tip="Заменить код в редакторе на сохранённую в браузере копию.">Восстановить копию</button><button type="button" disabled={busy || status === 'saving'} onClick={resetRecovery} data-tip="Удалить устаревшую копию и оставить код с сервера.">Сбросить копию</button></div>}
		{(error || saveError) && <p className="error" role="alert">{error || saveError}{(error ? submitAuth : saveAuth) && <> <a href={loginHref()}>Войти снова</a></>}</p>}
		<fieldset disabled={busy} className="stack"><CodeField value={code} readOnly={!editable || staleRecovery !== null} locked={busy} onChange={change} />
			{student && <><Runner code={code} tests={tests} live={editable} check={problem.checker === 'ro26-1a' ? checkGardenerMars : undefined} before={null} after={after} />
				<section className="card card-pad stack"><h2>Мои тесты</h2><p>Тесты остаются только на этой странице.</p>
					{own.length > 0 ? <ol className="messages" aria-label="Мои тесты">{own.map((test, index) => <li key={test.id}><strong>Тест {tests.standard.length + index + 1}</strong><span className="prose">Ввод: <code>{test.input}</code></span><button type="button" aria-label={`Удалить тест ${tests.standard.length + index + 1}`} onClick={() => setOwn(own.filter(item => item !== test))} data-tip="Удалить этот тест.">Удалить</button></li>)}</ol> : <p>Своих тестов пока нет.</p>}
					<form className="stack" onSubmit={event => { event.preventDefault(); setOwn([...own, { id: crypto.randomUUID(), input, createdAt: new Date().toISOString() }]); setInput(''); }}>
						<label>Ввод<textarea value={input} required maxLength={10_000} rows={placeholder.split('\n').length} placeholder={placeholder} onChange={event => setInput(event.target.value)} /></label>
						<button data-tip="Добавить ваш тест на этой странице.">Добавить тест</button>
					</form>
				</section></>}
		</fieldset>
		<section className="card card-pad stack"><h2>Отправки</h2>{submissions.length ? <ol className="messages" aria-label="Отправки">{submissions.map((item, index) => <li key={index} className={item.verdict === 'accepted' ? 'pass' : 'fail'}>{new Date(item.createdAt).toLocaleTimeString('ru-RU')} {verdictText(item)}</li>)}</ol> : <p>Отправок пока нет.</p>}</section>
	</div>;
	return <div className="stack">
		<div className="heading"><div><p className="small"><a href="/leetcode/poleno">Полено</a></p><h1>{problem.letter}. {problem.title}</h1><div className="tags"><span className={`tag ${problem.difficulty}`}>{difficultyLabels[problem.difficulty]}</span>{problem.topics.map(topic => <span className="tag" key={topic}>{topic}</span>)}{solved && <span className="tag good">Решена</span>}</div></div></div>
		<Panes left={left} right={right} />
	</div>;
}
