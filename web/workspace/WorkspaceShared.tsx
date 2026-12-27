import { useState, type CSSProperties, type ReactNode } from 'react';
import type { Attempt, ContestVerdict, SubmissionItem } from '../../shared/leetcode';
import { message } from '../api';
import { Code } from '../Code';
import { diffLines } from '../diff';
import { isUnauthorized, loginHref } from '../query';
import { failures } from '../Runner';
import { Terms } from '../Terms';

export const EMPTY_DIAGNOSTICS = [] as const;

export const understandingLabels = {
	needs_practice: 'Нужно потренироваться',
	with_help: 'Решил с подсказкой',
	independent: 'Решил сам',
};

export const noteFields = [
	{ key: 'idea', label: 'Основная идея' },
	{ key: 'correctness', label: 'Почему это работает' },
	{ key: 'edgeCases', label: 'Крайние случаи' },
	{ key: 'mistakes', label: 'Ошибки и выводы' },
] as const;

export function verdictText(item: ContestVerdict): string {
	return item.verdict === 'accepted'
		? 'Принято'
		: `${failures[item.verdict]} ${item.test}${item.error ? `: ${item.error}` : ''}`;
}

export function WorkspaceLoading({
	error,
	loadingText = 'Открываем задачу...',
}: {
	error: unknown;
	loadingText?: string;
}) {
	return (
		<p role="status">
			{error ? message(error) : loadingText}
			{isUnauthorized(error) && (
				<>
					{' '}
					<a href={loginHref()}>Войти снова</a>
				</>
			)}
		</p>
	);
}

export function QueryErrorBanner({ error }: { error: unknown }) {
	if (!error) return null;
	return (
		<p className="error" role="alert">
			{message(error)}
			{isUnauthorized(error) && (
				<>
					{' '}
					<a href={loginHref()}>Войти снова</a>
				</>
			)}
		</p>
	);
}

export function Panes({ left, right }: { left: ReactNode; right: ReactNode }) {
	const [split, setSplit] = useState(() => {
		try {
			return Number(localStorage.getItem('leetcode:panes')) || 50;
		} catch {
			return 50;
		}
	});
	function move(value: number) {
		const next = Math.round(Math.min(75, Math.max(25, value)));
		setSplit(next);
		try {
			localStorage.setItem('leetcode:panes', String(next));
		} catch {
			/* Keep split width in memory for this page. */
		}
	}
	return (
		<div className="panes" style={{ '--split': `${split}%` } as CSSProperties}>
			<div className="pane">{left}</div>
			<div
				className="divider"
				role="separator"
				aria-label="Граница панелей"
				aria-orientation="vertical"
				aria-valuenow={split}
				aria-valuemin={25}
				aria-valuemax={75}
				tabIndex={0}
				onKeyDown={event => {
					const step = event.key === 'ArrowLeft' ? -5 : event.key === 'ArrowRight' ? 5 : 0;
					if (step) {
						event.preventDefault();
						move(split + step);
					}
				}}
				onPointerDown={event => {
					event.preventDefault();
					event.currentTarget.setPointerCapture(event.pointerId);
				}}
				onPointerMove={event => {
					if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
					const box = event.currentTarget.parentElement!.getBoundingClientRect();
					move(((event.clientX - box.left - 9) / box.width) * 100);
				}}
			/>
			<div className="pane">{right}</div>
		</div>
	);
}

/** Progressive hint reveal accordion for set tasks. Keeps unrevealed hints out of the DOM. */
export function HintsPanel({ hints }: { hints: readonly string[] }) {
	const [revealed, setRevealed] = useState(0);
	if (hints.length === 0) return null;
	return (
		<section className="card card-pad stack hints-panel" aria-label="Подсказки">
			<div className="row spread">
				<h2>Подсказки</h2>
				<span className="small">
					Открыто {revealed} из {hints.length}
				</span>
			</div>
			{revealed > 0 && (
				<ol className="messages" aria-label="Открытые подсказки">
					{hints.slice(0, revealed).map((hint, index) => (
						<li key={index} className="hint-item">
							<strong>Подсказка {index + 1}</strong>
							<p className="prose">
								<Terms text={hint} />
							</p>
						</li>
					))}
				</ol>
			)}
			<div className="row">
				{revealed < hints.length && (
					<button
						type="button"
						onClick={() => setRevealed(count => Math.min(hints.length, count + 1))}
						data-tip="Открыть следующую подсказку по задаче."
					>
						Показать подсказку {revealed + 1} из {hints.length}
					</button>
				)}
				{revealed > 0 && (
					<button type="button" onClick={() => setRevealed(0)} data-tip="Скрыть все открытые подсказки.">
						Скрыть подсказки
					</button>
				)}
			</div>
		</section>
	);
}

