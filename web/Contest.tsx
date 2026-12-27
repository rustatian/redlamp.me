import { useQuery } from '@tanstack/react-query';
import type { ContestDetail, SessionUser } from '../shared/leetcode';
import { api, message } from './api';
import { points } from './Contests';
import { clock } from './contestTime';
import { difficultyLabels } from './Problems';
import { ProblemWorkspace } from './ProblemWorkspace';
import { isUnauthorized, loginHref, queryKeys } from './query';
import type { RegisterGuard } from './useCodeDraft';

// The topbar clock shows the time left. At the end SessionContext invalidates contest queries so results appear immediately.
export function ContestPage({ id }: { id: string }) {
	const { data, error } = useQuery({
		queryKey: queryKeys.contests.detail(id),
		queryFn: ({ signal }) => api<ContestDetail>(`/contests/${id}`, { signal }),
	});
	if (!data) {
		return (
			<div className="stack">
				<h1>Контест</h1>
				<p role="status">
					{error ? message(error) : 'Открываем контест...'}
					{isUnauthorized(error) && (
						<>
							{' '}
							<a href={loginHref()}>Войти снова</a>
						</>
					)}
				</p>
			</div>
		);
	}
	const stats = [
		{ label: 'Очки', value: data.score },
		...(data.active
			? []
			: [
					{ label: 'Финиш', value: data.solved ? clock(data.finishSeconds) : '-' },
					{
						label: 'Изменение рейтинга',
						value: data.ratingChange!.toLocaleString('ru-RU', { signDisplay: 'exceptZero' }),
					},
				]),
	];
	return (
		<div className="stack">
			<div className="heading">
				<div>
					<p className="small">
						<a href="/leetcode/contests">Мясорубка</a>
					</p>
					<h1>Контест {new Date(data.startedAt).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</h1>
					<p>{data.active ? 'Контест идёт.' : 'Контест закончился.'}</p>
				</div>
			</div>
			<div className="stats">
				{stats.map(item => (
					<div className="stat" key={item.label}>
						<strong>{item.value}</strong>
						<span>{item.label}</span>
					</div>
				))}
			</div>
			<section className="card">
				<header className="card-head">
					<h2>Задачи</h2>
				</header>
				<div className="results">
					<table>
						<thead>
							<tr>
								<th scope="col">№</th>
								<th scope="col">Задача</th>
								<th scope="col">Сложность</th>
								<th scope="col">Очки</th>
								<th scope="col">Состояние</th>
								<th scope="col">Неверные отправки</th>
							</tr>
						</thead>
						<tbody>
							{data.problems.map(p => (
								<tr key={p.position}>
									<td>{p.position}</td>
									<td>
										<a href={`/leetcode/contests/${id}/${p.position}`}>{p.title}</a>
									</td>
									<td>
										<span className={`tag ${p.difficulty}`}>{difficultyLabels[p.difficulty]}</span>
									</td>
									<td>{p.points}</td>
									<td>{p.solved ? <span className="tag good">Решена</span> : 'Не решена'}</td>
									<td>{p.wrong}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>
		</div>
	);
}

export function ContestProblemPage({
	id,
	position,
	user,
	registerGuard,
}: {
	id: string;
	position: number;
	user: SessionUser;
	registerGuard: RegisterGuard;
}) {
	return (
		<ProblemWorkspace
			mode="contest"
			contestId={id}
			position={position}
			user={user}
			registerGuard={registerGuard}
		/>
	);
}

export { points };
