import { useQuery } from '@tanstack/react-query';
import type { SessionUser } from '../shared/leetcode';
import { PolenoNav } from './Poleno';
import { contestDifficultyLabels } from './Problems';
import { queryKeys, topkaQueries } from './query';
import { QueryErrorBanner, QueryLoading } from './QueryBanner';
import { LecturePath, TrackChapterPage, TrackOverview, TrackProblem } from './Sets';

const TOPKA_BASE = '/leetcode/poleno/topka';

export function TopkaProblem({ slug, taskSlug }: { slug: string; taskSlug: string }) {
	const details = useQuery(topkaQueries.detail(slug));
	return <TrackProblem taskSlug={taskSlug} details={details} invalidateKey={queryKeys.topka.all} />;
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
			<LecturePath
				sets={topka.data?.sets ?? null}
				decks={topka.data?.decks ?? null}
				basePath={TOPKA_BASE}
				ariaLabel="Путь по Топке"
			/>
		</div>
	);
}

function TopkaOverview({ slug, user }: { slug: string; user: SessionUser }) {
	const details = useQuery(topkaQueries.detail(slug));
	return (
		<TrackOverview
			slug={slug}
			user={user}
			basePath={TOPKA_BASE}
			set={details.data}
			error={details.error}
			subNav={<PolenoNav active="topka" />}
			renderChapterExtra={c =>
				c.polenoTasks.length > 0 ? (
					<p className="small">
						Задач из Полена: {c.polenoTasks.filter(p => p.solved).length} из {c.polenoTasks.length}
					</p>
				) : null
			}
		/>
	);
}

function TopkaChapterPage({ slug, number, user }: { slug: string; number: number; user: SessionUser }) {
	const details = useQuery(topkaQueries.detail(slug));
	const lesson = useQuery(topkaQueries.lesson(slug, number));
	return (
		<TrackChapterPage
			slug={slug}
			number={number}
			user={user}
			basePath={TOPKA_BASE}
			set={details.data}
			detailsError={details.error}
			lesson={lesson.data}
			lessonError={lesson.error}
			subNav={<PolenoNav active="topka" />}
			renderExtraSections={chapter =>
				chapter.polenoTasks.length > 0 ? (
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
				) : null
			}
		/>
	);
}
