import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ChapterRef, LearningSet, LearningSetSummary, SessionUser } from '../shared/leetcode';
import { api, message } from './api';
import { queryKeys } from './query';

type Links = { chapters: ChapterRef[]; sets: Pick<LearningSet, 'slug' | 'title'>[] };

export function Materials({ problemId, user }: { problemId: string; user: SessionUser }) {
	const qc = useQueryClient();
	const path = `/problems/${problemId}`;
	const links = useQuery({
		queryKey: queryKeys.problems.sets(problemId),
		queryFn: ({ signal }) => api<Links>(`${path}/sets`, { signal }),
	});
	const chapters = links.data?.chapters;
	const editable = user.role === 'parent';
	const sets = useQuery({
		queryKey: queryKeys.sets.all,
		queryFn: ({ signal }) => api<LearningSetSummary[]>('/sets', { signal }),
		enabled: editable,
	});
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);

	async function change(slug: string, method: string) {
		setBusy(true);
		setError('');
		try {
			await api(`${path}/sets/${slug}`, { method });
			void qc.invalidateQueries({ queryKey: queryKeys.problems.sets(problemId) });
			void qc.invalidateQueries({ queryKey: queryKeys.sets.all });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(message(err));
		} finally {
			setBusy(false);
		}
	}

	const options = sets.data?.filter(s => !links.data?.sets.some(link => link.slug === s.slug)) ?? [];
	const linksError = links.error ? message(links.error) : '';
	const setsError = sets.error ? message(sets.error) : '';

	return (
		<section className="card card-pad stack">
			<h2>Материалы</h2>
			{links.data?.sets.length === 0 && chapters?.length === 0 && <p>Материалов пока нет.</p>}
			{(error || linksError || setsError) && (
				<p className="error" role="alert">
					{error || linksError || setsError}
				</p>
			)}
			{chapters?.map(c => (
				<div className="row" key={`${c.set}/${c.number}`}>
					<a href={`/leetcode/sets/${c.set}/${c.number}`}>
						Глава {c.number}. {c.title}
					</a>
					<small>{c.setTitle}</small>
				</div>
			))}
			{links.data?.sets.map(set => (
				<div className="row spread" key={set.slug}>
					<a href={`/leetcode/sets/${set.slug}`}>{set.title}</a>
					{editable && (
						<button
							disabled={busy}
							onClick={() => void change(set.slug, 'DELETE')}
							aria-label={`Отвязать ${set.title}`}
							data-tip="Убрать связь этой задачи с набором."
						>
							Отвязать
						</button>
					)}
				</div>
			))}
			{editable && (
				<form
					className="row"
					onSubmit={event => {
						event.preventDefault();
						void change(String(new FormData(event.currentTarget).get('set')), 'PUT');
					}}
				>
					<label className="grow">
						Набор
						<select aria-label="Набор" name="set" required>
							<option value="">Выбери набор</option>
							{options.map(s => (
								<option key={s.slug} value={s.slug}>
									{s.title}
								</option>
							))}
						</select>
					</label>
					<button disabled={busy} data-tip="Связать эту задачу с выбранным набором.">
						Привязать
					</button>
				</form>
			)}
		</section>
	);
}
