import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { Bot, X } from 'lucide-react';
import type { Page, TutorEvent, TutorKind, TutorMessage } from '../shared/leetcode';
import { api, apiError, message, send } from './api';
import { Answer, QuoteText } from './Answer';
import { highlightIn, watchSelection } from './lessonTools';
import { useResource } from './useResource';
import { Dictation } from './Dictation';

const wide = () => matchMedia('(min-width: 1400px)').matches;
function remember(open: boolean) {
	try { if (open) localStorage.setItem('leetcode:tutor', 'open'); else localStorage.removeItem('leetcode:tutor'); } catch { /* The panel stays available on this page. */ }
}
function stored() { try { return localStorage.getItem('leetcode:tutor') === 'open'; } catch { return false; } }
const said = (body: string, quote: string | null) => <>{quote && <blockquote><QuoteText text={quote} /></blockquote>}<p className="prose">{body}</p></>;

// The chat of the student. The pages render it only for the student.
export function Tutor({ context, title, flush, lesson, evaluate }: { context: { kind: TutorKind; id: string }; title: string; flush?: () => Promise<unknown> | undefined; lesson?: RefObject<HTMLElement | null>; evaluate?: boolean }) {
	const bridge = lesson !== undefined, path = `/tutor/messages?kind=${context.kind}&id=${encodeURIComponent(context.id)}`;
	const dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement>(null), input = useRef<HTMLTextAreaElement>(null), log = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false), [text, setText] = useState(''), [error, setError] = useState(''), [status, setStatus] = useState(''), [marked, setMarked] = useState('');
	const [pending, setPending] = useState<{ body: string; quote: string | null; answer: string; thinking?: boolean } | null>(null);
	const busy = useRef(false), loadingOlderRef = useRef(false); // Events from one burst run before React renders, so they see an old state.
	const unmount = useRef(new AbortController()), activeReader = useRef<ReadableStreamDefaultReader<string> | null>(null);
	const [older, setOlder] = useState<TutorMessage[]>([]), [next, setNext] = useState<number | null>(), [loadingOlder, setLoadingOlder] = useState(false);
	const messages = useResource<Page<TutorMessage>>(open ? path : null);
	const items = [...messages.data?.items ?? [], ...older].reverse(), nextOffset = next === undefined ? messages.data?.nextOffset : next;
	function show() {
		if (wide()) dialog.current!.show(); else dialog.current!.showModal();
		setOpen(true); remember(true);
		input.current!.focus();
	}
	useEffect(() => {
		// The open attribute shows the restored panel and keeps the focus on the page. show() runs the dialog focusing steps: https://html.spec.whatwg.org/multipage/interactive-elements.html#dialog-focusing-steps
		if (stored() && wide()) { dialog.current!.setAttribute('open', ''); setOpen(true); }
		// A docked panel is not modal, so it cannot stay over a narrow page.
		const query = matchMedia('(min-width: 1400px)'), narrow = () => { if (!query.matches) dialog.current!.close(); };
		query.addEventListener('change', narrow);
		return () => query.removeEventListener('change', narrow);
	}, []);
	const explain = useEffectEvent((text: string) => {
		if (busy.current) return;
		if (!dialog.current!.open) show();
		void ask('Объясните эту часть.', text);
	});
	useEffect(() => bridge ? watchSelection(lesson!, text => explain(text)) : undefined, [bridge, lesson]);
	function highlight(quote: string) {
		if (dialog.current!.matches(':modal')) dialog.current!.close(); // A modal panel covers the lesson.
		setMarked(highlightIn(lesson!.current!, quote) ? 'Отрывок выделен в уроке.' : 'Этого отрывка нет в тексте урока.');
	}
	useEffect(() => {
		const controller = new AbortController();
		unmount.current = controller;
		return () => {
			controller.abort();
			void activeReader.current?.cancel().catch(() => {});
		};
	}, []);
	useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages.data, pending]);
	async function loadOlder() {
		if (loadingOlderRef.current || nextOffset == null) return;
		loadingOlderRef.current = true;
		setLoadingOlder(true);
		const controller = unmount.current;
		try {
			const page = await api<Page<TutorMessage>>(`${path}&offset=${nextOffset}`, { signal: controller.signal });
			if (controller.signal.aborted) return;
			setOlder(prev => [...prev, ...page.items]);
			setNext(page.nextOffset);
		} catch (error) {
			if (!controller.signal.aborted) setError(message(error));
		} finally {
			loadingOlderRef.current = false;
			if (!controller.signal.aborted) setLoadingOlder(false);
		}
	}
	async function ask(body: string, quote: string | null, evaluate?: true) {
		if (busy.current) return;
		busy.current = true;
		const controller = unmount.current;
		const fromInput = quote === null && !evaluate;
		if (fromInput) setText('');
		setPending({ body, quote, answer: '' }); setError(''); setStatus('Репетитор пишет.');
		try {
			await flush?.(); // A failed flush still sends. The context then has the last saved draft, and the page shows the draft error.
			if (controller.signal.aborted) return;
			const response = await send('/tutor/messages', { method: 'POST', body: JSON.stringify({ kind: context.kind, id: context.id, message: body, quote, evaluate }), signal: controller.signal });
			if (!response.ok) throw await apiError(response);
			const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
			activeReader.current = reader;
			let buffer = '', answer = '', end: TutorEvent | undefined;
			while (!end) {
				const chunk = await reader.read().catch(() => null); // A network error is an interrupted answer.
				if (controller.signal.aborted) return;
				if (!chunk || chunk.done) break;
				const frames = (buffer + chunk.value).split(/\r?\n\r?\n/);
				buffer = frames.pop()!;
				for (const line of frames.flatMap(frame => frame.split(/\r?\n/))) {
					if (!line.startsWith('data:')) continue;
					const event = JSON.parse(line.slice(5)) as TutorEvent;
					if ('delta' in event) setPending({ body, quote, answer: answer += event.delta }); else if ('thinking' in event) setPending(value => value?.thinking ? value : { body, quote, answer, thinking: true }); else end = event;
				}
			}
			if (controller.signal.aborted) return;
			if (!end) throw new Error('Ответ прервался. Отправьте сообщение ещё раз.');
			if ('error' in end) throw new Error(end.error.message);
			// The panel can open in the same event as this call, so `messages` can still have a null path.
			const updated = await api<Page<TutorMessage>>(path, { signal: controller.signal });
			if (controller.signal.aborted) return;
			messages.setData(updated, path); setOlder([]); setNext(undefined);
			setStatus('Репетитор ответил.');
		} catch (error) {
			if (controller.signal.aborted) return;
			if (fromInput) setText(value => value || body);
			setError(message(error));
			setStatus('');
		} finally {
			activeReader.current = null;
			busy.current = false;
			if (!controller.signal.aborted) setPending(null);
		}
	}
	return <>
		<button ref={trigger} aria-expanded={open} aria-controls="tutor" onClick={() => open ? dialog.current!.close() : show()} data-tip="Открыть или закрыть чат с ИИ-репетитором."><Bot size={18} />Спросить ИИ</button>
		{evaluate && <button onClick={() => { if (!dialog.current!.open) show(); void ask('Оцените моё решение.', null, true); }} data-tip="Попросить ИИ-репетитора оценить ваш код и заметки.">Оценить решение с ИИ</button>}
		<dialog id="tutor" ref={dialog} aria-labelledby="tutor-title" onClose={() => { setOpen(false); remember(false); trigger.current?.focus(); }} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); dialog.current!.close(); } }}>
			<header className="tutor-head"><div><h2 id="tutor-title">ИИ-репетитор</h2><p>{title}</p></div><button className="icon-button" onClick={() => dialog.current!.close()} aria-label="Закрыть" data-tip="Закрыть чат."><X size={18} /></button></header>
			<div className="tutor-log" ref={log}>
				{nextOffset != null && <button disabled={loadingOlder} onClick={() => void loadOlder()} data-tip="Загрузить более ранние сообщения.">Более ранние сообщения</button>}
				<ol className="messages" aria-label="Сообщения">
					{items.map(m => <li key={m.id} className={m.author === 'student' ? 'feedback student' : undefined}><small>{m.author === 'assistant' ? 'Репетитор' : 'Вы'} - {new Date(m.createdAt).toLocaleString('ru-RU')}</small>{m.author === 'student' ? said(m.body, m.quote) : <Answer text={m.body} streaming={false} highlight={bridge ? highlight : undefined} />}</li>)}
					{pending && <><li className="feedback student"><small>Вы</small>{said(pending.body, pending.quote)}</li><li aria-busy="true"><small>Репетитор</small>{pending.thinking && !pending.answer ? <p className="empty">Репетитор думает.</p> : <Answer text={pending.answer} streaming />}</li></>}
				</ol>
				{messages.data && !items.length && !pending && <p className="empty">Спросите об этой странице. Репетитор даёт подсказки, а не полные решения.</p>}
				{(error || messages.error) && <p className="error" role="alert">{error || messages.error}</p>}
			</div>
			<form className="tutor-compose" onSubmit={event => { event.preventDefault(); input.current!.focus(); void ask(text, null); }}>
				<label>Сообщение<textarea aria-label="Сообщение" ref={input} value={text} onChange={event => setText(event.target.value)} maxLength={4000} required onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); event.currentTarget.form!.requestSubmit(); } }} /><Dictation /></label>
				<div className="row spread"><small>Отвечает Gemini от Google. Родитель не может читать этот чат.</small><button className="primary" disabled={Boolean(pending)} data-tip="Отправить сообщение ИИ-репетитору.">Отправить</button></div>
			</form>
			<p role="status" className="visually-hidden">{status}</p>
		</dialog>
		{bridge && <p role="status" aria-label="Выделение в уроке" className="visually-hidden">{marked}</p>}
	</>;
}
