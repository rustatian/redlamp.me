import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, CircleDashed, CirclePlay } from 'lucide-react';
import { useNavigate } from 'react-router';
import { chapterHref, type SessionUser } from '../shared/leetcode';
import { addProblem, lectureProgress } from './lectures';
import { PolenoNav } from './Poleno';
import { contestDifficultyLabels, difficultyLabels } from './Problems';
import { queryKeys, topkaQueries } from './query';
import { pickQueryError, QueryErrorBanner, QueryLoading } from './QueryBanner';
import { deckStatus } from './Quiz';
import { Lesson } from './Sets';
import { Terms } from './Terms';
import { Tutor } from './Tutor';

const pathStates = {
	done: [CircleCheck, 'Пройдена'],
	current: [CirclePlay, 'Текущая'],
	later: [CircleDashed, 'Впереди'],
} as const;

export function TopkaProblem({ slug, taskSlug }: { slug: string; taskSlug: string }) {
	const qc = useQueryClient();
	const navigate = useNavigate();
	const details = useQuery(topkaQueries.detail(slug));
	const [error, setError] = useState<unknown>(null);
	const task = details.data?.chapters.flatMap(chapter => chapter.tasks).find(item => item.slug === taskSlug);

	useEffect(() => {
		if (!task) return;
		let current = true;
		void addProblem(task).then(
			problem => {
				if (!current) return;
				void qc.invalidateQueries({ queryKey: queryKeys.problems.lists });
				void qc.invalidateQueries({ queryKey: queryKeys.topka.all });
				void qc.invalidateQueries({ queryKey: queryKeys.topka.detail(slug) });
				void navigate(`/leetcode/problems/${problem.id}`, { replace: true });
			},
			err => {
				if (current) setError(err);
			},
		);
		return () => {
			current = false;
		};
	}, [task, navigate, qc, slug]);

	const activeError = pickQueryError(error, details.error);
	if (activeError) return <QueryErrorBanner error={activeError} />;
	if (details.data && !task) return <p role="alert">Такой задачи в наборе нет.</p>;
	return <p role="status">Открываем задачу...</p>;
}

export function Topka({ user, slug, chapter }: { user: SessionUser; slug?: string; chapter?: number }) {
	if (!slug) return <TopkaList />;
	return chapter ? (
		<TopkaChapterPage key={`${slug}/${chapter}`} slug={slug} number={chapter} user={user} />
	) : (
		<TopkaOverview key={slug} slug={slug} user={user} />
	);
}

