import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { CircleCheck, CircleDashed, CirclePlay } from 'lucide-react';
import type { Editorial, Figure, HomeworkTask, LearningSetDetails, LearningSetSummary, Page, Problem, QuizDeck, SessionUser, SetTask } from '../shared/leetcode';
import { api, message } from './api';
import { useResource } from './useResource';
import { highlight } from './highlight';
import { AddToHomework, difficultyLabels, homeworkLabels } from './Homework';
import { Tutor } from './Tutor';
import { deckStatus } from './Quiz';
import { LessonFigure } from './LessonFigure';
import { runTests, type RunResult } from './python';
import { markTerms, Terms } from './Terms';
import { go } from './navigate';

export const addProblem = (task: SetTask) => api<Problem>('/problems', { method: 'POST', body: JSON.stringify({ url: task.url, number: task.number ?? null, title: task.title, difficulty: task.difficulty, topics: task.topics, summary: task.note }) });

export function SetProblem({ slug, taskSlug }: { slug: string; taskSlug: string }) {
	const details = useResource<LearningSetDetails>(`/sets/${slug}`), [error, setError] = useState('');
	const task = details.data?.chapters.flatMap(chapter => chapter.tasks).find(task => task.slug === taskSlug);
	useEffect(() => {
		if (!task) return;
		let current = true;
		void addProblem(task).then(problem => { if (current) go(`/leetcode/problems/${problem.id}`, true); }, error => { if (current) setError(message(error)); });
		return () => { current = false; };
	}, [task]);
	const failure = error || details.error || (details.data && !task ? 'Такой задачи в наборе нет.' : '');
	return <p role={failure ? 'alert' : 'status'}>{failure || 'Открываем задачу...'}</p>;
}

export function Sets({ user, slug, chapter }: { user: SessionUser; slug?: string; chapter?: number }) {
	if (!slug) return <SetList />;
	return chapter ? <ChapterPage key={`${slug}/${chapter}`} slug={slug} number={chapter} user={user} /> : <SetOverview key={slug} slug={slug} user={user} />;
}

const pathStates = { done: [CircleCheck, 'Пройдена'], current: [CirclePlay, 'Текущая'], later: [CircleDashed, 'Впереди'] } as const;

// The lectures are one numbered path in the display order. web/style.css draws it as a snake: the rows go left to right and right to left in turn.
// A lecture is finished when all its problems are accepted and all its quizzes are passed. Each chapter has one quiz.
function SetList() {
	const sets = useResource<LearningSetSummary[]>('/sets'), decks = useResource<QuizDeck[]>('/quiz');
	const passed = (slug: string) => decks.data!.filter(deck => deck.chapter.set === slug && deck.best !== null).length;
	const done = sets.data && decks.data ? sets.data.map(s => s.acceptedCount === s.taskCount && passed(s.slug) === s.chapterCount) : [];
	const current = done.indexOf(false);
	return <div className="stack"><div className="heading"><div><h1>Лекции</h1><p>Идите по номерам. Лекция пройдена, когда приняты все её задачи и пройдены все квизы.</p></div></div>
		{(sets.error || decks.error) && <p className="error" role="alert">{sets.error || decks.error}</p>}
		{done.length > 0 && <ol className="path" aria-label="Путь по лекциям">{sets.data!.map((s, i) => {
			const state = done[i] ? 'done' : i === current ? 'current' : 'later', [Icon, label] = pathStates[state], first = s.group !== sets.data![i - 1]?.group;
			return <li className={state} key={s.slug}>
				{i < done.length - 1 && <span className="path-line" aria-hidden="true" />}
				<span className="path-number">{i + 1}</span>
				<article className="card card-pad stack">{first ? <h2>{s.group}</h2> : <p>{s.group}</p>}<h3><a href={`/leetcode/sets/${s.slug}`}>{s.title}</a></h3><p><Terms text={s.summary} /></p><p className="path-status small"><Icon size={14} aria-hidden="true" />{label}</p><div className="row small"><span>{s.taskCount ? `Задач принято ${s.acceptedCount} из ${s.taskCount}` : 'Практика в уроке'}</span><span>Квизов пройдено {passed(s.slug)} из {s.chapterCount}</span></div></article>
			</li>;
		})}</ol>}
	</div>;
}

function SetOverview({ slug, user }: { slug: string; user: SessionUser }) {
	const details = useResource<LearningSetDetails>(`/sets/${slug}`);
	const set = details.data;
	if (!set) return <p role="status">{details.error || 'Открываем набор...'}</p>;
	return <div className="stack"><div className="heading"><div><h1>{set.title}</h1><p><Terms text={set.summary} /></p></div><div className="row">{user.role === 'student' && <Tutor context={{ kind: 'set', id: slug }} title={set.title} />}</div></div>
		{details.error && <p className="error" role="alert">{details.error}</p>}
		<p>Идите по порядку: каждая глава опирается на предыдущую.</p>
		<section className="card">{set.chapters.map(c => <article className="list-row" key={c.number}><span className="small">Глава {c.number}</span><div className="grow"><h2><a href={`/leetcode/sets/${slug}/${c.number}`}>{c.title}</a></h2><p className="small"><Terms text={c.summary} /></p><p className="small">{c.tasks.length ? `Задач принято ${c.tasks.filter(t => t.accepted).length} из ${c.tasks.length}` : 'Практика в уроке'}</p><p className="small">Квиз. {deckStatus(c.quiz)}</p></div><a className="button" href={`/leetcode/sets/${slug}/${c.number}`} data-tip="Открыть урок и задачи этой главы.">Открыть главу</a></article>)}</section>
	</div>;
}

