import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router';
import { localDate } from '../shared/dates';
import type { BadgeId, Dashboard, Distribution, Game, SessionUser, TodayResponse } from '../shared/leetcode';
import { api, message } from './api';
import { addProblem, lectureProgress } from './lectures';
import { isUnauthorized, loginHref, queryKeys } from './query';
import { plural } from './text';

const badgeText: Record<BadgeId, [string, string]> = {
	'first-accept': ['Первая принятая', 'Сохрани первую принятую попытку.'],
	'three-day-streak': ['Три дня подряд', 'Сохраняй попытки три дня подряд.'],
	'first-hard': ['Первая сложная', 'Добейся принятия сложной задачи.'],
	'ten-accepted': ['Десять принятых', 'Добейся принятия десяти задач.'],
	'independent-five': ['Пять самостоятельных', 'Разберись в пяти принятых задачах без подсказок.'],
	'set-cleared': ['Набор пройден', 'Добейся принятия всех задач набора.'],
	'week-no-miss': ['Неделя без пропусков', 'Открывай тетрадь 7 дней подряд.'],
	'month-no-miss': ['Месяц без пропусков', 'Открывай тетрадь 30 дней подряд.'],
	'twenty-five-accepted': ['25 принятых', 'Добейся принятия 25 задач.'],
	'fifty-accepted': ['50 принятых', 'Добейся принятия 50 задач.'],
	'fifty-cards': ['50 карточек', 'Ответь верно на 50 карточек в засчитанных квизах.'],
	'ten-recalls': ['Десять повторений', 'Повтори задачи 10 раз.'],
	'first-codeforces': ['Первая с Codeforces', 'Добейся принятия задачи с Codeforces.'],
	'first-try': ['С первого раза', 'Пройди все тесты задачи первым же запуском.'],
	'two-sets': ['Два набора', 'Добейся принятия всех задач двух наборов.'],
	'level-five': ['Уровень 5', 'Набери 1000 XP.'],
};

const dayMonth = (date: string) => `${date.slice(8)}.${date.slice(5, 7)}`;

