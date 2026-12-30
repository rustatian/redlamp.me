import { useQuery } from '@tanstack/react-query';
import type { PolenoTour } from '../shared/leetcode';
import { contestDifficultyLabels } from './Problems';
import { polenoQueries } from './query';
import { QueryErrorBanner, QueryLoading } from './QueryBanner';

export interface PolenoYearGroup {
	year: string;
	solved: number;
	total: number;
	tours: PolenoTour[];
}

export function groupPolenoToursByYear(tours: readonly PolenoTour[]): PolenoYearGroup[] {
	const groups: PolenoYearGroup[] = [];
	const byYear = new Map<string, PolenoYearGroup>();
	for (const tour of tours) {
		let group = byYear.get(tour.year);
		if (!group) {
			group = { year: tour.year, solved: 0, total: 0, tours: [] };
			byYear.set(tour.year, group);
			groups.push(group);
		}
		group.tours.push(tour);
		for (const p of tour.problems) {
			group.total++;
			if (p.solved) group.solved++;
		}
	}
	return groups;
}

export function PolenoNav({ active }: { active: 'tours' | 'topka' }) {
	return (
		<nav className="row" aria-label="Разделы Полена">
			<a
				className="button"
				href="/leetcode/poleno"
				aria-current={active === 'tours' ? 'page' : undefined}
				data-tip="Открыть олимпиадные туры прошлых лет."
			>
				Туры
			</a>
			<a
				className="button"
				href="/leetcode/poleno/topka"
				aria-current={active === 'topka' ? 'page' : undefined}
				data-tip="Открыть олимпиадные лекции Топки."
			>
				Топка
			</a>
		</nav>
	);
}

export function Poleno() {
	const { data, error } = useQuery(polenoQueries.all());
	if (!data) {
		return (
			<div className="stack">
				<h1>Полено</h1>
				<PolenoNav active="tours" />
				<QueryLoading error={error} loadingText="Открываем задачи..." />
			</div>
		);
	}
	const yearGroups = groupPolenoToursByYear(data.tours);
	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>Полено</h1>
					<p>Задачи олимпиад для спокойной практики. Разбор можно открыть в любой момент.</p>
				</div>
			</div>
			<PolenoNav active="tours" />
			<QueryErrorBanner error={error} />
			{yearGroups.map(group => {
				const yearHeadingId = `poleno-year-${group.year.replace('/', '-')}`;
				return (
					<section className="stack" key={group.year} aria-labelledby={yearHeadingId}>
						<div className="heading">
							<h2 id={yearHeadingId}>{group.year} учебный год</h2>
							<p className="small">
								Решено: {group.solved} из {group.total}
							</p>
						</div>
						{group.tours.map(tour => {
							const headingId = `poleno-tour-${tour.slug}`;
							return (
								<section className="card" key={tour.slug}>
									<header className="card-head">
										<h3 id={headingId} title={tour.source}>
											{tour.title}
										</h3>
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
					</section>
				);
			})}
		</div>
	);
}
