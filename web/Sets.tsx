import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, CircleDashed, CirclePlay } from 'lucide-react';
import { useNavigate } from 'react-router';
import { GLOSSARY_MARKED_COMMENT } from '../shared/glossary-matcher';
import {
	chapterHref,
	type Editorial,
	type Figure,
	type LearningSetDetails,
	type LearningSetSummary,
	type QuizDeck,
	type SessionUser,
} from '../shared/leetcode';
import { AlgoDiagram } from './AlgoDiagram';
import { message } from './api';
import { highlight } from './highlight';
import { addProblem, lectureProgress } from './lectures';
import { difficultyLabels } from './Problems';
import { runTests, type RunResult } from './python';
import { queryKeys, quizQueries, setQueries } from './query';
import { pickQueryError, QueryErrorBanner, QueryLoading } from './QueryBanner';
import { deckStatus } from './Quiz';
import { markTerms, Terms } from './Terms';
import { previewText } from './text';
import { Tutor } from './Tutor';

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

type TrackSetDetails<TChapter extends LearningSetDetails['chapters'][number]> = Omit<LearningSetDetails, 'chapters'> & {
	chapters: TChapter[];
};

export function TrackProblem({
	taskSlug,
	details,
	invalidateKey,
}: {
	taskSlug: string;
	details: { data?: LearningSetDetails | undefined; error: unknown };
	invalidateKey: readonly unknown[];
}) {
	const qc = useQueryClient();
	const navigate = useNavigate();
	const [error, setError] = useState<unknown>(null);
	const task = details.data?.chapters.flatMap(chapter => chapter.tasks).find(item => item.slug === taskSlug);

	useEffect(() => {
		if (!task) return;
		let current = true;
		void addProblem(task).then(
			problem => {
				if (!current) return;
				void qc.invalidateQueries({ queryKey: queryKeys.problems.lists });
				void qc.invalidateQueries({ queryKey: invalidateKey });
				void navigate(`/leetcode/problems/${problem.id}`, { replace: true });
			},
			err => {
				if (current) setError(err);
			},
		);
		return () => {
			current = false;
		};
	}, [task, navigate, qc, invalidateKey]);

	const activeError = pickQueryError(error, details.error);
	if (activeError) return <QueryErrorBanner error={activeError} />;
	if (details.data && !task) return <p role="alert">Такой задачи в наборе нет.</p>;
	return <p role="status">Открываем задачу...</p>;
}

