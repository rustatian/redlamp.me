import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, CircleDashed, CirclePlay } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { Editorial, Figure, LearningSetDetails, LearningSetSummary, QuizDeck, SessionUser } from '../shared/leetcode';
import { AlgoDiagram } from './AlgoDiagram';
import { api, message } from './api';
import { highlight } from './highlight';
import { addProblem, lectureProgress } from './lectures';
import { difficultyLabels } from './Problems';
import { runTests, type RunResult } from './python';
import { isUnauthorized, loginHref, queryKeys } from './query';
import { deckStatus } from './Quiz';
import { markTerms, Terms } from './Terms';
import { previewText } from './text';
import { Tutor } from './Tutor';

export { addProblem };

const GLOSSARY_MARKED_COMMENT = '<!--glossary-marked-->';

function codeLanguage(className: string): string {
	for (const token of className.split(' ')) {
		if (token.startsWith('language-') && token.length > 'language-'.length) {
			return token.slice('language-'.length);
		}
	}
	return 'python';
}

function normalizeAnswer(value: string): string {
	let out = '';
	for (const ch of value.toLowerCase()) {
		if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\u00a0') continue;
		if (ch === 'о') out += 'o';
		else if (ch === '²') out += '^2';
		else out += ch;
	}
	return out;
}

export function SetProblem({ slug, taskSlug }: { slug: string; taskSlug: string }) {
	const qc = useQueryClient();
	const navigate = useNavigate();
	const details = useQuery({
		queryKey: queryKeys.sets.detail(slug),
		queryFn: ({ signal }) => api<LearningSetDetails>(`/sets/${slug}`, { signal }),
	});
	const [error, setError] = useState('');
	const task = details.data?.chapters.flatMap(chapter => chapter.tasks).find(item => item.slug === taskSlug);

	useEffect(() => {
		if (!task) return;
		let current = true;
		void addProblem(task).then(
			problem => {
				if (!current) return;
				void qc.invalidateQueries({ queryKey: queryKeys.problems.all });
				void qc.invalidateQueries({ queryKey: queryKeys.sets.detail(slug) });
				void navigate(`/leetcode/problems/${problem.id}`, { replace: true });
				window.scrollTo(0, 0);
			},
			err => {
				if (current) setError(message(err));
			},
		);
		return () => {
			current = false;
		};
	}, [task, navigate, qc, slug]);

	const failure =
		error ||
		(details.error ? message(details.error) : '') ||
		(details.data && !task ? 'Такой задачи в наборе нет.' : '');
	return (
		<p role={failure ? 'alert' : 'status'}>
			{failure || 'Открываем задачу...'}
			{isUnauthorized(details.error) && (
				<>
					{' '}
					<a href={loginHref()}>Войти снова</a>
				</>
			)}
		</p>
	);
}

export function Sets({ user, slug, chapter }: { user: SessionUser; slug?: string; chapter?: number }) {
	if (!slug) return <SetList />;
	return chapter ? (
		<ChapterPage key={`${slug}/${chapter}`} slug={slug} number={chapter} user={user} />
	) : (
		<SetOverview key={slug} slug={slug} user={user} />
	);
}

const pathStates = {
	done: [CircleCheck, 'Пройдена'],
	current: [CirclePlay, 'Текущая'],
	later: [CircleDashed, 'Впереди'],
} as const;

