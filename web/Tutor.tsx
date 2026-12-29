import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, X } from 'lucide-react';
import type { Page, TutorEvent, TutorKind, TutorMessage } from '../shared/leetcode';
import { api, apiError, message, send } from './api';
import { Answer, QuoteText } from './Answer';
import { Dictation } from './Dictation';
import { highlightIn, watchSelection } from './lessonTools';
import { queryKeys, tutorQueries } from './query';

const wide = () => matchMedia('(min-width: 1400px)').matches;

function remember(open: boolean) {
	try {
		if (open) localStorage.setItem('leetcode:tutor', 'open');
		else localStorage.removeItem('leetcode:tutor');
	} catch {
		/* The panel stays available on this page. */
	}
}

function stored(): boolean {
	try {
		return localStorage.getItem('leetcode:tutor') === 'open';
	} catch {
		return false;
	}
}

function splitSseFrames(buffer: string): { frames: string[]; rest: string } {
	const normalized = buffer.replaceAll('\r\n', '\n');
	const parts = normalized.split('\n\n');
	const rest = parts.pop() ?? '';
	return { frames: parts, rest };
}

function said(body: string, quote: string | null) {
	return (
		<>
			{quote && (
				<blockquote>
					<QuoteText text={quote} />
				</blockquote>
			)}
			<p className="prose">{body}</p>
		</>
	);
}

