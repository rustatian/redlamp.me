import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
	chapterHref,
	type Card,
	type QuizAnswerResponse,
	type QuizAttempt,
	type QuizCard,
	type QuizCardResult,
	type QuizDeck,
	type SessionUser,
} from '../shared/leetcode';
import { api, ApiError, message } from './api';
import { Code } from './Code';
import { queryKeys, quizQueries } from './query';
import { pickQueryError, QueryErrorBanner, QueryLoading } from './QueryBanner';
import { Terms } from './Terms';
import { plural } from './text';

const shown = (card: Card) => (card.type === 'short' ? card.answer : card.options[card.answer]);
const formatGiven = (card: QuizCard, given: string | number) =>
	card.type === 'short' ? String(given) : typeof given === 'number' ? (card.options[given] ?? String(given)) : String(given);
const cardCount = (count: number) => plural(count, ['карточка', 'карточки', 'карточек']);
const typeLabels = { choice: 'Выбор ответа', short: 'Короткий ответ', code: 'Код' };
const after = (nextAt: string) =>
	`Следующая попытка после ${new Date(Math.ceil(Date.parse(nextAt) / 60_000) * 60_000).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
const passText = (deck: QuizDeck) => (deck.best === null ? 'Не пройден' : `Пройден: ${deck.best} из ${deck.bestTotal}`);
export const deckStatus = (deck: QuizDeck) => passText(deck) + (deck.nextAt ? `. ${after(deck.nextAt)}` : '');

export function Quiz({ user, slug }: { user: SessionUser; slug?: string }) {
	if (!slug) return <DeckList user={user} />;
	return user.role === 'student' ? <Round key={slug} slug={slug} /> : <CardList slug={slug} />;
}

function DeckList({ user }: { user: SessionUser }) {
	const decks = useQuery(quizQueries.all());
	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>Квиз</h1>
					<p>
						Выбери тему и ответь на все карточки колоды. После каждого ответа сразу виден разбор. Квиз засчитан, если
						верных ответов не меньше 80 %. Следующая попытка через час после прошлой.
					</p>
				</div>
			</div>
			<QueryErrorBanner error={decks.error} />
			<section className="card">
				{decks.data?.map(deck => (
					<article className="list-row" key={deck.slug}>
						<div className="grow">
							<h2>
								<a href={`/leetcode/quiz/${deck.slug}`}>{deck.title}</a>
							</h2>
							<p className="small">{cardCount(deck.cardCount)}</p>
						</div>
						<span className={`tag${deck.best === null ? '' : ' good'}`}>{passText(deck)}</span>
						{deck.nextAt ? (
							<span className="tag">{after(deck.nextAt)}</span>
						) : (
							user.role === 'student' && (
								<a
									className="button primary"
									href={`/leetcode/quiz/${deck.slug}`}
									data-tip="Ответить на все карточки этой колоды."
								>
									Начать
								</a>
							)
						)}
					</article>
				))}
			</section>
		</div>
	);
}

function CardList({ slug }: { slug: string }) {
	const round = useQuery(quizQueries.round(slug));
	const cards = useQuery(quizQueries.cards(slug));
	const err = pickQueryError(round.error, cards.error);
	if (!round.data || !cards.data) {
		return <QueryLoading error={err} loadingText="Открываем колоду..." />;
	}
	const isTopka = round.data.chapter.track === 'topka';
	const backHref = isTopka ? chapterHref(round.data.chapter) : '/leetcode/quiz';
	const backLabel = isTopka ? 'К главе' : 'Назад';
	return (
		<div className="stack">
			<div className="heading">
				<div>
					<h1>{round.data.title}</h1>
					<p>{cardCount(cards.data.length)}.</p>
				</div>
				<a className="button" href={backHref} data-tip={isTopka ? 'Вернуться к главе Топки.' : 'Вернуться к списку колод.'}>
					{backLabel}
				</a>
			</div>
			<section className="card">
				{cards.data.map(card => (
					<article className="list-row" key={card.id}>
						<div className="grow stack">
							<h3>{card.prompt}</h3>
							{card.type === 'code' && <Code language={card.language} text={card.code} blank />}
							{card.type !== 'short' && (
								<ul className="quiz-options-list small">
									{card.options.map((option, i) => (
										<li key={i}>
											{i === card.answer ? (
												<strong>{option} (верный)</strong>
											) : (
												<>
													{option}
													{card.optionExplains?.[i] ? `: ${card.optionExplains[i]}` : ''}
												</>
											)}
										</li>
									))}
								</ul>
							)}
							{card.type === 'short' &&
								card.commonMistakes &&
								Object.entries(card.commonMistakes).map(([wrong, catchText]) => (
									<p className="small" key={wrong}>
										Ловушка {wrong}: {catchText}
									</p>
								))}
							{card.type === 'short' && card.wrongHint && (
								<p className="small">Подсказка при ошибке: {card.wrongHint}</p>
							)}
							<p className="small">Ответ: {shown(card)}</p>
							<p className="small">{card.explain}</p>
						</div>
						<span className="tag">{typeLabels[card.type]}</span>
					</article>
				))}
			</section>
		</div>
	);
}

function Round({ slug }: { slug: string }) {
	const qc = useQueryClient();
	const round = useQuery(quizQueries.round(slug));
	const [answeredResults, setAnsweredResults] = useState<QuizCardResult[]>([]);
	const [feedback, setFeedback] = useState<QuizCardResult | null>(null);
	const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
	const [finished, setFinished] = useState(false);
	const [typed, setTyped] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	if (!round.data) {
		return <QueryLoading error={round.error} loadingText="Открываем колоду..." />;
	}

	const isTopka = round.data.chapter.track === 'topka';
	const backHref = isTopka ? chapterHref(round.data.chapter) : '/leetcode/quiz';
	const backLabel = isTopka ? 'К главе' : 'К колодам';
	const chapterSetSlug = round.data.chapter.set;
	const cards = round.data.cards;
	const byId = new Map<string, QuizCardResult>();
	for (const item of round.data.results ?? []) byId.set(item.cardId, item);
	for (const item of answeredResults) byId.set(item.cardId, item);
	const answeredCount = cards.filter(c => byId.has(c.id)).length;
	const nextAt = finished ? attempt?.nextAt : round.data.nextAt;
	const card =
		nextAt || finished
			? undefined
			: feedback
				? cards.find(c => c.id === feedback.cardId)
				: cards.find(c => !byId.has(c.id));
	const cardNumber = card ? cards.indexOf(card) + 1 : 0;

	async function answer(value: string | number) {
		if (!card || busy || feedback) return;
		setBusy(true);
		setError('');
		try {
			const response = await api<QuizAnswerResponse>(`/quiz/${slug}/answer`, {
				method: 'POST',
				body: JSON.stringify({ cardId: card.id, answer: value }),
			});
			setAnsweredResults(prev => [...prev, response.result]);
			setFeedback(response.result);
			if (response.attempt) {
				setAttempt(response.attempt);
				void qc.invalidateQueries({ queryKey: queryKeys.quiz.all, exact: true });
				void qc.invalidateQueries({ queryKey: queryKeys.sets.all });
				void qc.invalidateQueries({ queryKey: queryKeys.topka.all });
				void qc.invalidateQueries({ queryKey: queryKeys.topka.detail(chapterSetSlug) });
				void qc.invalidateQueries({ queryKey: queryKeys.game });
				void qc.invalidateQueries({ queryKey: queryKeys.today.all });
			}
			setTyped('');
		} catch (err) {
			if (err instanceof ApiError && (err.status === 429 || err.status === 409)) {
				setFeedback(null);
				setAnsweredResults([]);
				void round.refetch();
			} else {
				setError(message(err));
			}
		} finally {
			setBusy(false);
		}
	}

	function optionClass(index: number, option: string) {
		if (!feedback) return undefined;
		if (feedback.correct ? index === feedback.given : option === feedback.answer) return 'quiz-option-right';
		if (!feedback.correct && index === feedback.given) return 'quiz-option-wrong';
		return undefined;
	}

	return (
		<div className="stack">
			<div className="heading">
				<div>
					<p className="small">
						{finished && attempt
							? 'Квиз завершён'
							: card
								? `Карточка ${cardNumber} из ${cards.length}`
								: 'Квиз закрыт'}
					</p>
					<h1>{round.data.title}</h1>
				</div>
				<a
					className="button"
					href={backHref}
					data-tip={isTopka ? 'Вернуться к главе Топки. Отвеченные карточки сохранятся.' : 'Вернуться к списку колод. Отвеченные карточки сохранятся.'}
				>
					Закончить
				</a>
			</div>
			{card && (
				<>
					<progress aria-label="Прогресс квиза" value={answeredCount} max={cards.length} />
					<section className="card card-pad stack quiz-card">
						<p className="prose">
							<Terms text={card.prompt} />
						</p>
						{card.type === 'code' && <Code language={card.language} text={card.code} blank />}
						{(card.type === 'choice' || card.type === 'code') && (
							<div className="stack">
								{card.options.map((option, i) => (
									<button
										key={i}
										type="button"
										className={optionClass(i, option)}
										disabled={busy || feedback !== null}
										onClick={event => {
											if (event.detail < 2) void answer(i);
										}}
										data-tip="Выбрать этот вариант ответа."
									>
										{option}
									</button>
								))}
							</div>
						)}
						{card.type === 'short' &&
							(feedback ? (
								<p className="small">
									Твой ответ: <strong>{String(feedback.given)}</strong>
								</p>
							) : (
								<form
									className="row"
									onSubmit={event => {
										event.preventDefault();
										void answer(typed);
									}}
								>
									<label className="grow">
										Твой ответ
										<input
											value={typed}
											onChange={event => setTyped(event.target.value)}
											maxLength={200}
											required
										/>
									</label>
									<button
										type="submit"
										className="primary"
										disabled={busy || !typed.trim()}
										data-tip="Записать ответ и проверить его."
									>
										Ответить
									</button>
								</form>
							))}
						{error && (
							<p className="error" role="alert">
								{error}
							</p>
						)}
						{feedback && (
							<div className={`quiz-feedback ${feedback.correct ? 'pass' : 'fail'}`} role="status">
								<div className="row spread">
									<span className={`tag ${feedback.correct ? 'good' : 'hard'}`}>
										{feedback.correct ? 'Верно' : 'Ошибка'}
									</span>
									{!feedback.correct && (
										<span className="small">
											Правильный ответ: <strong>{feedback.answer}</strong>
										</span>
									)}
								</div>
								{!feedback.correct && feedback.mistake && (
									<div className="quiz-block">
										<strong>Где ошибка</strong>
										<p className="prose">
											<Terms text={feedback.mistake} />
										</p>
									</div>
								)}
								<div className="quiz-block">
									<strong>Как прийти к ответу</strong>
									<p className="prose">
										<Terms text={feedback.explain} />
									</p>
								</div>
								<button
									type="button"
									className="primary"
									onClick={() => {
										setFeedback(null);
										if (attempt) setFinished(true);
									}}
									data-tip={attempt ? 'Показать итоговый результат колоды.' : 'Перейти к следующей карточке.'}
								>
									{attempt ? 'Показать итог' : 'Дальше'}
								</button>
							</div>
						)}
					</section>
				</>
			)}
			{nextAt && (
				<section className="card card-pad stack" role="status">
					{attempt && (
						<h2>
							Верных ответов: {attempt.correct} из {attempt.total}.{' '}
							{attempt.passed ? 'Квиз засчитан.' : 'Квиз не засчитан.'}
						</h2>
					)}
					{attempt && !attempt.passed && (
						<p>Нужно не меньше 80 % верных ответов. Ниже разбор всех карточек. Перечитай главу.</p>
					)}
					<p>{after(nextAt)}.</p>
					<a href={backHref}>{backLabel}</a>
				</section>
			)}
			{finished && attempt && (
				<section className="card">
					{attempt.results.map(result => {
						const item = cards.find(c => c.id === result.cardId);
						if (!item) return null;
						return (
							<article className="list-row" key={item.id}>
								<div className="grow stack">
									<h3>
										<Terms text={item.prompt} />
									</h3>
									{item.type === 'code' && <Code language={item.language} text={item.code} blank />}
									<p className="small">Твой ответ: {formatGiven(item, result.given)}</p>
									<p className="small">Правильный ответ: {result.answer}</p>
									{!result.correct && result.mistake && (
										<p className="small">
											<strong>Где ошибка:</strong> <Terms text={result.mistake} />
										</p>
									)}
									<p className="small">
										<strong>Как прийти к ответу:</strong> <Terms text={result.explain} />
									</p>
								</div>
								<span className={`tag ${result.correct ? 'good' : 'hard'}`}>{result.correct ? 'Верно' : 'Ошибка'}</span>
							</article>
						);
					})}
				</section>
			)}
		</div>
	);
}