function SetList() {
	const sets = useQuery({
		queryKey: queryKeys.sets.all,
		queryFn: ({ signal }) => api<LearningSetSummary[]>('/sets', { signal }),
	});
	const decks = useQuery({
		queryKey: queryKeys.quiz.all,
		queryFn: ({ signal }) => api<QuizDeck[]>('/quiz', { signal }),
	});
	const { passed, done, current } = lectureProgress(sets.data ?? null, decks.data ?? null);
	const err = sets.error ?? decks.error;

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>Лекции</h1>
					<p>Иди по номерам. Лекция пройдена, когда приняты все её задачи и пройдены все квизы.</p>
				</div>
			</div>
			{err && (
				<p className="error" role="alert">
					{message(err)}
					{isUnauthorized(err) && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			)}
			{done.length > 0 && (
				<ol className="path" aria-label="Путь по лекциям">
					{sets.data!.map((s, i) => {
						const state = done[i] ? 'done' : i === current ? 'current' : 'later';
						const [Icon, label] = pathStates[state];
						const first = s.group !== sets.data![i - 1]?.group;
						return (
							<li className={state} key={s.slug}>
								{i < done.length - 1 && <span className="path-line" aria-hidden="true" />}
								<span className="path-number">{i + 1}</span>
								<article className="card card-pad stack">
									{first ? <h2>{s.group}</h2> : <p>{s.group}</p>}
									<h3>
										<a href={`/leetcode/sets/${s.slug}`}>{s.title}</a>
									</h3>
									<p>
										<Terms text={s.summary} />
									</p>
									<p className="path-status small">
										<Icon size={14} aria-hidden="true" />
										{label}
									</p>
									<div className="row small">
										<span>
											{s.taskCount ? `Задач принято ${s.acceptedCount} из ${s.taskCount}` : 'Практика в уроке'}
										</span>
										<span>
											Квизов пройдено {passed.get(s.slug) ?? 0} из {s.chapterCount}
										</span>
									</div>
								</article>
							</li>
						);
					})}
				</ol>
			)}
		</div>
	);
}

function SetOverview({ slug, user }: { slug: string; user: SessionUser }) {
	const details = useQuery({
		queryKey: queryKeys.sets.detail(slug),
		queryFn: ({ signal }) => api<LearningSetDetails>(`/sets/${slug}`, { signal }),
	});
	const set = details.data;
	if (!set) {
		return (
			<p role="status">
				{details.error ? message(details.error) : 'Открываем набор...'}
				{isUnauthorized(details.error) && (
					<>
						{' '}
						<a href={loginHref()}>Войти снова</a>
					</>
				)}
			</p>
		);
	}
	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>{set.title}</h1>
					<p>
						<Terms text={set.summary} />
					</p>
				</div>
				<div className="row">{user.role === 'student' && <Tutor context={{ kind: 'set', id: slug }} title={set.title} />}</div>
			</div>
			{details.error && (
				<p className="error" role="alert">
					{message(details.error)}
					{isUnauthorized(details.error) && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			)}
			<p>Иди по порядку: каждая глава опирается на предыдущую.</p>
			<section className="card">
				{set.chapters.map(c => (
					<article className="list-row" key={c.number}>
						<span className="small">Глава {c.number}</span>
						<div className="grow">
							<h2>
								<a href={`/leetcode/sets/${slug}/${c.number}`}>{c.title}</a>
							</h2>
							<p className="small">
								<Terms text={c.summary} />
							</p>
							<p className="small">
								{c.tasks.length
									? `Задач принято ${c.tasks.filter(t => t.accepted).length} из ${c.tasks.length}`
									: 'Практика в уроке'}
							</p>
							<p className="small">Квиз. {deckStatus(c.quiz)}</p>
						</div>
						<a
							className="button"
							href={`/leetcode/sets/${slug}/${c.number}`}
							data-tip="Открыть урок и задачи этой главы."
						>
							Открыть главу
						</a>
					</article>
				))}
			</section>
		</div>
	);
}