export function SetProblem({ slug, taskSlug }: { slug: string; taskSlug: string }) {
	const details = useQuery(setQueries.detail(slug));
	return <TrackProblem taskSlug={taskSlug} details={details} invalidateKey={queryKeys.sets.detail(slug)} />;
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

export function LecturePath({
	sets,
	decks,
	basePath,
	ariaLabel,
}: {
	sets: LearningSetSummary[] | null;
	decks: QuizDeck[] | null;
	basePath: string;
	ariaLabel: string;
}) {
	const { passed, done, current } = lectureProgress(sets, decks);
	if (done.length === 0 || !sets) return null;
	return (
		<ol className="path" aria-label={ariaLabel}>
			{sets.map((s, i) => {
				const state = done[i] ? 'done' : i === current ? 'current' : 'later';
				const [Icon, label] = pathStates[state];
				const first = s.group !== sets[i - 1]?.group;
				return (
					<li className={state} key={s.slug}>
						{i < done.length - 1 && <span className="path-line" aria-hidden="true" />}
						<span className="path-number">{i + 1}</span>
						<article className="card card-pad stack">
							{first ? <h2>{s.group}</h2> : <p>{s.group}</p>}
							<h3>
								<a href={`${basePath}/${s.slug}`}>{s.title}</a>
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
	);
}

function SetList() {
	const sets = useQuery(setQueries.all());
	const decks = useQuery(quizQueries.all());
	const err = pickQueryError(sets.error, decks.error);

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>Лекции</h1>
					<p>Иди по номерам. Лекция пройдена, когда приняты все её задачи и пройдены все квизы.</p>
				</div>
			</div>
			<QueryErrorBanner error={err} />
			<LecturePath sets={sets.data ?? null} decks={decks.data ?? null} basePath="/leetcode/sets" ariaLabel="Путь по лекциям" />
		</div>
	);
}

export function TrackOverview<TChapter extends LearningSetDetails['chapters'][number]>({
	slug,
	user,
	basePath,
	set,
	error,
	subNav,
	renderChapterExtra,
}: {
	slug: string;
	user: SessionUser;
	basePath: string;
	set: TrackSetDetails<TChapter> | undefined;
	error: unknown;
	subNav?: ReactNode | undefined;
	renderChapterExtra?: ((chapter: TChapter) => ReactNode) | undefined;
}) {
	if (!set) {
		return (
			<div className="stack">
				{subNav}
				<QueryLoading error={error} loadingText="Открываем набор..." />
			</div>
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
			{subNav}
			<QueryErrorBanner error={error} />
			<p>Иди по порядку: каждая глава опирается на предыдущую.</p>
			<section className="card">
				{set.chapters.map(c => (
					<article className="list-row" key={c.number}>
						<span className="small">Глава {c.number}</span>
						<div className="grow">
							<h2>
								<a href={`${basePath}/${slug}/${c.number}`}>{c.title}</a>
							</h2>
							<p className="small">
								<Terms text={c.summary} />
							</p>
							<p className="small">
								{c.tasks.length
									? `Задач принято ${c.tasks.filter(t => t.accepted).length} из ${c.tasks.length}`
									: 'Практика в уроке'}
							</p>
							{renderChapterExtra?.(c)}
							<p className="small">Квиз. {deckStatus(c.quiz)}</p>
						</div>
						<a
							className="button"
							href={`${basePath}/${slug}/${c.number}`}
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

function SetOverview({ slug, user }: { slug: string; user: SessionUser }) {
	const details = useQuery(setQueries.detail(slug));
	return <TrackOverview slug={slug} user={user} basePath="/leetcode/sets" set={details.data} error={details.error} />;
}

export function TrackChapterPage<TChapter extends LearningSetDetails['chapters'][number]>({
	slug,
	number,
	user,
	basePath,
	set,
	detailsError,
	lesson,
	lessonError,
	subNav,
	renderExtraSections,
}: {
	slug: string;
	number: number;
	user: SessionUser;
	basePath: string;
	set: TrackSetDetails<TChapter> | undefined;
	detailsError: unknown;
	lesson: { html: string; figures: Figure[] } | undefined;
	lessonError: unknown;
	subNav?: ReactNode | undefined;
	renderExtraSections?: ((chapter: TChapter) => ReactNode) | undefined;
}) {
	const article = useRef<HTMLElement>(null);
	const chapter = set?.chapters.find(c => c.number === number);

	if (!set) {
		return (
			<div className="stack">
				{subNav}
				<QueryLoading error={detailsError} loadingText="Открываем набор..." />
			</div>
		);
	}
	if (!chapter) {
		return (
			<div className="stack">
				{subNav}
				<p role="alert">
					Такой главы нет. <a href={`${basePath}/${slug}`}>К набору</a>
				</p>
			</div>
		);
	}
	const chapterError = pickQueryError(detailsError, lessonError);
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
			{subNav}
			<QueryErrorBanner error={chapterError} />
			{chapter.prerequisites.length > 0 && (
				<section className="card card-pad stack" aria-label="Перед этой главой">
					<p>Перед этой главой:</p>
					<ul>
						{chapter.prerequisites.map(c => (
							<li key={`${c.set}/${c.number}`}>
								<a href={chapterHref(c)}>
									Глава {c.number}. {c.title}
								</a>{' '}
								<small>{c.setTitle}</small>
							</li>
						))}
					</ul>
				</section>
			)}
			{lesson && <Lesson html={lesson.html} figures={lesson.figures} ref={article} />}
			{chapter.tasks.length > 0 && (
				<section className="card">
					<header className="card-head">
						<h2>Задачи</h2>
					</header>
					{chapter.tasks.map(t => (
						<article className="list-row" key={t.slug}>
							{t.url !== null ? (
								<a className="small" href={t.url} target="_blank" rel="noopener noreferrer">
									{t.label} ↗
								</a>
							) : (
								<span className="small">{t.label}</span>
							)}
							<div className="grow">
								<h3>
									<a href={t.problemId ? `/leetcode/problems/${t.problemId}` : `${basePath}/${slug}/problems/${t.slug}`}>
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
			{renderExtraSections?.(chapter)}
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
					<a className="button" href={`${basePath}/${slug}/${number - 1}`} data-tip="Перейти к предыдущей главе.">
						Предыдущая глава
					</a>
				)}
				<a className="button" href={`${basePath}/${slug}`} data-tip="Вернуться к списку глав набора.">
					К набору
				</a>
				{number < set.chapters.length && (
					<a className="button" href={`${basePath}/${slug}/${number + 1}`} data-tip="Перейти к следующей главе.">
						Следующая глава
					</a>
				)}
			</nav>
		</div>
	);
}

function ChapterPage({ slug, number, user }: { slug: string; number: number; user: SessionUser }) {
	const details = useQuery(setQueries.detail(slug));
	const lesson = useQuery(setQueries.lesson(slug, number));
	return (
		<TrackChapterPage
			slug={slug}
			number={number}
			user={user}
			basePath="/leetcode/sets"
			set={details.data}
			detailsError={details.error}
			lesson={lesson.data}
			lessonError={lesson.error}
		/>
	);
}

// Renders pre-compiled repository HTML with Lezer highlighting, lazy KaTeX formulas, AlgoDiagram portals, runnable samples, and exercises.
export function Lesson({
	html,
	figures,
	ref,
}: {
	html: string;
	figures?: Figure[] | undefined;
	ref: RefObject<HTMLElement | null>;
}) {
	const [portals, setPortals] = useState<{
		html: string;
		slots: [Figure, Element][];
		samples: [string, Element][];
		exercises: HTMLElement[];
	}>({ html: '', slots: [], samples: [], exercises: [] });

	useEffect(() => {
		const root = ref.current;
		if (!root) return;
		let current = true;
		const premarked = html.includes(GLOSSARY_MARKED_COMMENT);
		for (const code of root.querySelectorAll('pre code')) {
			code.innerHTML = highlight(codeLanguage(code.className), code.textContent ?? '').html;
		}
		const finish = () => {
			if (!current) return;
			if (!premarked) markTerms(root);
			const nextSlots = (figures ?? []).flatMap(figure => {
				const slot = root.querySelector(`figure[data-figure="${figure.id}"]`);
				return slot ? [[figure, slot] as [Figure, Element]] : [];
			});
			const nextSamples = [...root.querySelectorAll('pre:not(.no-run) > code.language-python')].flatMap(code =>
				code.parentElement ? [[code.textContent ?? '', code.parentElement] as [string, Element]] : [],
			);
			const nextExercises = [...root.querySelectorAll<HTMLElement>('[data-exercise]')];
			setPortals({ html, slots: nextSlots, samples: nextSamples, exercises: nextExercises });
		};
		if (html.includes('\\(') || html.includes('\\[')) {
			async function loadMath() {
				if (!root) return;
				try {
					const math = await import('./math');
					if (current) await math.renderMath(root);
				} catch {
					/* Keep fallback text if KaTeX fails to load. */
				}
				finish();
			}
			void loadMath();
		} else {
			finish();
		}
		return () => {
			current = false;
		};
	}, [html, figures, ref]);

	const active = portals.html === html ? portals : null;

	return (
		<>
			<article className="lesson" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
			{active?.slots.map(([figure, slot]) => createPortal(<AlgoDiagram kind="lesson" figure={figure} />, slot, figure.id))}
			{active?.samples.map(([code, pre], index) => createPortal(<Sample code={code} />, pre, `sample-${index}`))}
			{active?.exercises.map(slot => createPortal(<Exercise data={slot.dataset} />, slot, slot.dataset.exercise))}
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
				if (typed.trim()) setCorrect(normalizeAnswer(typed) === normalizeAnswer(data.answer ?? ''));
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
