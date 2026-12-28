import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Mic, Square } from 'lucide-react';
import { api, message } from './api';

const LIMIT = 100;

function recordingMime(): string | null {
	if (typeof MediaRecorder === 'undefined') return null;
	for (const type of ['audio/webm;codecs=opus', 'audio/webm']) {
		if (MediaRecorder.isTypeSupported(type)) return type;
	}
	return null;
}

function endsWithNonSpace(text: string): boolean {
	if (!text.length) return false;
	return text[text.length - 1].trim().length > 0;
}

function startsWithNonSpace(text: string): boolean {
	if (!text.length) return false;
	return text[0].trim().length > 0;
}

// Inserts text at the cursor with spaces around adjacent words and dispatches input so React updates.
function insertText(field: HTMLTextAreaElement, text: string) {
	const { selectionStart: start, selectionEnd: end, value } = field;
	const prefix = endsWithNonSpace(value.slice(0, start)) ? ' ' : '';
	const suffix = startsWithNonSpace(value.slice(end)) ? ' ' : '';
	field.setRangeText(`${prefix}${text}${suffix}`, start, end, 'end');
	field.dispatchEvent(new Event('input', { bubbles: true }));
}

// Records speech and puts the Russian text into the textarea of the same label.
export function Dictation() {
	const [state, setState] = useState<'idle' | 'starting' | 'recording' | 'sending'>('idle');
	const [seconds, setSeconds] = useState(0);
	const [error, setError] = useState('');
	const button = useRef<HTMLButtonElement>(null);
	const recorder = useRef<MediaRecorder | null>(null);

	const stop = () => {
		if (recorder.current?.state === 'recording') recorder.current.stop();
	};
	const textarea = () => button.current?.closest('label')?.querySelector('textarea');

	// React mounts a textarea with the cursor at 0. Moving to the end lets dictation append to saved text.
	useEffect(() => {
		const field = textarea();
		field?.setSelectionRange(field.value.length, field.value.length);
	}, []);

	// Stop active tracks on unmount without sending partial audio.
	useEffect(
		() => () => {
			const current = recorder.current;
			if (current) {
				current.onstop = null;
				current.stream.getTracks().forEach(track => track.stop());
			}
		},
		[],
	);

	useEffect(() => {
		if (state !== 'recording') return;
		const timer = setInterval(() => setSeconds(value => value + 1), 1000);
		return () => clearInterval(timer);
	}, [state]);

	useEffect(() => {
		if (seconds >= LIMIT) stop();
	}, [seconds]);

	async function start() {
		setError('');
		const mimeType = recordingMime();
		if (!mimeType || !navigator.mediaDevices?.getUserMedia) {
			setError('Голосовой ввод не поддерживается в этом браузере.');
			return;
		}
		setState('starting');
		let stream: MediaStream;
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch {
			setError('Разреши доступ к микрофону.');
			setState('idle');
			return;
		}
		if (!button.current) {
			stream.getTracks().forEach(track => track.stop());
			return;
		}
		try {
			const chunks: Blob[] = [];
			const next = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
			next.ondataavailable = event => chunks.push(event.data);
			next.onstop = () => {
				stream.getTracks().forEach(track => track.stop());
				recorder.current = null;
				void send(new Blob(chunks, { type: next.mimeType || mimeType }));
			};
			recorder.current = next;
			next.start();
			setSeconds(0);
			setState('recording');
		} catch {
			stream.getTracks().forEach(track => track.stop());
			recorder.current = null;
			setError('Не удалось запустить запись.');
			setState('idle');
		}
	}

	async function send(audio: Blob) {
		setState('sending');
		try {
			const type = audio.type || 'audio/webm';
			const text = audio.size
				? (await api<{ text: string }>('/dictation', { method: 'POST', headers: { 'Content-Type': type }, body: audio })).text
				: '';
			const field = textarea();
			if (!text) setError('Речь не распознана. Попробуй ещё раз.');
			else if (field) {
				insertText(field, text);
				field.focus();
			}
		} catch (failure) {
			setError(message(failure));
		}
		setState('idle');
	}

	const tip = {
		idle: 'Записать голос и вставить текст в поле.',
		starting: 'Включаем микрофон.',
		recording: 'Остановить запись и вставить текст.',
		sending: 'Распознаём речь.',
	}[state];

	return (
		<>
			<button
				ref={button}
				type="button"
				className="icon-button dictation"
				aria-label="Голосовой ввод"
				aria-pressed={state === 'recording'}
				disabled={state === 'starting' || state === 'sending'}
				onClick={() => (state === 'recording' ? stop() : void start())}
				data-tip={tip}
			>
				{state === 'sending' ? (
					<LoaderCircle size={16} className="spin" />
				) : state === 'recording' ? (
					<>
						<Square size={14} />
						{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
					</>
				) : (
					<Mic size={16} />
				)}
			</button>
			{error && (
				<span className="error" role="alert">
					{error}
				</span>
			)}
		</>
	);
}