function ChapterPage({ slug, number, user }: { slug: string; number: number; user: SessionUser }) {
	const details = useQuery({
		queryKey: queryKeys.sets.detail(slug),
		queryFn: ({ signal }) => api<LearningSetDetails>(`/sets/${slug}`, { signal }),
	});
	const lesson = useQuery({
		queryKey: queryKeys.sets.lesson(slug, number),
		queryFn: ({ signal }) => api<{ html: string; figures: Figure[] }>(`/sets/${slug}/lesson/${number}`, { signal }),
	});
	const article = useRef<HTMLElement>(null);
	const set = details.data;
	const chapter = set?.chapters[number - 1];
	const html = set && lesson.data?.html;

	if (!set) {
		return (
			<p role="status">
				{details.error ? message(details.error) : 'Открываем набор...'}
				{isUnauthorized(details.error) && (
					<>
						{' '}
						<a href={loginHref()}>Войти снова</a>
					</>
				)}
			</p>
		);
	}
	if (!chapter) {
		return (
			<p role="alert">
				Такой главы нет. <a href={`/leetcode/sets/${slug}`}>К набору</a>
			</p>
		);
	}
	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>
						Глава {number}. {chapter.title}
					</h1>
					<p>
						<Terms text={chapter.summary} />
					</p>
				</div>
				{user.role === 'student' && (
					<div className="row">
						<Tutor context={{ kind: 'set', id: slug }} title={set.title} lesson={article} />
					</div>
				)}
			</div>
			{(details.error || lesson.error) && (
				<p className="error" role="alert">
					{message(details.error ?? lesson.error)}
					{(isUnauthorized(details.error) || isUnauthorized(lesson.error)) && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			)}
			{chapter.prerequisites.length > 0 && (
				<section className="card card-pad stack" aria-label="Перед этой главой">
					<p>Перед этой главой:</p>
					<ul>
						{chapter.prerequisites.map(c => (
							<li key={`${c.set}/${c.number}`}>
								<a href={`/leetcode/sets/${c.set}/${c.number}`}>
									Глава {c.number}. {c.title}
								</a>{' '}
								<small>{c.setTitle}</small>
							</li>
						))}
					</ul>
				</section>
			)}
			<Lesson html={html ?? ''} figures={lesson.data?.figures} ref={article} />
			{chapter.tasks.length > 0 && (
				<section className="card">
					<header className="card-head">
						<h2>Задачи</h2>
					</header>
					{chapter.tasks.map(t => (
						<article className="list-row" key={t.slug}>
							<a className="small" href={t.url} target="_blank" rel="noopener noreferrer">
								{t.label} ↗
							</a>
							<div className="grow">
								<h3>
									<a href={t.problemId ? `/leetcode/problems/${t.problemId}` : `/leetcode/sets/${slug}/problems/${t.slug}`}>
										{t.title}
									</a>
								</h3>
								<p className="small">{t.note}</p>
							</div>
							<span className={`tag ${t.difficulty}`}>{difficultyLabels[t.difficulty]}</span>
							{t.accepted && <span className="tag good">Принято</span>}
						</article>
					))}
				</section>
			)}
			<section className="card card-pad stack">
				<h2>Квиз главы</h2>
				<p>{deckStatus(chapter.quiz)}</p>
				<div className="row">
					<a
						className="button"
						href={`/leetcode/quiz/${chapter.quiz.slug}`}
						data-tip="Открыть карточки квиза по этой главе."
					>
						Пройти квиз
					</a>
				</div>
			</section>
			<section className="card card-pad stack">
				<h2>Где узнать больше</h2>
				<ul>
					{chapter.links.map(link => (
						<li key={link.url}>
							<a href={link.url} target="_blank" rel="noopener noreferrer">
								{link.title}
							</a>{' '}
							<small>{link.source}</small>
						</li>
					))}
				</ul>
			</section>
			<nav className="row" aria-label="Главы">
				{number > 1 && (
					<a className="button" href={`/leetcode/sets/${slug}/${number - 1}`} data-tip="Перейти к предыдущей главе.">
						Предыдущая глава
					</a>
				)}
				<a className="button" href={`/leetcode/sets/${slug}`} data-tip="Вернуться к списку глав набора.">
					К набору
				</a>
				{number < set.chapters.length && (
					<a className="button" href={`/leetcode/sets/${slug}/${number + 1}`} data-tip="Перейти к следующей главе.">
						Следующая глава
					</a>
				)}
			</nav>
		</div>
	);
}

// Renders pre-compiled repository HTML with Lezer highlighting, lazy KaTeX formulas, AlgoDiagram portals, runnable samples, and exercises.
export function Lesson({ html, figures, ref }: { html: string; figures?: Figure[]; ref: RefObject<HTMLElement | null> }) {
	const [slots, setSlots] = useState<[Figure, Element][]>([]);
	const [samples, setSamples] = useState<[string, Element][]>([]);
	const [exercises, setExercises] = useState<HTMLElement[]>([]);

	useEffect(() => {
		const root = ref.current!;
		let current = true;
		const premarked = html.includes(GLOSSARY_MARKED_COMMENT);
		for (const code of root.querySelectorAll('pre code')) {
			code.innerHTML = highlight(codeLanguage(code.className), code.textContent ?? '').html;
		}
		const finish = () => {
			if (!current) return;
			if (!premarked) markTerms(root);
			setSlots(
				(figures ?? []).flatMap(figure => {
					const slot = root.querySelector(`figure[data-figure="${figure.id}"]`);
					return slot ? [[figure, slot] as [Figure, Element]] : [];
				}),
			);
			setSamples(
				[...root.querySelectorAll('pre:not(.no-run) > code.language-python')].map(code => [
					code.textContent ?? '',
					code.parentElement!,
				]),
			);
			setExercises([...root.querySelectorAll<HTMLElement>('[data-exercise]')]);
		};
		if (html.includes('\\(') || html.includes('\\[')) {
			void import('./math')
				.then(math => {
					if (current) return math.renderMath(root);
				})
				.catch(() => {})
				.finally(finish);
		} else {
			finish();
		}
		return () => {
			current = false;
		};
	}, [html, figures]);

	return (
		<>
			<article className="lesson" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
			{slots.map(([figure, slot]) => createPortal(<AlgoDiagram kind="lesson" figure={figure} />, slot, figure.id))}
			{samples.map(([code, pre], index) => createPortal(<Sample code={code} />, pre, `sample-${index}`))}
			{exercises.map(slot => createPortal(<Exercise data={slot.dataset} />, slot, slot.dataset.exercise))}
		</>
	);
}

