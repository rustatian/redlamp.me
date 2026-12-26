import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, message } from './api';

export function loginHref(): string {
	return `/leetcode/login?return=${encodeURIComponent(location.pathname + location.search)}`;
}

export function useResource<T>(path: string | null, revision = 0) {
	const [result, setResult] = useState<{ path: string; value: T } | null>(null);
	const [error, setError] = useState('');
	const [status, setStatus] = useState<number | null>(null);
	const [version, setVersion] = useState(0);
	const seqRef = useRef(0);
	const reload = useCallback(() => setVersion(value => value + 1), []);
	const setData = useCallback((value: T, at = path) => {
		if (!at) return;
		if (at === path) seqRef.current += 1;
		setResult({ path: at, value });
	}, [path]);
	useEffect(() => {
		const controller = new AbortController();
		const seq = ++seqRef.current;
		setError('');
		setStatus(null);
		if (path) {
			api<T>(path, { signal: controller.signal })
				.then(value => { if (!controller.signal.aborted && seqRef.current === seq) setResult({ path, value }); })
				.catch(error => {
					if (controller.signal.aborted || seqRef.current !== seq) return;
					setError(message(error));
					setStatus(error instanceof ApiError ? error.status : null);
				});
		}
		return () => controller.abort();
	}, [path, version, revision]);
	return { data: result?.path === path ? result.value : null, error, status, unauthorized: status === 401, reload, setData };
}