export function Today({ user, game: layoutGame }: { user: SessionUser; game: Game | null }) {
	const qc = useQueryClient();
	const navigate = useNavigate();
	const today = localDate();

	// Single round-trip endpoint returning dashboard, game, activeContest, sets, and quiz decks.
	const todayQuery = useQuery({
		queryKey: queryKeys.today.byDay(today),
		queryFn: async ({ signal }) => {
			const payload = await api<TodayResponse>(`/today?today=${today}`, { signal });
			qc.setQueryData(queryKeys.game, payload.game);
			qc.setQueryData(queryKeys.contests.active, payload.activeContest);
			qc.setQueryData(queryKeys.sets.all, payload.sets);
			qc.setQueryData(queryKeys.quiz.all, payload.decks);
			return payload;
		},
	});

	const [failure, setFailure] = useState('');
	const [busy, setBusy] = useState(false);
	const [picking, setPicking] = useState<string | null>(null);
	const [spread, setSpread] = useState('');

	async function distribute() {
		setBusy(true);
		setFailure('');
		setSpread('');
		try {
			const { count, from, to } = await api<Distribution>('/reviews/distribute', {
				method: 'POST',
				body: JSON.stringify({ today }),
			});
			setSpread(
				count
					? `${plural(count, ['задача распределена', 'задачи распределены', 'задач распределены'])} с ${dayMonth(from!)} по ${dayMonth(to!)}.`
					: 'Новые даты повторения не назначены.',
			);
			void todayQuery.refetch();
		} catch (err) {
			setFailure(message(err));
		} finally {
			setBusy(false);
		}
	}

	async function pickRecall(pick: Dashboard['recallPicks'][number]) {
		if (picking !== null) return;
		setPicking(pick.slug);
		setFailure('');
		try {
			const problem = await addProblem(pick);
			void qc.invalidateQueries({ queryKey: queryKeys.problems.all });
			void navigate(`/leetcode/problems/${problem.id}/review?pick=1`);
			window.scrollTo(0, 0);
		} catch (err) {
			setFailure(message(err));
			setPicking(null);
		}
	}

	const payload = todayQuery.data;
	if (!payload) {
		const errorText = todayQuery.error ? message(todayQuery.error) : '';
		return (
			<div className="stack">
				<h1>Сегодня</h1>
				<p role="status">{errorText || 'Открываем обзор обучения...'}</p>
				{todayQuery.error &&
					(isUnauthorized(todayQuery.error) ? (
						<a href={loginHref()}>Войти снова</a>
					) : (
						<button onClick={() => void todayQuery.refetch()} data-tip="Загрузить обзор снова.">
							Попробовать снова
						</button>
					))}
			</div>
		);
	}

	const data = payload.dashboard;
	const game = layoutGame ?? payload.game;
	const draft = data.drafts[0];
	const focus = draft
		? {
				title: draft.problemTitle,
				href: `/leetcode/problems/${draft.problemId}`,
				label: user.role === 'student' ? 'Продолжить работу' : 'Открыть тетрадь',
				note: 'Вернись к текущему подходу и объяснению.',
			}
		: null;
	const counts = [
		{ label: 'Задач записано', value: data.counts.recorded },
		{ label: 'Принято', value: data.counts.solved },
		{ label: 'Решено самостоятельно', value: data.counts.independent },
		{ label: 'К повторению', value: data.counts.dueReviews },
	];
	const { passed, done: lectureDone, current: currentLecture } = lectureProgress(payload.sets, payload.decks);

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<p className="small">
						{new Date().toLocaleDateString('ru-RU', { weekday: 'long', month: 'long', day: 'numeric' })}
					</p>
					<h1>{user.role === 'student' ? 'Строй понимание, задача за задачей.' : 'Ясная картина обучения.'}</h1>
					<p>
						{user.role === 'student'
							? 'Объясни идею. Проверь её на LeetCode. Вернись к тому, что нужно потренировать.'
							: 'Прочитай рассуждение и следи за прогрессом по лекциям.'}
					</p>
				</div>
				<a className="button" href="/leetcode/sets" data-tip="Перейти к лекциям.">
					Открыть лекции
				</a>
			</div>
			{game && (
				<section className="card card-pad stack">
					<h2>Уровень {game.level}</h2>
					<p>
						{game.xp} XP. До уровня {game.level + 1}: {game.nextLevelXp - game.xp} XP.
					</p>
					<progress
						className="xp"
						aria-label={`Прогресс до уровня ${game.level + 1}`}
						value={game.xp - game.levelXp}
						max={game.nextLevelXp - game.levelXp}
					/>
					<ul className="badges" aria-label="Значки">
						{game.badges.map(({ id, earned }) => (
							<li className="badge" key={id} data-earned={earned} title={badgeText[id][1]}>
								{!earned && <Lock size={14} role="img" aria-label="Не получен" />}
								{badgeText[id][0]}
							</li>
						))}
					</ul>
				</section>
			)}
			<div className="stats">
				{counts.map(item => (
					<div className="stat" key={item.label}>
						<strong>{item.value}</strong>
						<span>{item.label}</span>
					</div>
				))}
			</div>
			{todayQuery.error && (
				<p className="error" role="alert">
					{message(todayQuery.error)}{' '}
					{isUnauthorized(todayQuery.error) ? (
						<a href={loginHref()}>Войти снова</a>
					) : (
						<button onClick={() => void todayQuery.refetch()} data-tip="Загрузить обзор снова.">
							Попробовать снова
						</button>
					)}
				</p>
			)}
			<div className="columns">
				<div className="stack">
					<section className="card card-pad stack">
						{focus ? (
							<>
								<h2>
									<a href={focus.href}>{focus.title}</a>
								</h2>
								<p className="prose">{focus.note}</p>
								<a className="button primary" href={focus.href} data-tip={`Открыть «${focus.title}».`}>
									{focus.label}
								</a>
							</>
						) : data.counts.recorded ? (
							<>
								<h2>Выбери следующую задачу.</h2>
								<p>Продолжи записанную задачу или добавь новую.</p>
								<a className="button primary" href="/leetcode/problems" data-tip="Перейти к списку задач.">
									Открыть библиотеку задач
								</a>
							</>
						) : (
							<>
								<h2>Твоя первая задача начинается здесь.</h2>
								<p>Добавь задачу, над которой работаешь. Храни объяснения и код вместе.</p>
								<a
									className="button primary"
									href="/leetcode/problems"
									data-tip="Перейти к задачам, чтобы добавить новую."
								>
									Добавить задачу
								</a>
							</>
						)}
					</section>
					<section className="card">
						<header className="card-head">
							<h2>Прогресс по лекциям</h2>
							<a href="/leetcode/sets">Все лекции</a>
						</header>
						{lectureDone.length > 0 &&
							payload.sets.map((s, i) => {
								const state = lectureDone[i] ? 'done' : i === currentLecture ? 'current' : 'later';
								const label = state === 'done' ? 'Пройдена' : state === 'current' ? 'Текущая' : 'Впереди';
								return (
									<article className="list-row" key={s.slug}>
										<span className="small">{i + 1}</span>
										<div className="grow">
											<h3>
												<a href={`/leetcode/sets/${s.slug}`}>{s.title}</a>
											</h3>
											<p className="small">
												{s.taskCount ? `Задач принято ${s.acceptedCount} из ${s.taskCount}` : 'Практика в уроке'} ·
												Квизов пройдено {passed.get(s.slug) ?? 0} из {s.chapterCount}
											</p>
										</div>
										<span className={`tag${state === 'done' ? ' good' : state === 'current' ? ' medium' : ''}`}>
											{label}
										</span>
									</article>
								);
							})}
					</section>
				</div>
				<div className="stack">
					<section className="card">
						<header className="card-head">
							<h2>Пора повторить</h2>
							<span className="tag">{data.counts.dueReviews} к повторению</span>
						</header>
						<div className="card-pad row">
							<button
								disabled={busy}
								onClick={() => void distribute()}
								data-tip="Назначить повторения принятых задач на разные дни следующих 30 дней."
							>
								Распределить повторения на 30 дней
							</button>
							{spread && <p role="status">{spread}</p>}
						</div>
						{failure && (
							<p className="error card-pad" role="alert">
								{failure}
							</p>
						)}
						{data.dueReviews.map(p => {
							const href = `/leetcode/problems/${p.id}/review`;
							return (
								<article className="list-row" key={p.id}>
									<div className="grow">
										<h3>
											<a href={href}>{p.title}</a>
										</h3>
										<p className="small">{p.topics.join(', ')}</p>
									</div>
									<a href={href}>Повторить</a>
								</article>
							);
						})}
						{!data.dueReviews.length && (
							<p className="empty">
								Нет задач к повторению. Нажми «Нужно потренироваться» или распредели принятые задачи.
							</p>
						)}
						{data.recallPicks.length > 0 && (
							<section aria-labelledby="recall-picks">
								<header className="card-head">
									<h3 id="recall-picks">Случайное повторение</h3>
								</header>
								{data.recallPicks.map(pick => (
									<article className="list-row" key={pick.slug}>
										<span className="small">{pick.label}</span>
										<div className="grow">
											<h3>{pick.title}</h3>
											<p className="small">{pick.topics.join(', ')}</p>
										</div>
										{pick.problemId ? (
											<a href={`/leetcode/problems/${pick.problemId}/review?pick=1`}>Повторить</a>
										) : (
											<button
												disabled={picking !== null}
												onClick={() => void pickRecall(pick)}
												data-tip="Добавить задачу в библиотеку и начать повторение."
											>
												Повторить
											</button>
										)}
									</article>
								))}
							</section>
						)}
						<div className="card-pad">
							<a href={`/leetcode/problems?due=${today}`}>Все задачи к повторению</a>
						</div>
					</section>
					<section className="card card-pad stack">
						<h2>Понимание тем</h2>
						<p className="small">Решено самостоятельно / принято</p>
						{data.topics.map(topic => (
							<div key={topic.topic}>
								<div className="row spread">
									<span>{topic.topic}</span>
									<small>
										{topic.independent} / {topic.solved}
									</small>
								</div>
								<progress
									aria-label={`${topic.topic}: решено самостоятельно`}
									value={topic.independent}
									max={topic.solved}
								/>
							</div>
						))}
						{!data.topics.length && <p>Прогресс по темам появится после первой принятой попытки.</p>}
					</section>
				</div>
			</div>
		</div>
	);
}
