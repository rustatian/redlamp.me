import { useState } from 'react';
import { Lock } from 'lucide-react';
import type { BadgeId, Dashboard, Distribution, Game, LearningSetSummary, QuizDeck, SessionUser } from '../shared/leetcode';
import { localDate } from '../shared/dates';
import { api, message } from './api';
import { loginHref, useResource } from './useResource';
import { addProblem, lectureProgress } from './lectures';
import { plural } from './text';
import { go } from './navigate';

const badgeText: Record<BadgeId, [string, string]> = {
	'first-accept': ['Первая принятая', 'Сохраните первую принятую попытку.'],
	'three-day-streak': ['Три дня подряд', 'Сохраняйте попытки три дня подряд.'],
	'first-hard': ['Первая сложная', 'Добейтесь принятия сложной задачи.'],
	'ten-accepted': ['Десять принятых', 'Добейтесь принятия десяти задач.'],
	'independent-five': ['Пять самостоятельных', 'Разберитесь в пяти принятых задачах без подсказок.'],
	'set-cleared': ['Набор пройден', 'Добейтесь принятия всех задач набора.'],
	'week-no-miss': ['Неделя без пропусков', 'Открывайте тетрадь 7 дней подряд.'],
	'month-no-miss': ['Месяц без пропусков', 'Открывайте тетрадь 30 дней подряд.'],
	'twenty-five-accepted': ['25 принятых', 'Добейтесь принятия 25 задач.'],
	'fifty-accepted': ['50 принятых', 'Добейтесь принятия 50 задач.'],
	'fifty-cards': ['50 карточек', 'Ответьте верно на 50 карточек в засчитанных квизах.'],
	'ten-recalls': ['Десять повторений', 'Повторите задачи 10 раз.'],
	'first-codeforces': ['Первая с Codeforces', 'Добейтесь принятия задачи с Codeforces.'],
	'first-try': ['С первого раза', 'Пройдите все тесты задачи первым же запуском.'],
	'two-sets': ['Два набора', 'Добейтесь принятия всех задач двух наборов.'],
	'level-five': ['Уровень 5', 'Наберите 1000 XP.'],
};

const dayMonth = (date: string) => `${date.slice(8)}.${date.slice(5, 7)}`;

