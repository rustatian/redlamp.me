import { useCallback, useRef, useState } from 'react';
import type { PythonMode } from '../python';
import { usePythonLint } from '../Runner';

/** Coordinates debounced Python linting with ref-counted active test/scratchpad runs and Run shortcuts. */
export function useWorkspaceRunner({
	code,
	live,
	mode,
	submitBusy,
}: {
	code: string;
	live: boolean;
	mode: PythonMode;
	submitBusy: boolean;
}) {
	const [activeRuns, setActiveRuns] = useState(0);
	const runActionRef = useRef<(() => void) | null>(null);

	const lint = usePythonLint({
		code,
		live,
		mode,
		paused: submitBusy || activeRuns > 0,
	});

	const handleStartRun = useCallback(() => {
		lint.cancel();
		setActiveRuns(count => count + 1);
	}, [lint.cancel]);

	const handleEndRun = useCallback(() => {
		setActiveRuns(count => Math.max(0, count - 1));
	}, []);

	const registerRun = useCallback((fn: (() => void) | null) => {
		runActionRef.current = fn;
	}, []);

	const triggerRun = useCallback(() => {
		runActionRef.current?.();
	}, []);

	return {
		diagnostics: lint.diagnostics,
		cancelLint: lint.cancel,
		handleStartRun,
		handleEndRun,
		registerRun,
		triggerRun,
	};
}