/** Zero-regex line-by-line code diff viewer. */
export function LineDiffView({
	before,
	after,
	label = 'Сравнение кода',
}: {
	before: string;
	after: string;
	label?: string;
}) {
	const lines = diffLines(before, after);
	const hasChanges = lines.some(line => line.kind !== 'same');
	if (!hasChanges) {
		return <p className="small">Код не изменился.</p>;
	}
	return (
		<div className="diff-view" role="region" aria-label={label}>
			<pre>
				<code>
					{lines.map((line, i) => (
						<span key={i} className={`diff-line diff-${line.kind}`}>
							<span className="diff-gutter" aria-hidden="true">
								{line.oldLine ?? ''}
							</span>
							<span className="diff-gutter" aria-hidden="true">
								{line.newLine ?? ''}
							</span>
							<span className="diff-sign" aria-hidden="true">
								{line.kind === 'del' ? '-' : line.kind === 'add' ? '+' : ' '}
							</span>
							<span className="diff-text">{line.text}</span>
						</span>
					))}
				</code>
			</pre>
		</div>
	);
}

/** Compares two consecutive saved attempts (code plus changed explanation fields). */
export function AttemptDiff({ previous, current }: { previous: Attempt; current: Attempt }) {
	const prevApproach = previous.document.approaches[0];
	const currApproach = current.document.approaches[0];
	const textComparisons: { label: string; before: string; after: string }[] = [
		{ label: 'Общие заметки', before: previous.document.notes, after: current.document.notes },
		...noteFields.map(field => ({
			label: field.label,
			before: prevApproach?.[field.key] ?? '',
			after: currApproach?.[field.key] ?? '',
		})),
		{ label: 'Время', before: prevApproach?.timeComplexity ?? '', after: currApproach?.timeComplexity ?? '' },
		{ label: 'Память', before: prevApproach?.spaceComplexity ?? '', after: currApproach?.spaceComplexity ?? '' },
	].filter(item => item.before !== item.after);

	return (
		<section className="card card-pad stack" aria-label="Сравнение попыток">
			<h3>
				Сравнение попыток: {new Date(previous.savedAt ?? previous.updatedAt).toLocaleString('ru-RU')} →{' '}
				{new Date(current.savedAt ?? current.updatedAt).toLocaleString('ru-RU')}
			</h3>
			<LineDiffView before={prevApproach?.code ?? ''} after={currApproach?.code ?? ''} label="Сравнение кода попыток" />
			{textComparisons.map(item => (
				<div key={item.label} className="stack">
					<strong>{item.label}</strong>
					<LineDiffView before={item.before} after={item.after} label={`Сравнение: ${item.label}`} />
				</div>
			))}
		</section>
	);
}

/** Read-only clickable submission list with exact code viewer and optional previous-submission diff. */
export function SubmissionHistory({ submissions }: { submissions: readonly SubmissionItem[] }) {
	const [openIndex, setOpenIndex] = useState<number | null>(null);
	const [diffIndex, setDiffIndex] = useState<number | null>(null);
	const [copyNote, setCopyNote] = useState('');

	return (
		<section className="card card-pad stack">
			<h2>Отправки</h2>
			{submissions.length > 0 ? (
				<ol className="messages" aria-label="Отправки">
					{submissions.map((item, index) => {
						const hasCode = typeof item.code === 'string';
						const expanded = openIndex === index;
						const prevCode = index > 0 ? submissions[index - 1].code : undefined;
						const canDiff = hasCode && typeof prevCode === 'string';
						const showingDiff = diffIndex === index && canDiff;
						const summary = `${new Date(item.createdAt).toLocaleTimeString('ru-RU')} ${verdictText(item)}`;
						return (
							<li key={index} className={item.verdict === 'accepted' ? 'pass' : 'fail'}>
								{hasCode ? (
									<>
										<button
											type="button"
											className="submission-toggle"
											aria-expanded={expanded}
											onClick={() => {
												setCopyNote('');
												setOpenIndex(prev => (prev === index ? null : index));
												if (expanded && diffIndex === index) setDiffIndex(null);
											}}
											data-tip="Показать или скрыть отправленный код."
										>
											<span>{summary}</span>
											<span className="small">{expanded ? 'Скрыть код' : 'Код'}</span>
										</button>
										{expanded && (
											<div className="stack submission-code" aria-label={`Код отправки ${index + 1}`}>
												<div className="row">
													<button
														type="button"
														onClick={async () => {
															try {
																await navigator.clipboard.writeText(item.code ?? '');
																setCopyNote('Код скопирован.');
															} catch {
																setCopyNote('Выдели и скопируй код вручную.');
															}
														}}
														data-tip="Скопировать код этой отправки."
													>
														Скопировать код
													</button>
													{canDiff && (
														<button
															type="button"
															aria-pressed={showingDiff}
															onClick={() => setDiffIndex(prev => (prev === index ? null : index))}
															data-tip="Сравнить с предыдущей отправкой."
														>
															{showingDiff ? 'Показать код целиком' : 'Сравнить с прошлой'}
														</button>
													)}
													{copyNote && <span role="status">{copyNote}</span>}
												</div>
												{showingDiff ? (
													<LineDiffView before={prevCode!} after={item.code!} label={`Сравнение отправки ${index + 1}`} />
												) : (
													<Code language="python" text={item.code!} />
												)}
											</div>
										)}
									</>
								) : (
									summary
								)}
							</li>
						);
					})}
				</ol>
			) : (
				<p>Отправок пока нет.</p>
			)}
		</section>
	);
}
