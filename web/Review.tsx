import { lazy, Suspense, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import { addCalendarDays, localDate } from '../shared/dates';
import type { Attempt, SessionUser, Understanding } from '../shared/leetcode';
import { api, ApiError, message } from './api';
import { Dictation } from './Dictation';
import { problemQueries, queryKeys } from './query';
import { QueryErrorBanner, QueryLoading } from './QueryBanner';

const ReviewSavedWork = lazy(() =>
	import('./workspace/ReviewSavedWork').then(m => ({ default: m.ReviewSavedWork })),
);

const understandingLabels: Record<Understanding, string> = {
	needs_practice: 'Нужно потренироваться',
	with_help: 'Решил с подсказкой',
	independent: 'Решил сам',
};

const results: { value: Understanding; days: number; tip: string }[] = [
	{
		value: 'needs_practice',
		days: 1,
		tip: 'Отметить, что задачу нужно потренировать, и повторить завтра.',
	},
	{
		value: 'with_help',
		days: 3,
		tip: 'Отметить, что ты решил с подсказкой, и повторить через 3 дня.',
	},
	{
		value: 'independent',
		days: 7,
		tip: 'Отметить, что ты решил сам, и повторить через 7 дней.',
	},
];

export function Review({ id, user }: { id: string; user: SessionUser }) {
	const qc = useQueryClient();
	const navigate = useNavigate();
	const location = useLocation();
	const problem = useQuery(problemQueries.detail(id));
	const [revealed, setRevealed] = useState(false);
	const [result, setResult] = useState<Understanding | null>(null);
	const [date, setDate] = useState('');
	const [note, setNote] = useState('');
	const [error, setError] = useState('');
	const [saved, setSaved] = useState(false);
	const [busy, setBusy] = useState(false);
	const [offset, setOffset] = useState(0);

	const history = useQuery(problemQueries.reviews(id, offset));

	const pick = new URLSearchParams(location.search).has('pick');

	async function save() {
		const record = problem.data;
		if (!record) return;
		setBusy(true);
		setError('');
		setSaved(false);
		try {
			await api(`/problems/${id}/reviews`, {
				method: 'POST',
				body: JSON.stringify({
					version: record.progressVersion,
					result,
					note,
					reviewedOn: localDate(),
					nextReviewDate: date || null,
				}),
			});
			setSaved(true);
			void qc.invalidateQueries({ queryKey: queryKeys.problems.detail(id) });
			void qc.invalidateQueries({ queryKey: queryKeys.problems.reviews(id, offset) });
			void qc.invalidateQueries({ queryKey: queryKeys.game });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		} catch (err) {
			setError(message(err));
		} finally {
			setBusy(false);
		}
	}

	async function restart() {
		setBusy(true);
		setError('');
		const start = () => api(`/problems/${id}/attempts`, { method: 'POST', body: '{}' });
		try {
			await start().catch(async err => {
				if (!(err instanceof ApiError && err.code === 'draft_exists' && err.fields?.attemptId)) throw err;
				const draft = await api<Attempt>(`/problems/${id}/attempts/${err.fields.attemptId}`);
				await api(`/problems/${id}/attempts/${draft.id}/save`, {
					method: 'POST',
					body: JSON.stringify({ version: draft.version }),
				});
				await start();
			});
			void qc.invalidateQueries({ queryKey: queryKeys.problems.attempts(id, 0) });
			void navigate(`/leetcode/problems/${id}`);
		} catch (err) {
			setError(message(err));
			setBusy(false);
		}
	}

	const record = problem.data;
	if (!record) {
		return <QueryLoading error={problem.error} loadingText="Открываем повторение..." />;
	}

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<p className="small">Повторение</p>
					<h1>{record.title}</h1>
					<div className="tags">
						{record.topics.map(topic => (
							<span className="tag" key={topic}>
								{topic}
							</span>
						))}
					</div>
				</div>
				{record.url !== null ? (
					<a
						className="button"
						href={record.url}
						target="_blank"
						rel="noopener noreferrer"
						data-tip="Открыть задачу на сайте в новой вкладке."
					>
						Открыть задачу
					</a>
				) : (
					<a
						className="button"
						href={`/leetcode/problems/${record.id}`}
						data-tip="Открыть задачу в тетради."
					>
						Открыть задачу
					</a>
				)}
			</div>
			<QueryErrorBanner error={problem.error} />
			{!pick && <p className="prose">{record.summary}</p>}
			<section className="card card-pad stack">
				<h2>Объясни, прежде чем смотреть.</h2>
				<p>Назови основную идею. Объясни, почему она работает. Оцени время и память. Попробуй решить задачу на сайте.</p>
				{pick ? (
					<>
						<p>Реши задачу заново, не подглядывая в старое решение.</p>
						{user.role === 'student' && (
							<button
								type="button"
								disabled={busy}
								onClick={() => void restart()}
								data-tip="Начать пустую попытку и решить задачу заново."
							>
								Начать новую попытку
							</button>
						)}
					</>
				) : revealed ? (
					<Suspense fallback={<p role="status">Загружаем сохранённые попытки...</p>}>
						<ReviewSavedWork problemId={id} />
					</Suspense>
				) : (
					<button
						type="button"
						onClick={() => setRevealed(true)}
						data-tip="Показать последнюю сохранённую попытку."
					>
						Показать сохранённую работу
					</button>
				)}
			</section>
			{user.role === 'student' && (
				<section className="card card-pad stack">
					<h2>Как прошло?</h2>
					<div className="row">
						{results.map(item => (
							<button
								key={item.value}
								type="button"
								aria-pressed={result === item.value}
								onClick={() => {
									setResult(item.value);
									setDate(addCalendarDays(localDate(), item.days));
									setSaved(false);
								}}
								data-tip={item.tip}
							>
								{understandingLabels[item.value]}
							</button>
						))}
					</div>
					<label>
						Заметка
						<textarea
							aria-label="Заметка"
							maxLength={8000}
							value={note}
							onChange={event => setNote(event.target.value)}
						/>
						<Dictation />
					</label>
					<label>
						Следующее повторение
						<input type="date" value={date} onChange={event => setDate(event.target.value)} />
					</label>
					<p className="small">Выбери дату или оставь поле пустым, чтобы убрать напоминание.</p>
					{error && (
						<p className="error" role="alert">
							{error}
						</p>
					)}
					{saved && <p role="status">Повторение сохранено.</p>}
					<button
						type="button"
						className="primary"
						disabled={!result || busy}
						onClick={() => void save()}
						data-tip="Сохранить оценку, заметку и дату следующего повторения."
					>
						Сохранить повторение
					</button>
				</section>
			)}
			<section className="card card-pad stack">
				<h2>История повторений</h2>
				<QueryErrorBanner error={history.error} />
				{history.data?.items.map(review => (
					<article key={review.id}>
						<strong>
							{review.reviewedOn} - {understandingLabels[review.result]}
						</strong>
						<p className="prose">{review.note}</p>
						<small>
							{review.nextReviewDate ? `Следующее повторение: ${review.nextReviewDate}` : 'Без напоминания'}
						</small>
					</article>
				))}
				{history.data?.items.length === 0 && <p>Повторений пока нет.</p>}
				<div className="row">
					{offset > 0 && (
						<button type="button" onClick={() => setOffset(offset - 50)} data-tip="Показать более новые повторения.">
							Новее
						</button>
					)}
					{(() => {
						const nextOffset = history.data?.nextOffset;
						return nextOffset !== null && nextOffset !== undefined ? (
							<button type="button" onClick={() => setOffset(nextOffset)} data-tip="Показать более старые повторения.">
								Старее
							</button>
						) : null;
					})()}
				</div>
			</section>
			<a href={`/leetcode/problems/${id}`}>Назад к тетради</a>
		</div>
	);
}
