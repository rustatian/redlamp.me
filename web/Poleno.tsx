import { useQuery } from '@tanstack/react-query';
import type { PolenoList } from '../shared/leetcode';
import { api } from './api';
import { contestDifficultyLabels } from './Problems';
import { queryKeys } from './query';
import { QueryErrorBanner, QueryLoading } from './QueryBanner';

export function Poleno() {
	const { data, error } = useQuery({
		queryKey: queryKeys.poleno.all,
		queryFn: ({ signal }) => api<PolenoList>('/poleno', { signal }),
	});
	if (!data) {
		return (
			<div className="stack">
				<h1>Полено</h1>
				<QueryLoading error={error} loadingText="Открываем задачи..." />
			</div>
		);
	}
	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>Полено</h1>
					<p>Задачи олимпиад для спокойной практики. Разбор можно открыть в любой момент.</p>
				</div>
			</div>
			<QueryErrorBanner error={error} />
			{data.tours.map(tour => {
				const headingId = `poleno-tour-${tour.slug}`;
				return (
					<section className="card" key={tour.slug}>
						<header className="card-head">
							<h2 id={headingId}>{tour.title}</h2>
						</header>
						<div className="results" tabIndex={0} role="region" aria-labelledby={headingId}>
							<table>
								<thead>
									<tr>
										<th scope="col">Задача</th>
										<th scope="col">Сложность</th>
										<th scope="col">Темы</th>
										<th scope="col">Состояние</th>
										<th scope="col">Неверные отправки</th>
									</tr>
								</thead>
								<tbody>
									{tour.problems.map(p => (
										<tr key={p.slug}>
											<td>
												{p.letter}. <a href={`/leetcode/poleno/${p.slug}`}>{p.title}</a>
											</td>
											<td>
												<span className={`tag ${p.difficulty}`}>{contestDifficultyLabels[p.difficulty]}</span>
											</td>
											<td>
												<div className="tags">
													{p.topics.map(topic => (
														<span className="tag" key={topic}>
															{topic}
														</span>
													))}
												</div>
											</td>
											<td>{p.solved ? <span className="tag good">Решена</span> : 'Не решена'}</td>
											<td>{p.wrong}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>
				);
			})}
		</div>
	);
}
