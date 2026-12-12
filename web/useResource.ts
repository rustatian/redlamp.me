import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, message } from './api';

export function loginHref(): string {
	return `/leetcode/login?return=${encodeURIComponent(location.pathname + location.search)}`;
}

export function useResource<T>(path: string | null, revision = 0) {
	const [result, setResult] = useState<{ path: string; value: T } | null>(null);
	const [error, setError] = useState('');
	const [status, setStatus] = useState<number | null>(null);
	const [version, setVersion] = useState(0);
	const reload = useCallback(() => setVersion(value => value + 1), []);
	useEffect(() => {
		const controller = new AbortController();
		setError('');
		setStatus(null);
		if (path) {
			api<T>(path, { signal: controller.signal })
				.then(value => { if (!controller.signal.aborted) setResult({ path, value }); })
				.catch(error => {
					if (controller.signal.aborted) return;
					setError(message(error));
					setStatus(error instanceof ApiError ? error.status : null);
				});
		}
		return () => controller.abort();
	}, [path, version, revision]);
	return { data: result?.path === path ? result.value : null, error, status, unauthorized: status === 401, reload, setData: (value: T, at = path) => { if (at) setResult({ path: at, value }); } };
}