// Student-only AI tutor chat. Pages render this component only for the student role.
export function Tutor({
	context,
	title,
	flush,
	lesson,
	evaluate,
}: {
	context: { kind: TutorKind; id: string };
	title: string;
	flush?: (() => Promise<unknown> | undefined) | undefined;
	lesson?: RefObject<HTMLElement | null> | undefined;
	evaluate?: boolean | undefined;
}) {
	const qc = useQueryClient();
	const bridge = lesson !== undefined;
	const path = `/tutor/messages?kind=${context.kind}&id=${encodeURIComponent(context.id)}`;
	const queryKey = queryKeys.tutor.messages(context.kind, context.id);

	const dialog = useRef<HTMLDialogElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const input = useRef<HTMLTextAreaElement>(null);
	const log = useRef<HTMLDivElement>(null);

	const [initialOpen] = useState(() => stored() && wide());
	const [open, setOpen] = useState(initialOpen);
	const [text, setText] = useState('');
	const [error, setError] = useState('');
	const [status, setStatus] = useState('');
	const [marked, setMarked] = useState('');
	const [pending, setPending] = useState<{
		body: string;
		quote: string | null;
		answer: string;
		thinking?: boolean;
	} | null>(null);

	const busy = useRef(false);
	const loadingOlderRef = useRef(false);
	const unmount = useRef<AbortController | null>(null);
	const activeReader = useRef<ReadableStreamDefaultReader<string> | null>(null);

	const [older, setOlder] = useState<TutorMessage[]>([]);
	const [next, setNext] = useState<number | null>();
	const [loadingOlder, setLoadingOlder] = useState(false);

	const messagesQuery = useQuery({
		...tutorQueries.messages(context.kind, context.id),
		enabled: open,
	});

	const items = [...(messagesQuery.data?.items ?? []), ...older].reverse();
	const nextOffset = next === undefined ? messagesQuery.data?.nextOffset : next;

	function show() {
		const el = dialog.current;
		if (!el) return;
		if (wide()) el.show();
		else el.showModal();
		setOpen(true);
		remember(true);
		input.current?.focus();
	}

	useEffect(() => {
		// The open attribute restores a docked panel without moving focus away from the page.
		if (initialOpen) {
			dialog.current?.setAttribute('open', '');
		}
		// A docked panel is not modal, so close it when the viewport becomes narrow.
		const query = matchMedia('(min-width: 1400px)');
		const narrow = () => {
			if (!query.matches) dialog.current?.close();
		};
		query.addEventListener('change', narrow);
		return () => query.removeEventListener('change', narrow);
	}, [initialOpen]);

	const explain = useEffectEvent((selected: string) => {
		if (busy.current) return;
		if (!dialog.current?.open) show();
		void ask('Объясни эту часть.', selected);
	});

	useEffect(() => (lesson ? watchSelection(lesson, selected => explain(selected)) : undefined), [lesson]);

	function highlight(quote: string) {
		const el = dialog.current;
		if (el?.matches(':modal')) el.close();
		const root = lesson?.current;
		setMarked(root && highlightIn(root, quote) ? 'Отрывок выделен в уроке.' : 'Этого отрывка нет в тексте урока.');
	}

	useEffect(() => {
		const controller = new AbortController();
		unmount.current = controller;
		return () => {
			controller.abort();
			void activeReader.current?.cancel().catch(() => {});
		};
	}, []);

	useEffect(() => {
		log.current?.scrollTo({ top: log.current.scrollHeight });
	}, [messagesQuery.data, pending]);

	async function loadOlder() {
		const controller = unmount.current;
		if (!controller || loadingOlderRef.current || nextOffset === null || nextOffset === undefined) return;
		loadingOlderRef.current = true;
		setLoadingOlder(true);
		try {
			const page = await api<Page<TutorMessage>>(`${path}&offset=${nextOffset}`, { signal: controller.signal });
			if (controller.signal.aborted) return;
			setOlder(prev => [...prev, ...page.items]);
			setNext(page.nextOffset);
		} catch (err) {
			if (!controller.signal.aborted) setError(message(err));
		} finally {
			loadingOlderRef.current = false;
			if (!controller.signal.aborted) setLoadingOlder(false);
		}
	}

	async function ask(body: string, quote: string | null, evaluateFlag?: true) {
		const controller = unmount.current;
		if (!controller || busy.current) return;
		busy.current = true;
		const fromInput = quote === null && !evaluateFlag;
		if (fromInput) setText('');
		setPending({ body, quote, answer: '' });
		setError('');
		setStatus('Репетитор пишет.');
		try {
			await flush?.();
			if (controller.signal.aborted) return;
			const response = await send('/tutor/messages', {
				method: 'POST',
				body: JSON.stringify({ kind: context.kind, id: context.id, message: body, quote, evaluate: evaluateFlag }),
				signal: controller.signal,
			});
			if (!response.ok) throw await apiError(response);
			if (!response.body) throw new Error('Ответ прервался. Отправь сообщение ещё раз.');
			const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
			activeReader.current = reader;
			let buffer = '';
			let answer = '';
			let end: TutorEvent | undefined;
			while (!end) {
				const chunk = await reader.read().catch(() => null);
				if (controller.signal.aborted) return;
				if (!chunk || chunk.done) break;
				const parsed = splitSseFrames(buffer + chunk.value);
				buffer = parsed.rest;
				for (const frame of parsed.frames) {
					for (const line of frame.split('\n')) {
						if (!line.startsWith('data:')) continue;
						const event = JSON.parse(line.slice(5)) as TutorEvent;
						if ('delta' in event) {
							answer += event.delta;
							setPending({ body, quote, answer });
						} else if ('thinking' in event) {
							const currentAnswer = answer;
							setPending(value => (value?.thinking ? value : { body, quote, answer: currentAnswer, thinking: true }));
						} else {
							end = event;
						}
					}
				}
			}
			if (controller.signal.aborted) return;
			if (!end) throw new Error('Ответ прервался. Отправь сообщение ещё раз.');
			if ('error' in end) throw new Error(end.error.message);
			const updated = await api<Page<TutorMessage>>(path, { signal: controller.signal });
			if (controller.signal.aborted) return;
			qc.setQueryData(queryKey, updated);
			setOlder([]);
			setNext(undefined);
			setStatus('Репетитор ответил.');
		} catch (err) {
			if (controller.signal.aborted) return;
			if (fromInput) setText(value => value || body);
			setError(message(err));
			setStatus('');
		} finally {
			activeReader.current = null;
			busy.current = false;
			if (!controller.signal.aborted) setPending(null);
		}
	}

	const queryError = messagesQuery.error ? message(messagesQuery.error) : '';

	return (
		<>
			<button
				ref={trigger}
				type="button"
				aria-expanded={open}
				aria-controls="tutor"
				onClick={() => (open ? dialog.current?.close() : show())}
				data-tip="Открыть или закрыть чат с ИИ-репетитором."
			>
				<Bot size={18} />
				Спросить ИИ
			</button>
			{evaluate && (
				<button
					type="button"
					onClick={() => {
						if (!dialog.current?.open) show();
						void ask('Оцени моё решение.', null, true);
					}}
					data-tip="Попросить ИИ-репетитора оценить твой код и заметки."
				>
					Оценить решение с ИИ
				</button>
			)}
			<dialog
				id="tutor"
				ref={dialog}
				aria-labelledby="tutor-title"
				onClose={() => {
					setOpen(false);
					remember(false);
					trigger.current?.focus();
				}}
				onKeyDown={event => {
					if (event.key === 'Escape') {
						event.preventDefault();
						dialog.current?.close();
					}
				}}
			>
				<header className="tutor-head">
					<div>
						<h2 id="tutor-title">ИИ-репетитор</h2>
						<p>{title}</p>
					</div>
					<button type="button" className="icon-button" onClick={() => dialog.current?.close()} aria-label="Закрыть" data-tip="Закрыть чат.">
						<X size={18} />
					</button>
				</header>
				<div className="tutor-log" ref={log}>
					{nextOffset !== null && nextOffset !== undefined && (
						<button type="button" disabled={loadingOlder} onClick={() => void loadOlder()} data-tip="Загрузить более ранние сообщения.">
							Более ранние сообщения
						</button>
					)}
					<ol className="messages" aria-label="Сообщения">
						{items.map(m => (
							<li key={m.id} className={m.author === 'student' ? 'feedback student' : undefined}>
								<small>
									{m.author === 'assistant' ? 'Репетитор' : 'Ты'} - {new Date(m.createdAt).toLocaleString('ru-RU')}
								</small>
								{m.author === 'student' ? (
									said(m.body, m.quote)
								) : (
									<Answer text={m.body} streaming={false} {...(bridge ? { highlight } : {})} />
								)}
							</li>
						))}
						{pending && (
							<>
								<li className="feedback student">
									<small>Ты</small>
									{said(pending.body, pending.quote)}
								</li>
								<li aria-busy="true">
									<small>Репетитор</small>
									{pending.thinking && !pending.answer ? (
										<p className="empty">Репетитор думает.</p>
									) : (
										<Answer text={pending.answer} streaming />
									)}
								</li>
							</>
						)}
					</ol>
					{messagesQuery.data && !items.length && !pending && (
						<p className="empty">Спроси об этой странице. Репетитор даёт подсказки, а не полные решения.</p>
					)}
					{(error || queryError) && (
						<p className="error" role="alert">
							{error || queryError}
						</p>
					)}
				</div>
				<form
					className="tutor-compose"
					onSubmit={event => {
						event.preventDefault();
						input.current?.focus();
						void ask(text, null);
					}}
				>
					<label>
						Сообщение
						<textarea
							aria-label="Сообщение"
							ref={input}
							value={text}
							onChange={event => setText(event.target.value)}
							maxLength={4000}
							required
							onKeyDown={event => {
								if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
									event.preventDefault();
									event.currentTarget.form?.requestSubmit();
								}
							}}
						/>
						<Dictation />
					</label>
					<div className="row spread">
						<small>Отвечает Gemini от Google. Родитель не может читать этот чат.</small>
						<button type="submit" className="primary" disabled={Boolean(pending)} data-tip="Отправить сообщение ИИ-репетитору.">
							Отправить
						</button>
					</div>
				</form>
				<p role="status" className="sr-only">
					{status}
				</p>
			</dialog>
			{bridge && (
				<p role="status" aria-label="Выделение в уроке" className="sr-only">
					{marked}
				</p>
			)}
		</>
	);
}