function TopkaList() {
	const topka = useQuery(topkaQueries.all());
	const list = topka.data?.sets ?? null;
	const decks = topka.data?.decks ?? null;
	const { passed, done, current } = lectureProgress(list, decks);

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>Топка</h1>
					<p>Самостоятельные олимпиадные лекции к задачам Полена. Прогресс Топки не влияет на «Сегодня», опыт и значки.</p>
				</div>
			</div>
			<PolenoNav active="topka" />
			<QueryErrorBanner error={topka.error} />
			{!topka.data && <QueryLoading error={topka.error} loadingText="Открываем Топку..." />}
			{done.length > 0 && list && (
				<ol className="path" aria-label="Путь по Топке">
					{list.map((s, i) => {
						const state = done[i] ? 'done' : i === current ? 'current' : 'later';
						const [Icon, label] = pathStates[state];
						const first = s.group !== list[i - 1]?.group;
						return (
							<li className={state} key={s.slug}>
								{i < done.length - 1 && <span className="path-line" aria-hidden="true" />}
								<span className="path-number">{i + 1}</span>
								<article className="card card-pad stack">
									{first ? <h2>{s.group}</h2> : <p>{s.group}</p>}
									<h3>
										<a href={`/leetcode/poleno/topka/${s.slug}`}>{s.title}</a>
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

function TopkaOverview({ slug, user }: { slug: string; user: SessionUser }) {
	const details = useQuery(topkaQueries.detail(slug));
	const set = details.data;
	if (!set) {
		return (
			<div className="stack">
				<PolenoNav active="topka" />
				<QueryLoading error={details.error} loadingText="Открываем набор..." />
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
			<PolenoNav active="topka" />
			<QueryErrorBanner error={details.error} />
			<p>Иди по порядку: каждая глава опирается на предыдущую.</p>
			<section className="card">
				{set.chapters.map(c => (
					<article className="list-row" key={c.number}>
						<span className="small">Глава {c.number}</span>
						<div className="grow">
							<h2>
								<a href={`/leetcode/poleno/topka/${slug}/${c.number}`}>{c.title}</a>
							</h2>
							<p className="small">
								<Terms text={c.summary} />
							</p>
							<p className="small">
								{c.tasks.length
									? `Задач принято ${c.tasks.filter(t => t.accepted).length} из ${c.tasks.length}`
									: 'Практика в уроке'}
							</p>
							{c.polenoTasks.length > 0 && (
								<p className="small">
									Задач из Полена: {c.polenoTasks.filter(p => p.solved).length} из {c.polenoTasks.length}
								</p>
							)}
							<p className="small">Квиз. {deckStatus(c.quiz)}</p>
						</div>
						<a
							className="button"
							href={`/leetcode/poleno/topka/${slug}/${c.number}`}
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

function TopkaChapterPage({ slug, number, user }: { slug: string; number: number; user: SessionUser }) {
	const details = useQuery(topkaQueries.detail(slug));
	const lesson = useQuery(topkaQueries.lesson(slug, number));
	const article = useRef<HTMLElement>(null);
	const set = details.data;
	const chapter = set?.chapters.find(c => c.number === number);

	if (!set) {
		return (
			<div className="stack">
				<PolenoNav active="topka" />
				<QueryLoading error={details.error} loadingText="Открываем набор..." />
			</div>
		);
	}
	if (!chapter) {
		return (
			<div className="stack">
				<PolenoNav active="topka" />
				<p role="alert">
					Такой главы нет. <a href={`/leetcode/poleno/topka/${slug}`}>К набору</a>
				</p>
			</div>
		);
	}
	const chapterError = pickQueryError(details.error, lesson.error);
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
			<PolenoNav active="topka" />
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
			{lesson.data && <Lesson html={lesson.data.html} figures={lesson.data.figures} ref={article} />}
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
									<a href={t.problemId ? `/leetcode/problems/${t.problemId}` : `/leetcode/poleno/topka/${slug}/problems/${t.slug}`}>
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
			{chapter.polenoTasks.length > 0 && (
				<section className="card">
					<header className="card-head">
						<h2>Задачи из Полена</h2>
					</header>
					{chapter.polenoTasks.map(p => (
						<article className="list-row" key={p.slug}>
							<span className="small">{p.letter}</span>
							<div className="grow">
								<h3>
									<a href={`/leetcode/poleno/${p.slug}`}>{p.title}</a>
								</h3>
								<p className="small">{p.wrong > 0 ? `Неверных отправок: ${p.wrong}` : 'Олимпиадная задача для практики'}</p>
							</div>
							<span className={`tag ${p.difficulty}`}>{contestDifficultyLabels[p.difficulty]}</span>
							{p.solved ? <span className="tag good">Решена</span> : <span className="tag">Не решена</span>}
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
					<a className="button" href={`/leetcode/poleno/topka/${slug}/${number - 1}`} data-tip="Перейти к предыдущей главе.">
						Предыдущая глава
					</a>
				)}
				<a className="button" href={`/leetcode/poleno/topka/${slug}`} data-tip="Вернуться к списку глав набора.">
					К набору
				</a>
				{number < set.chapters.length && (
					<a className="button" href={`/leetcode/poleno/topka/${slug}/${number + 1}`} data-tip="Перейти к следующей главе.">
						Следующая глава
					</a>
				)}
			</nav>
		</div>
	);
}
