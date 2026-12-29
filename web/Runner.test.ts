import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as python from './python';
import type { Diagnostic, PythonMode } from './python';
import { usePythonLint } from './Runner';

interface LintProps {
	code: string;
	live: boolean;
	mode: PythonMode;
	paused: boolean;
}

class StubIFrameElement {}

function createMinimalDom() {
	const doc = {
		nodeType: 9,
		documentElement: {},
		body: null,
		activeElement: null,
		defaultView: { HTMLIFrameElement: StubIFrameElement },
		createElement: () => ({ style: {}, setAttribute: () => {}, removeAttribute: () => {} }),
		addEventListener: () => {},
		removeEventListener: () => {},
	};
	const container = {
		nodeType: 1,
		tagName: 'DIV',
		nodeName: 'DIV',
		ownerDocument: doc,
		children: [],
		childNodes: [],
		firstChild: null,
		lastChild: null,
		addEventListener: () => {},
		removeEventListener: () => {},
		appendChild: () => {},
		removeChild: () => {},
		insertBefore: () => {},
		contains: () => false,
	};
	return { doc, container: container as unknown as Element };
}

describe('usePythonLint', () => {
	let root: Root | null = null;

	beforeEach(() => {
		vi.useFakeTimers();
		vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
		vi.stubGlobal('HTMLIFrameElement', StubIFrameElement);
		const { doc, container } = createMinimalDom();
		vi.stubGlobal('window', globalThis);
		vi.stubGlobal('document', doc);
		root = createRoot(container);
	});

	afterEach(async () => {
		if (root) {
			const current = root;
			root = null;
			await act(async () => {
				current.unmount();
			});
		}
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	async function mountHook(initial: LintProps) {
		let latest: ReturnType<typeof usePythonLint> | undefined;
		function Probe(props: LintProps) {
			latest = usePythonLint(props);
			return null;
		}
		const render = async (props: LintProps) => {
			await act(async () => {
				root?.render(createElement(Probe, props));
			});
			if (!latest) throw new Error('expected hook output');
			return latest;
		};
		const first = await render(initial);
		return {
			render,
			current: () => {
				if (!latest) throw new Error('expected hook output');
				return latest;
			},
			first,
		};
	}

	it('returns a stable empty diagnostics reference across renders while disabled', async () => {
		const checkSpy = vi.spyOn(python, 'checkCode').mockResolvedValue([]);
		const hook = await mountHook({ code: '', live: true, mode: 'call', paused: false });
		const firstEmpty = hook.first.diagnostics;
		expect(firstEmpty).toEqual([]);

		const second = await hook.render({ code: '   \n\t', live: true, mode: 'call', paused: false });
		expect(second.diagnostics).toBe(firstEmpty);

		const third = await hook.render({ code: 'x = 1', live: false, mode: 'call', paused: false });
		expect(third.diagnostics).toBe(firstEmpty);
		expect(checkSpy).not.toHaveBeenCalled();
	});

	it.each([
		{
			name: 'clearing code and pasting new code before the 400 ms debounce',
			disable: { code: '', live: true, mode: 'call' as const, paused: false },
			reenable: { code: 'x = 1', live: true, mode: 'call' as const, paused: false },
		},
		{
			name: 'toggling live off and back on before the 400 ms debounce',
			disable: { code: 'x = bad', live: false, mode: 'call' as const, paused: false },
			reenable: { code: 'x = bad', live: true, mode: 'call' as const, paused: false },
		},
	])('clears stale diagnostics on enabled true -> false -> true: $name', async ({ disable, reenable }) => {
		const staleDiag: Diagnostic = {
			line: 1,
			column: 5,
			code: 'F821',
			message: 'Строка 1: неизвестное имя `bad`.',
		};
		const freshDiag: Diagnostic = {
			line: 1,
			column: 1,
			code: 'F841',
			message: 'Строка 1: переменная `x` не используется.',
		};
		const checkSpy = vi
			.spyOn(python, 'checkCode')
			.mockResolvedValueOnce([staleDiag])
			.mockResolvedValueOnce([freshDiag]);

		const hook = await mountHook({ code: 'x = bad', live: true, mode: 'call', paused: false });
		const emptyRef = hook.first.diagnostics;
		expect(emptyRef).toEqual([]);

		await act(async () => {
			await vi.advanceTimersByTimeAsync(400);
		});
		expect(checkSpy).toHaveBeenCalledTimes(1);
		expect(hook.current().diagnostics).toEqual([staleDiag]);

		const disabled = await hook.render(disable);
		expect(disabled.diagnostics).toBe(emptyRef);

		const reenabled = await hook.render(reenable);
		expect(reenabled.diagnostics).toBe(emptyRef);
		expect(checkSpy).toHaveBeenCalledTimes(1);

		await act(async () => {
			await vi.advanceTimersByTimeAsync(400);
		});
		expect(checkSpy).toHaveBeenCalledTimes(2);
		expect(hook.current().diagnostics).toEqual([freshDiag]);
	});
});