// The Editorial renders only after clicking so a closed panel adds no article.lesson or glossary tips to the page.
export function EditorialPanel({ editorial }: { editorial: Editorial }) {
	const [open, setOpen] = useState(false);
	const root = useRef<HTMLElement>(null);
	return (
		<section className="stack">
			<div className="row">
				<button
					type="button"
					aria-expanded={open}
					onClick={() => setOpen(!open)}
					data-tip={open ? 'Скрыть решения задачи.' : 'Показать решения задачи с объяснением.'}
				>
					{open ? 'Скрыть разбор' : 'Показать разбор'}
				</button>
			</div>
			{open && (
				<>
					<h2>Разбор</h2>
					<Lesson html={editorial.html} figures={editorial.figures} ref={root} />
				</>
			)}
		</section>
	);
}

function Exercise({ data }: { data: DOMStringMap }) {
	const [typed, setTyped] = useState('');
	const [correct, setCorrect] = useState<boolean | null>(null);
	const feedback = useId();
	return (
		<form
			className="stack"
			onSubmit={event => {
				event.preventDefault();
				if (typed.trim()) setCorrect(normalizeAnswer(typed) === normalizeAnswer(data.answer!));
			}}
		>
			<label>
				{data.question}
				<input
					value={typed}
					onChange={event => {
						setTyped(event.target.value);
						setCorrect(null);
					}}
					required
					maxLength={200}
					autoComplete="off"
					spellCheck={false}
					aria-describedby={feedback}
					aria-invalid={correct === false || undefined}
				/>
			</label>
			<div className="row">
				<button
					type="submit"
					disabled={!typed.trim()}
					data-tip="Проверить ответ. После ошибки можно попробовать ещё раз."
				>
					Проверить
				</button>
			</div>
			<p id={feedback} role="status">
				{correct !== null && (correct ? `Верно. ${data.explanation}` : `Пока неверно. ${data.hint}`)}
			</p>
		</form>
	);
}

function Sample({ code }: { code: string }) {
	const [busy, setBusy] = useState(false);
	const [result, setResult] = useState<Pick<RunResult, 'output' | 'error'> | null>(null);
	const activeRun = useRef<AbortController | null>(null);
	useEffect(() => () => activeRun.current?.abort(), []);

	async function run() {
		activeRun.current?.abort();
		const controller = new AbortController();
		activeRun.current = controller;
		setBusy(true);
		try {
			await runTests(
				code,
				{ mode: 'stdio' },
				[{ input: '', expected: null }],
				value => {
					if (!controller.signal.aborted) setResult(value);
				},
				2,
				controller.signal,
			);
		} catch (err) {
			if (!controller.signal.aborted) setResult({ output: '', error: { message: message(err), line: null } });
		} finally {
			if (!controller.signal.aborted) setBusy(false);
		}
	}

	return (
		<span className="sample">
			<output>
				{result && (
					<>
						{previewText(result.output)}
						{result.error ? (
							<span className="error">
								{result.error.line ? `Строка ${result.error.line}: ` : ''}
								{result.error.message}
							</span>
						) : (
							!result.output && 'Программа ничего не напечатала.'
						)}
					</>
				)}
			</output>
			<button
				type="button"
				disabled={busy}
				onClick={() => void run()}
				data-tip="Выполнить этот код и показать, что он печатает."
			>
				{busy ? 'Запускаем…' : 'Запустить'}
			</button>
		</span>
	);
}
