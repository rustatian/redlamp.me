import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Skull } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { BankEntry, ContestDetail, ContestList, SessionUser } from '../shared/leetcode';
import { api } from './api';
import { draw, freeDifficulties, type Picked } from './contestDraw';
import { clock } from './contestTime';
import { contestDifficultyLabels } from './Problems';
import { queryKeys } from './query';
import { pickQueryError, QueryErrorBanner, QueryLoading } from './QueryBanner';
import { plural } from './text';

export const points = (count: number) => plural(count, ['очко', 'очка', 'очков']);

export function Contests({ user }: { user: SessionUser }) {
	const contestsQuery = useQuery({
		queryKey: queryKeys.contests.all,
		queryFn: ({ signal }) => api<ContestList>('/contests', { signal }),
	});
	const [starting, setStarting] = useState(false);

	const data = contestsQuery.data;
	if (!data) {
		return (
			<div className="stack">
				<h1>Мясорубка</h1>
				<QueryLoading error={contestsQuery.error} loadingText="Открываем контесты..." />
			</div>
		);
	}

	const { best, active } = data;
	const finished = data.items.filter(c => !c.active);
	const stats = [
		{ label: 'Рейтинг', value: data.rating },
		{ label: 'Лучший рейтинг', value: data.bestRating },
		{
			label: best?.solved ? `Очки лучшего контеста, финиш ${clock(best.finishSeconds)}` : 'Очки лучшего контеста',
			value: best?.score ?? '-',
		},
		{ label: 'Контестов', value: finished.length },
	];

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>Мясорубка</h1>
					<p>90 минут на задачи контеста. Время не остановить.</p>
				</div>
				{active ? (
					<a className="button primary" href={`/leetcode/contests/${active.id}`} data-tip="Открыть контест, который идёт сейчас.">
						Идёт контест
					</a>
				) : (
					user.role === 'student' && (
						<button className="primary" onClick={() => setStarting(true)} data-tip="Выбрать задачи и начать контест на 90 минут.">
							В мясорубку
						</button>
					)
				)}
			</div>
			<div className="stats">
				{stats.map(item => (
					<div className="stat" key={item.label}>
						<strong>{item.value}</strong>
						<span>{item.label}</span>
					</div>
				))}
			</div>
			<QueryErrorBanner error={contestsQuery.error} />
			<section className="card">
				<header className="card-head">
					<h2>Законченные контесты</h2>
				</header>
				{finished.length ? (
					<div className="results">
						<table>
							<thead>
								<tr>
									<th scope="col">Дата</th>
									<th scope="col">Решено</th>
									<th scope="col">Очки</th>
									<th scope="col">Финиш</th>
									<th scope="col">Изменение</th>
									<th scope="col">Рейтинг</th>
								</tr>
							</thead>
							<tbody>
								{finished.map(c => (
									<tr key={c.id}>
										<td>
											<a href={`/leetcode/contests/${c.id}`}>
												{new Date(c.startedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}
											</a>
											{c.best && <span className="tag good">Лучший</span>}
										</td>
										<td>
											{c.solved} из {c.total}
										</td>
										<td>{c.score}</td>
										<td>{c.solved ? clock(c.finishSeconds) : '-'}</td>
										<td className={c.ratingChange! > 0 ? 'up' : c.ratingChange! < 0 ? 'down' : undefined}>
											{c.ratingChange!.toLocaleString('ru-RU', { signDisplay: 'exceptZero' })}
										</td>
										<td>{c.ratingAfter}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : (
					<p className="empty">Законченных контестов пока нет.</p>
				)}
			</section>
			{starting && <Start close={() => setStarting(false)} />}
		</div>
	);
}

function Start({ close }: { close: () => void }) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		const previous = document.activeElement;
		const element = dialog.current;
		element?.showModal();
		return () => {
			element?.close();
			if (previous instanceof HTMLElement) previous.focus();
		};
	}, []);

	// The setup removes the focused button, so focus moves to the dialog and announces its new title.
	function agree() {
		setReady(true);
		dialog.current?.focus();
	}

	return (
		<dialog ref={dialog} className={ready ? undefined : 'contest-skull'} tabIndex={-1} onCancel={close} aria-labelledby="contest-start-title">
			{ready ? (
				<Setup close={close} />
			) : (
				<div className="stack">
					<Skull size={96} aria-hidden="true" />
					<h2 id="contest-start-title">Готов умереть?</h2>
					<div className="row">
						<button className="primary" onClick={agree} data-tip="Перейти к выбору задач.">
							Да
						</button>
						<button onClick={close} data-tip="Закрыть окно.">
							Нет
						</button>
					</div>
				</div>
			)}
		</dialog>
	);
}

function Setup({ close }: { close: () => void }) {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const index = useQuery({
		queryKey: queryKeys.contests.bank,
		queryFn: ({ signal }) => api<{ topics: string[]; problems: BankEntry[] }>('/contests/bank', { signal }),
	});
	const [picked, setPicked] = useState<Picked[]>([]);
	const [olympiad, setOlympiad] = useState(false);
	const [error, setError] = useState<unknown>(null);
	const [busy, setBusy] = useState(false);
	const bank = index.data?.problems ?? [];

	function toggleOlympiad(next: boolean) {
		setOlympiad(next);
		setError(null);
		setPicked(prev => prev.filter(p => (next ? p.difficulty !== 'hard' : p.difficulty !== 'olympiad')));
	}

	function add(topic: string) {
		const pick = draw(bank, picked, topic, Math.random, olympiad);
		if (pick) setPicked([...picked, pick]);
	}

	async function start() {
		setBusy(true);
		setError(null);
		// The server gives the positions in list order, so position 1 is the easiest problem.
		const order = Object.keys(contestDifficultyLabels);
		const sorted = [...picked].sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty));
		try {
			const contest = await api<ContestDetail>('/contests', {
				method: 'POST',
				body: JSON.stringify({
					problems: sorted.map(({ slug, topic }) => ({ slug, topic })),
					olympiad,
				}),
			});
			void qc.invalidateQueries({ queryKey: queryKeys.contests.all });
			void qc.invalidateQueries({ queryKey: queryKeys.contests.active });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
			void navigate(`/leetcode/contests/${contest.id}`);
			window.scrollTo(0, 0);
		} catch (err) {
			setError(err);
			setBusy(false);
		}
	}

	return (
		<div className="stack">
			<h2 id="contest-start-title">Выбор задач</h2>
			<p>
				{olympiad
					? 'Каждое нажатие на тему добавляет случайную задачу. В контесте до 4 задач: 1 лёгкая (800), 2 средние (900-1100) и 1 олимпиадная (1600-2500). Контест длится 90 минут, остановить его нельзя.'
					: 'Каждое нажатие на тему добавляет случайную задачу. В контесте до 4 задач: 1 лёгкая (800), 2 средние (900-1100) и 1 сложная (1200-1500). Контест длится 90 минут, остановить его нельзя.'}
			</p>
			<label className="checkbox">
				<input
					type="checkbox"
					checked={olympiad}
					onChange={event => toggleOlympiad(event.currentTarget.checked)}
				/>
				<span>Олимпиадный режим (1600-2500 вместо сложной 1200-1500)</span>
			</label>
			<QueryErrorBanner error={pickQueryError(error, index.error)} />
			{index.data ? (
				<div className="topics" role="group" aria-label="Темы">
					{index.data.topics.map(topic => {
						const count = picked.filter(p => p.topic === topic).length;
						return (
							<button
								key={topic}
								disabled={!freeDifficulties(bank, picked, topic, olympiad).length}
								onClick={() => add(topic)}
								data-tip="Добавить случайную задачу по этой теме."
							>
								{topic} <span className={count ? 'count picked' : 'count'}>x{count}</span>
							</button>
						);
					})}
				</div>
			) : (
				!index.error && <p role="status">Открываем банк задач...</p>
			)}
			<h3>Задачи: {picked.length} из 4</h3>
			{picked.length ? (
				<ol className="card picks">
					{picked.map((p, i) => (
						<li className="list-row" key={p.slug}>
							<span className="grow">{p.topic}</span>
							<span className={`tag ${p.difficulty}`}>{contestDifficultyLabels[p.difficulty]}</span>
							<span className="small">{points(p.points)}</span>
							<button
								onClick={() => setPicked(picked.filter(item => item !== p))}
								aria-label={`Убрать задачу ${i + 1}: ${p.topic}`}
								data-tip="Убрать задачу и освободить её место."
							>
								Убрать
							</button>
						</li>
					))}
				</ol>
			) : (
				<p className="empty">Нажми на тему, чтобы добавить задачу.</p>
			)}
			<div className="row">
				<button className="primary" disabled={!picked.length || busy} onClick={() => void start()} data-tip="Начать контест на 90 минут.">
					Начать
				</button>
				<button onClick={close} data-tip="Закрыть окно. Выбор задач пропадёт.">
					Закрыть
				</button>
			</div>
		</div>
	);
}
