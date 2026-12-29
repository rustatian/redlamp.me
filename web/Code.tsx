import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import {
	acceptCompletion,
	autocompletion,
	closeCompletion,
	completeFromList,
	ifNotIn,
	selectedCompletion,
	type CompletionContext,
	type CompletionSource,
} from '@codemirror/autocomplete';
import {
	defaultKeymap,
	history,
	historyKeymap,
	indentLess,
	indentMore,
	isolateHistory,
	temporarilySetTabFocusMode,
} from '@codemirror/commands';
import { localCompletionSource, python } from '@codemirror/lang-python';
import { getIndentUnit, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { linter, lintKeymap, setDiagnostics, type Diagnostic as CmDiagnostic } from '@codemirror/lint';
import { Compartment, countColumn, EditorSelection, EditorState, Prec, Transaction } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { classHighlighter } from '@lezer/highlight';
import { message } from './api';
import { highlight } from './highlight';
import { completeCode, formatCode, pythonWords, type Diagnostic, type PythonMode } from './python';

// highlight() escapes all HTML entities and emits only Lezer token span elements.
export function Code({ language, text, blank }: { language: string; text: string; blank?: boolean }) {
	const value = highlight(language, text).html;
	return (
		<pre>
			<code dangerouslySetInnerHTML={{ __html: blank ? value.replaceAll('___', '<mark>___</mark>') : value }} />
		</pre>
	);
}

const hint = 'code-hint';
const lock = new Compartment();
const past = new Compartment();
const prose = ['String', 'FormatString', 'Comment'];

function isIdentChar(ch: string): boolean {
	const code = ch.charCodeAt(0);
	if (code >= 0xa1 && code <= 0xffff) return true;
	return (
		(code >= 48 && code <= 57) ||
		(code >= 65 && code <= 90) ||
		(code >= 97 && code <= 122) ||
		code === 95
	);
}

function isIdentText(text: string): boolean {
	for (let i = 0; i < text.length; i++) {
		if (!isIdentChar(text[i])) return false;
	}
	return true;
}

function scanNameBefore(context: CompletionContext): { from: number; hasDot: boolean } {
	const line = context.state.doc.lineAt(context.pos);
	const offset = context.pos - line.from;
	let start = offset;
	while (start > 0 && isIdentChar(line.text[start - 1])) {
		start--;
	}
	return { from: line.from + start, hasDot: start > 0 && line.text[start - 1] === '.' };
}

const empty = (context: CompletionContext) => ({
	from: scanNameBefore(context).from,
	options: [],
	validFor: isIdentText,
});
const localSource: CompletionSource = context =>
	scanNameBefore(context).hasDot ? empty(context) : localCompletionSource(context);
const wordCompletion = completeFromList(pythonWords());
const wordSource: CompletionSource = context =>
	scanNameBefore(context).hasDot ? empty(context) : wordCompletion(context);

// Jedi completes at the start of the name, counting the column in Unicode code points.
function makeCompletion(getMode: () => PythonMode) {
	const memberSource: CompletionSource = async context => {
		const scan = scanNameBefore(context);
		if (!scan.hasDot) return empty(context);
		const line = context.state.doc.lineAt(scan.from);
		const controller = new AbortController();
		context.addEventListener('abort', () => controller.abort());
		const names = await completeCode(
			context.state.doc.toString(),
			line.number,
			Array.from(line.text.slice(0, scan.from - line.from)).length,
			getMode(),
			controller.signal,
		).catch(() => null);
		return !context.aborted && names
			? { from: scan.from, options: names.map(label => ({ label })), validFor: isIdentText }
			: null;
	};
	return [
		Prec.highest(
			keymap.of([
				{ key: 'Tab', run: acceptCompletion },
				{
					key: 'Enter',
					run: view => {
						const head = view.state.selection.main.head;
						const word = view.state.wordAt(head);
						if (word && view.state.sliceDoc(word.from, head) === selectedCompletion(view.state)?.label) {
							closeCompletion(view);
						}
						return false;
					},
				},
				{
					key: 'Escape',
					run: view => {
						closeCompletion(view);
						return false;
					},
				},
			]),
		),
		autocompletion({ override: [localSource, ifNotIn(prose, wordSource), ifNotIn(prose, memberSource)] }),
		EditorState.phrases.of({ Completions: 'Подсказки' }),
	];
}

// Tab over several lines indents them; otherwise Tab inserts spaces up to the next 4-column stop.
const tab = ({ state, dispatch }: EditorView) => {
	if (state.readOnly) return false;
	if (state.selection.ranges.some(({ from, to }) => state.doc.lineAt(from).number !== state.doc.lineAt(to).number)) {
		return indentMore({ state, dispatch });
	}
	const unit = getIndentUnit(state);
	dispatch(
		state.update(
			state.changeByRange(({ from, to }) => {
				const insert = ' '.repeat(
					unit - (countColumn(state.sliceDoc(state.doc.lineAt(from).from, from), state.tabSize) % unit),
				);
				return { changes: { from, to, insert }, range: EditorSelection.cursor(from + insert.length) };
			}),
			{ scrollIntoView: true, userEvent: 'input' },
		),
	);
	return true;
};

function toCmDiagnostics(state: EditorState, items: readonly Diagnostic[]): CmDiagnostic[] {
	if (items.length === 0 || state.doc.length === 0) return [];
	return items.map(item => {
		const lineNo = Math.min(Math.max(1, item.line), state.doc.lines);
		const line = state.doc.line(lineNo);
		const colOffset = Math.max(0, item.column - 1);
		const from = Math.min(line.from + colOffset, line.to);
		let to = from;
		if (from < line.to) {
			const rest = line.text.slice(from - line.from);
			let end = 0;
			while (end < rest.length && isIdentChar(rest[end])) end++;
			to = from + (end > 0 ? end : 1);
		} else if (line.from < line.to) {
			to = line.to;
		}
		const start = to > from ? from : Math.max(line.from, from - 1);
		return {
			from: start,
			to: Math.max(start, to),
			severity: item.code === null ? 'error' : 'warning',
			message: item.message,
		};
	});
}

const access = (readOnly: boolean, locked: boolean, completion: ReturnType<typeof makeCompletion>) => [
	EditorState.readOnly.of(readOnly || locked),
	EditorView.editable.of(!readOnly && !locked),
	EditorView.contentAttributes.of(readOnly ? { tabindex: '0' } : { 'aria-describedby': hint }),
	readOnly || locked ? [] : completion,
];

// CodeMirror 6 Python editor with 4-space Tab stops, Ruff formatting, @codemirror/lint diagnostics, and keyboard shortcuts.
export function CodeField({
	value,
	readOnly,
	locked = false,
	mode = 'call',
	diagnostics = [],
	onChange,
	onRun,
	onSubmit,
}: {
	value: string;
	readOnly: boolean;
	locked?: boolean | undefined;
	mode?: PythonMode | undefined;
	diagnostics?: readonly Diagnostic[] | undefined;
	onChange: (value: string) => void;
	onRun?: (() => void) | undefined;
	onSubmit?: (() => void) | undefined;
}) {
	const parent = useRef<HTMLDivElement>(null);
	const view = useRef<EditorView>(null);
	const modeRef = useRef<PythonMode>(mode);
	const formatController = useRef<AbortController | null>(null);
	const completionExt = useRef<ReturnType<typeof makeCompletion> | null>(null);

	const [pending, setPending] = useState(false);
	const [error, setError] = useState('');

	useLayoutEffect(() => {
		modeRef.current = mode;
	}, [mode]);

	async function format() {
		const editor = view.current;
		if (!editor || editor.state.readOnly || pending) return;
		const code = editor.state.doc.toString();
		const current = () => view.current === editor && !editor.state.readOnly && editor.state.doc.toString() === code;
		formatController.current?.abort();
		const controller = new AbortController();
		formatController.current = controller;
		setPending(true);
		setError('');
		try {
			const formatted = await formatCode(code, controller.signal);
			if (!controller.signal.aborted && current() && formatted !== code) {
				editor.dispatch({
					changes: { from: 0, to: code.length, insert: formatted },
					annotations: isolateHistory.of('full'),
				});
			}
		} catch (err) {
			if (!controller.signal.aborted && current()) setError(message(err));
		} finally {
			if (view.current === editor) setPending(false);
		}
	}

	const getInitial = useEffectEvent(() => ({ value, readOnly, locked }));
	const handleChange = useEffectEvent((next: string) => onChange(next));
	const handleRun = useEffectEvent(() => {
		if (!onRun) return false;
		onRun();
		return true;
	});
	const handleSubmit = useEffectEvent(() => {
		if (!onSubmit) return false;
		onSubmit();
		return true;
	});
	const triggerFormat = useEffectEvent(() => {
		void format();
	});

	useEffect(() => {
		const host = parent.current;
		if (!host) return;
		const initial = getInitial();
		const completion = (completionExt.current ??= makeCompletion(() => modeRef.current));
		const cspNonce = document.querySelector<HTMLMetaElement>('meta[name="csp-nonce"]')?.nonce;
		const editor = new EditorView({
			parent: host,
			state: EditorState.create({
				doc: initial.value,
				extensions: [
					lineNumbers(),
					past.of(history()),
					EditorView.lineWrapping,
					indentUnit.of('    '),
					python(),
					syntaxHighlighting(classHighlighter),
					linter(null),
					EditorView.domEventHandlers({
						keydown(event, view) {
							if (
								event.altKey &&
								event.shiftKey &&
								!event.ctrlKey &&
								!event.metaKey &&
								event.code === 'KeyF'
							) {
								if (view.state.readOnly) return false;
								event.preventDefault();
								triggerFormat();
								return true;
							}
							return false;
						},
					}),
					keymap.of([
						{ key: 'Escape', run: temporarilySetTabFocusMode },
						{ key: 'Mod-Shift-Enter', run: handleSubmit },
						{ key: 'Ctrl-Shift-Enter', run: handleSubmit },
						{ key: 'Mod-Enter', run: handleRun },
						{ key: 'Ctrl-Enter', run: handleRun },
						...lintKeymap,
						...defaultKeymap,
						...historyKeymap,
						{ key: 'Tab', run: tab, shift: indentLess },
					]),
					EditorView.contentAttributes.of({ 'aria-label': 'Код решения' }),
					...(cspNonce ? [EditorView.cspNonce.of(cspNonce)] : []),
					EditorView.updateListener.of(update => {
						if (update.docChanged) setError('');
						if (update.transactions.some(tr => tr.docChanged && !tr.annotation(Transaction.remote))) {
							handleChange(update.state.doc.toString());
						}
					}),
					lock.of(access(initial.readOnly, initial.locked, completion)),
				],
			}),
		});
		view.current = editor;
		return () => {
			formatController.current?.abort();
			view.current = null;
			editor.destroy();
		};
	}, []);

	useEffect(() => {
		const editor = view.current;
		if (!editor || value === editor.state.doc.toString()) return;
		editor.dispatch({
			changes: { from: 0, to: editor.state.doc.length, insert: value },
			effects: past.reconfigure([]),
			annotations: Transaction.remote.of(true),
		});
		editor.dispatch({ effects: past.reconfigure(history()) });
	}, [value]);

	useEffect(() => {
		const editor = view.current;
		const completion = completionExt.current;
		if (!editor || !completion) return;
		editor.dispatch({ effects: lock.reconfigure(access(readOnly, locked, completion)) });
	}, [readOnly, locked]);

	useEffect(() => {
		const editor = view.current;
		if (!editor) return;
		editor.dispatch(setDiagnostics(editor.state, toCmDiagnostics(editor.state, diagnostics)));
	}, [diagnostics]);

	return (
		<>
			<div className="row">
				Код решения
				{!readOnly && (
					<button
						type="button"
						disabled={locked || pending}
						onClick={() => void format()}
						data-tip="Расставить пробелы и переносы строк в коде по единым правилам (Alt+Shift+F)."
					>
						Форматировать
					</button>
				)}
				{(pending || error) && <p role="status">{pending ? 'Форматируем...' : error}</p>}
			</div>
			<div ref={parent} className="code-field" />
			{!readOnly && (
				<small id={hint}>
					Tab или Enter при открытом списке: вставить выбранное имя. Tab: вставить пробелы. Tab при нескольких
					выделенных строках: сдвинуть их вправо. Shift+Tab: сдвинуть влево. Ctrl/Cmd+Enter: запустить тесты.
					Ctrl/Cmd+Shift+Enter: отправить. Alt+Shift+F: форматировать. Esc и сразу Tab: выйти из поля.
				</small>
			)}
		</>
	);
}