function ChapterPage({ slug, number, user }: { slug: string; number: number; user: SessionUser }) {
	const details = useResource<LearningSetDetails>(`/sets/${slug}`), lesson = useResource<{ html: string; figures: Figure[] }>(`/sets/${slug}/lesson/${number}`);
	const assignments = useResource<Page<HomeworkTask>>(user.role === 'student' ? `/tasks?kind=chapter&setSlug=${slug}&chapter=${number}` : null);
	const [adding, setAdding] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), article = useRef<HTMLElement>(null);
	const task = assignments.data?.items.find(item => item.state !== 'cancelled');
	async function complete() {
		setBusy(true); setError('');
		try { await api(`/tasks/${task!.id}/complete`, { method: 'POST', body: JSON.stringify({ version: task!.version }) }); assignments.reload(); }
		catch (error) { setError(message(error)); } finally { setBusy(false); }
	}
	const set = details.data, chapter = set?.chapters[number - 1], html = set && lesson.data?.html;
	if (!set) return <p role="status">{details.error || 'Открываем набор...'}</p>;
	if (!chapter) return <p role="alert">Такой главы нет. <a href={`/leetcode/sets/${slug}`}>К набору</a></p>;
	return <div className="stack"><div className="heading"><div><h1>Глава {number}. {chapter.title}</h1><p><Terms text={chapter.summary} /></p></div><div className="row">{user.role === 'parent' ? <button onClick={() => setAdding(true)} data-tip="Добавить главу, её квиз и задачи в домашнюю работу.">Добавить главу в домашнюю работу</button> : <Tutor context={{ kind: 'set', id: slug }} title={set.title} lesson={article} />}</div></div>
		{(error || details.error || lesson.error || assignments.error) && <p className="error" role="alert">{error || details.error || lesson.error || assignments.error}</p>}
		{notice && <p role="status">{notice}</p>}
		{task && <div className="row"><a href={`/leetcode/homework/${task.homeworkId}`}>{task.homeworkTitle}</a>{task.state === 'completed' ? <span className="tag good">Глава прочитана</span> : <button disabled={busy} onClick={complete} data-tip="Отметить чтение главы в домашней работе.">Прочитал главу</button>}</div>}
		{chapter.prerequisites.length > 0 && <section className="card card-pad stack" aria-label="Перед этой главой"><p>Перед этой главой:</p><ul>{chapter.prerequisites.map(c => <li key={`${c.set}/${c.number}`}><a href={`/leetcode/sets/${c.set}/${c.number}`}>Глава {c.number}. {c.title}</a> <small>{c.setTitle}</small></li>)}</ul></section>}
		<Lesson html={html ?? ''} figures={lesson.data?.figures} ref={article} />
		{chapter.tasks.length > 0 && <section className="card"><header className="card-head"><h2>Задачи</h2></header>{chapter.tasks.map(t => <article className="list-row" key={t.slug}><a className="small" href={t.url} target="_blank" rel="noopener noreferrer">{t.label} ↗</a><div className="grow"><h3><a href={t.problemId ? `/leetcode/problems/${t.problemId}` : `/leetcode/sets/${slug}/problems/${t.slug}`}>{t.title}</a></h3><p className="small">{t.note}</p></div><span className={`tag ${t.difficulty}`}>{difficultyLabels[t.difficulty]}</span>{t.accepted && <span className="tag good">Принято</span>}{t.activeTask && <a className="tag" href={`/leetcode/problems/${t.problemId}`}>{homeworkLabels[t.activeTask.state]}</a>}</article>)}</section>}
		<section className="card card-pad stack"><h2>Квиз главы</h2><p>{deckStatus(chapter.quiz)}</p><div className="row"><a className="button" href={`/leetcode/quiz/${chapter.quiz.slug}`} data-tip="Открыть карточки квиза по этой главе.">Пройти квиз</a></div></section>
		<section className="card card-pad stack"><h2>Где узнать больше</h2><ul>{chapter.links.map(link => <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer">{link.title}</a> <small>{link.source}</small></li>)}</ul></section>
		<nav className="row" aria-label="Главы">{number > 1 && <a className="button" href={`/leetcode/sets/${slug}/${number - 1}`} data-tip="Перейти к предыдущей главе.">Предыдущая глава</a>}<a className="button" href={`/leetcode/sets/${slug}`} data-tip="Вернуться к списку глав набора.">К набору</a>{number < set.chapters.length && <a className="button" href={`/leetcode/sets/${slug}/${number + 1}`} data-tip="Перейти к следующей главе.">Следующая глава</a>}</nav>
		{adding && <AddToHomework kind="chapter" setSlug={slug} chapter={number} title={`Глава ${number}. ${chapter.title}`} close={() => setAdding(false)} added={message => { setAdding(false); setNotice(message); details.reload(); }} />}
	</div>;
}

// The lesson HTML is repository content: backend/internal/sets/<set>/chapter<N>.html. Each figure draws into its placeholder <figure data-figure="id">.
// Each Python sample without the class no-run gets a run button and an output inside its <pre>. The first use of each glossary word gets its tip. KaTeX renders the formulas \( \) and \[ \].
export function Lesson({ html, figures, ref }: { html: string; figures?: Figure[]; ref: RefObject<HTMLElement | null> }) {
	const [slots, setSlots] = useState<[Figure, Element][]>([]), [samples, setSamples] = useState<[string, Element][]>([]), [exercises, setExercises] = useState<HTMLElement[]>([]);
	useEffect(() => {
		const root = ref.current!;
		let current = true;
		for (const code of root.querySelectorAll('pre code')) code.innerHTML = highlight(/\blanguage-(\S+)/.exec(code.className)?.[1] ?? 'python', code.textContent ?? '').html;
		const finish = () => {
			if (!current) return;
			markTerms(root);
			setSlots((figures ?? []).flatMap(figure => { const slot = root.querySelector(`figure[data-figure="${figure.id}"]`); return slot ? [[figure, slot] as [Figure, Element]] : []; }));
			setSamples([...root.querySelectorAll('pre:not(.no-run) > code.language-python')].map(code => [code.textContent ?? '', code.parentElement!]));
			setExercises([...root.querySelectorAll<HTMLElement>('[data-exercise]')]);
		};
		// The math renders first, so markTerms can skip it. React draws the figures and the samples after the render, so the math pass does not touch their text.
		if (/\\[([]/.test(html)) void import('/leetcode/assets/math.js').then(math => { if (current) return math.renderMath(root); }).catch(() => {}).finally(finish);
		else finish();
		return () => { current = false; };
	}, [html, figures]);
	return <><article className="lesson" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />{slots.map(([figure, slot]) => createPortal(<LessonFigure figure={figure} />, slot, figure.id))}{samples.map(([code, pre], index) => createPortal(<Sample code={code} />, pre, `sample-${index}`))}{exercises.map(slot => createPortal(<Exercise data={slot.dataset} />, slot, slot.dataset.exercise))}</>;
}

// The Editorial renders only after the press, so a closed panel adds no article.lesson and no term tips to the page.
export function EditorialPanel({ editorial }: { editorial: Editorial }) {
	const [open, setOpen] = useState(false), root = useRef<HTMLElement>(null);
	return <section className="stack">
		<div className="row"><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} data-tip={open ? 'Скрыть решения задачи.' : 'Показать решения задачи с объяснением.'}>{open ? 'Скрыть разбор' : 'Показать разбор'}</button></div>
		{open && <><h2>Разбор</h2><Lesson html={editorial.html} figures={editorial.figures} ref={root} /></>}
	</section>;
}

function Exercise({ data }: { data: DOMStringMap }) {
	const [typed, setTyped] = useState(''), [correct, setCorrect] = useState<boolean | null>(null), feedback = useId();
	const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, '').replaceAll('о', 'o').replaceAll('²', '^2');
	return <form className="stack" onSubmit={event => { event.preventDefault(); if (typed.trim()) setCorrect(normalize(typed) === normalize(data.answer!)); }}>
		<label>{data.question}<input value={typed} onChange={event => { setTyped(event.target.value); setCorrect(null); }} required maxLength={200} autoComplete="off" spellCheck={false} aria-describedby={feedback} aria-invalid={correct === false || undefined} /></label>
		<div className="row"><button type="submit" disabled={!typed.trim()} data-tip="Проверить ответ. После ошибки можно попробовать ещё раз.">Проверить</button></div>
		<p id={feedback} role="status">{correct !== null && (correct ? `Верно. ${data.explanation}` : `Пока неверно. ${data.hint}`)}</p>
	</form>;
}

// A sample runs as a stdio program with no input. The run is not saved.
// The tip of the button shows below it, so the output is above the button. The old output stays until the new one comes, so the button does not jump.
// The output is a live region before the first run, so a screen reader reads the first result too.
function Sample({ code }: { code: string }) {
	const [busy, setBusy] = useState(false), [result, setResult] = useState<Pick<RunResult, 'output' | 'error'> | null>(null);
	async function run() {
		setBusy(true);
		try { await runTests(code, { mode: 'stdio' }, [{ input: '', expected: null }], setResult); } catch (error) { setResult({ output: '', error: { message: message(error), line: null } }); } finally { setBusy(false); }
	}
	return <span className="sample">
		<output>{result && <>{result.output}{result.error ? <span className="error">{result.error.line ? `Строка ${result.error.line}: ` : ''}{result.error.message}</span> : !result.output && 'Программа ничего не напечатала.'}</>}</output>
		<button type="button" disabled={busy} onClick={() => void run()} data-tip="Выполнить этот код в браузере и показать, что он печатает.">{busy ? 'Запускаем…' : 'Запустить'}</button>
	</span>;
}
