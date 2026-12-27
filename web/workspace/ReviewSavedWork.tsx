import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Attempt, AttemptSummary, Page } from '../../shared/leetcode';
import { api } from '../api';
import { queryKeys } from '../query';
import { pickQueryError, QueryErrorBanner } from '../QueryBanner';
import { AttemptContent } from './PracticeWorkspace';
import { AttemptDiff } from './WorkspaceShared';

/** Review mode saved-attempt browser with consecutive attempt diff view. */
export function ReviewSavedWork({ problemId }: { problemId: string }) {
	const [offset, setOffset] = useState(0);
	const [selected, setSelected] = useState('');
	const [showDiff, setShowDiff] = useState(false);

	const attempts = useQuery({
		queryKey: queryKeys.problems.attempts(problemId, offset),
		queryFn: ({ signal }) => api<Page<AttemptSummary>>(`/problems/${problemId}/attempts?offset=${offset}`, { signal }),
	});

	const saved = attempts.data?.items.filter(a => a.state === 'saved');
	const selectedIndex = saved ? Math.max(0, saved.findIndex(a => a.id === selected)) : -1;
	const id = saved && selectedIndex >= 0 ? saved[selectedIndex]?.id : undefined;
	const previousId = saved && selectedIndex >= 0 ? saved[selectedIndex + 1]?.id : undefined;

	const work = useQuery({
		queryKey: queryKeys.problems.attempt(problemId, id ?? ''),
		queryFn: ({ signal }) => api<Attempt>(`/problems/${problemId}/attempts/${id}`, { signal }),
		enabled: Boolean(id),
	});

	const previousWork = useQuery({
		queryKey: queryKeys.problems.attempt(problemId, previousId ?? ''),
		queryFn: ({ signal }) => api<Attempt>(`/problems/${problemId}/attempts/${previousId}`, { signal }),
		enabled: showDiff && Boolean(previousId),
	});

	return (
		<div className="stack">
			<QueryErrorBanner error={pickQueryError(attempts.error, work.error, previousWork.error)} />
			{!saved ? (
				!attempts.error && <p role="status">Загружаем сохранённые попытки...</p>
			) : saved.length === 0 ? (
				<p>Сохранённой работы пока нет. Нажми «Отправить» или «Решено» в тетради.</p>
			) : (
				<>
					<div className="row">
						<label className="grow">
							Сохранённая попытка
							<select
								aria-label="Сохранённая попытка"
								value={id ?? ''}
								onChange={event => {
									setSelected(event.target.value);
									setShowDiff(false);
								}}
							>
								{saved.map(a => (
									<option key={a.id} value={a.id}>
										{new Date(a.savedAt!).toLocaleString('ru-RU')}
									</option>
								))}
							</select>
						</label>
						{previousId && (
							<button
								type="button"
								aria-expanded={showDiff}
								onClick={() => setShowDiff(value => !value)}
								data-tip="Показать отличия от предыдущей сохранённой попытки."
							>
								{showDiff ? 'Скрыть сравнение' : 'Сравнить с прошлой попыткой'}
							</button>
						)}
					</div>
					{showDiff && work.data && previousWork.data && (
						<AttemptDiff previous={previousWork.data} current={work.data} />
					)}
					{work.data && <AttemptContent value={work.data} />}
				</>
			)}
			<div className="row">
				{offset > 0 && (
					<button
						onClick={() => {
							setOffset(offset - 50);
							setShowDiff(false);
						}}
						data-tip="Показать более новые сохранённые попытки."
					>
						Новые попытки
					</button>
				)}
				{attempts.data?.nextOffset != null && (
					<button
						onClick={() => {
							setOffset(attempts.data!.nextOffset!);
							setShowDiff(false);
						}}
						data-tip="Показать более старые сохранённые попытки."
					>
						Старые попытки
					</button>
				)}
			</div>
		</div>
	);
}