export function Today({ user }: { user: SessionUser }) {
	const today = localDate();
	const { data, error, unauthorized, reload } = useResource<Dashboard>(`/dashboard?today=${today}`);
	const { data: game } = useResource<Game>('/game');
	const sets = useResource<LearningSetSummary[]>('/sets');
	const decks = useResource<QuizDeck[]>('/quiz');
	const [failure, setFailure] = useState(''), [busy, setBusy] = useState(false), [picking, setPicking] = useState<string | null>(null), [spread, setSpread] = useState('');
	async function distribute() {
		setBusy(true); setFailure(''); setSpread('');
		try {
			const { count, from, to } = await api<Distribution>('/reviews/distribute', { method: 'POST', body: JSON.stringify({ today }) });
			setSpread(count ? `${plural(count, ['задача распределена', 'задачи распределены', 'задач распределены'])} с ${dayMonth(from!)} по ${dayMonth(to!)}.` : 'Новые даты повторения не назначены.');
			reload();
		} catch (error) { setFailure(message(error)); } finally { setBusy(false); }
	}
	async function pickRecall(pick: Dashboard['recallPicks'][number]) {
		if (picking !== null) return;
		setPicking(pick.slug); setFailure('');
		try {
			const problem = await addProblem(pick);
			go(`/leetcode/problems/${problem.id}/review?pick=1`);
		} catch (error) { setFailure(message(error)); setPicking(null); }
	}
	if (!data) return <div className="stack"><h1>Сегодня</h1><p role="status">{error || 'Открываем обзор обучения...'}</p>{error && (unauthorized ? <a href={loginHref()}>Войти снова</a> : <button onClick={reload} data-tip="Загрузить обзор снова.">Попробовать снова</button>)}</div>;
	const draft = data.drafts[0];
	const focus = draft ? { title: draft.problemTitle, href: `/leetcode/problems/${draft.problemId}`, label: user.role === 'student' ? 'Продолжить работу' : 'Открыть тетрадь', note: 'Вернитесь к текущему подходу и объяснению.' } : null;
	const counts = [{ label: 'Задач записано', value: data.counts.recorded }, { label: 'Принято', value: data.counts.solved }, { label: 'Решено самостоятельно', value: data.counts.independent }, { label: 'К повторению', value: data.counts.dueReviews }];
	const { passed, done: lectureDone, current: currentLecture } = lectureProgress(sets.data, decks.data);
	return <div className="stack"><div className="heading"><div><p className="small">{new Date().toLocaleDateString('ru-RU', { weekday: 'long', month: 'long', day: 'numeric' })}</p><h1>{user.role === 'student' ? 'Стройте понимание, задача за задачей.' : 'Ясная картина обучения.'}</h1><p>{user.role === 'student' ? 'Объясните идею. Проверьте её на LeetCode. Вернитесь к тому, что нужно потренировать.' : 'Прочитайте рассуждение и следите за прогрессом по лекциям.'}</p></div><a className="button" href="/leetcode/sets" data-tip="Перейти к лекциям.">Открыть лекции</a></div>
		{game && <section className="card card-pad stack"><h2>Уровень {game.level}</h2><p>{game.xp} XP. До уровня {game.level + 1}: {game.nextLevelXp - game.xp} XP.</p><progress className="xp" aria-label={`Прогресс до уровня ${game.level + 1}`} value={game.xp - game.levelXp} max={game.nextLevelXp - game.levelXp} />
			<ul className="badges" aria-label="Значки">{game.badges.map(({ id, earned }) => <li className="badge" key={id} data-earned={earned} title={badgeText[id][1]}>{!earned && <Lock size={14} role="img" aria-label="Не получен" />}{badgeText[id][0]}</li>)}</ul></section>}
		<div className="stats">{counts.map(item => <div className="stat" key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}</div>
		{error && <p className="error" role="alert">{error} {unauthorized ? <a href={loginHref()}>Войти снова</a> : <button onClick={reload} data-tip="Загрузить обзор снова.">Попробовать снова</button>}</p>}
		<div className="columns"><div className="stack"><section className="card card-pad stack">{focus ? <><h2><a href={focus.href}>{focus.title}</a></h2><p className="prose">{focus.note}</p><a className="button primary" href={focus.href} data-tip={`Открыть «${focus.title}».`}>{focus.label}</a></> : data.counts.recorded ? <><h2>Выберите следующую задачу.</h2><p>Продолжите записанную задачу или добавьте новую.</p><a className="button primary" href="/leetcode/problems" data-tip="Перейти к списку задач.">Открыть библиотеку задач</a></> : <><h2>Ваша первая задача начинается здесь.</h2><p>Добавьте задачу, над которой работаете. Храните объяснения и код вместе.</p><a className="button primary" href="/leetcode/problems" data-tip="Перейти к задачам, чтобы добавить новую.">Добавить задачу</a></>}</section>
			<section className="card"><header className="card-head"><h2>Прогресс по лекциям</h2><a href="/leetcode/sets">Все лекции</a></header>{(sets.error || decks.error) && <p className="error card-pad" role="alert">{sets.error || decks.error}</p>}{lectureDone.length > 0 && sets.data!.map((s, i) => {
				const state = lectureDone[i] ? 'done' : i === currentLecture ? 'current' : 'later';
				const label = state === 'done' ? 'Пройдена' : state === 'current' ? 'Текущая' : 'Впереди';
				return <article className="list-row" key={s.slug}><span className="small">{i + 1}</span><div className="grow"><h3><a href={`/leetcode/sets/${s.slug}`}>{s.title}</a></h3><p className="small">{s.taskCount ? `Задач принято ${s.acceptedCount} из ${s.taskCount}` : 'Практика в уроке'} · Квизов пройдено {passed.get(s.slug) ?? 0} из {s.chapterCount}</p></div><span className={`tag${state === 'done' ? ' good' : state === 'current' ? ' medium' : ''}`}>{label}</span></article>;
			})}</section>
		</div><div className="stack"><section className="card"><header className="card-head"><h2>Пора повторить</h2><span className="tag">{data.counts.dueReviews} к повторению</span></header><div className="card-pad row"><button disabled={busy} onClick={() => void distribute()} data-tip="Назначить повторения принятых задач на разные дни следующих 30 дней.">Распределить повторения на 30 дней</button>{spread && <p role="status">{spread}</p>}</div>{failure && <p className="error card-pad" role="alert">{failure}</p>}{data.dueReviews.map(p => { const href = `/leetcode/problems/${p.id}/review`; return <article className="list-row" key={p.id}><div className="grow"><h3><a href={href}>{p.title}</a></h3><p className="small">{p.topics.join(', ')}</p></div><a href={href}>Повторить</a></article>; })}{!data.dueReviews.length && <p className="empty">Нет задач к повторению. Нажмите «Нужно потренироваться» или распределите принятые задачи.</p>}{data.recallPicks.length > 0 && <section aria-labelledby="recall-picks"><header className="card-head"><h3 id="recall-picks">Случайное повторение</h3></header>{data.recallPicks.map(pick => <article className="list-row" key={pick.slug}><span className="small">{pick.label}</span><div className="grow"><h3>{pick.title}</h3><p className="small">{pick.topics.join(', ')}</p></div>{pick.problemId ? <a href={`/leetcode/problems/${pick.problemId}/review?pick=1`}>Повторить</a> : <button disabled={picking !== null} onClick={() => void pickRecall(pick)} data-tip="Добавить задачу в библиотеку и начать повторение.">Повторить</button>}</article>)}</section>}<div className="card-pad"><a href={`/leetcode/problems?due=${today}`}>Все задачи к повторению</a></div></section>
			<section className="card card-pad stack"><h2>Понимание тем</h2><p className="small">Решено самостоятельно / принято</p>{data.topics.map(topic => <div key={topic.topic}><div className="row spread"><span>{topic.topic}</span><small>{topic.independent} / {topic.solved}</small></div><progress aria-label={`${topic.topic}: решено самостоятельно`} value={topic.independent} max={topic.solved} /></div>)}{!data.topics.length && <p>Прогресс по темам появится после первой принятой попытки.</p>}</section></div></div>
	</div>;
}
