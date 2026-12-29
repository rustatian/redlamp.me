import { message } from './api';
import { isUnauthorized, loginHref } from './query';

export function pickQueryError(...errors: unknown[]): unknown {
	for (const err of errors) {
		if (isUnauthorized(err)) return err;
	}
	for (const err of errors) {
		if (err) return err;
	}
	return null;
}

function QueryErrorAction({
	error,
	onRetry,
	retryTip,
}: {
	error: unknown;
	onRetry?: (() => void) | undefined;
	retryTip?: string | undefined;
}) {
	if (!error) return null;
	if (isUnauthorized(error)) {
		return (
			<>
				{' '}
				<a href={loginHref()}>Войти снова</a>
			</>
		);
	}
	if (onRetry) {
		return (
			<>
				{' '}
				<button type="button" onClick={onRetry} data-tip={retryTip}>
					Попробовать снова
				</button>
			</>
		);
	}
	return null;
}

export function QueryLoading({
	error,
	loadingText = 'Открываем задачу...',
	onRetry,
	retryTip,
}: {
	error: unknown;
	loadingText?: string;
	onRetry?: (() => void) | undefined;
	retryTip?: string | undefined;
}) {
	return (
		<p role="status">
			{error ? message(error) : loadingText}
			<QueryErrorAction error={error} onRetry={onRetry} retryTip={retryTip} />
		</p>
	);
}

export function QueryErrorBanner({
	error,
	onRetry,
	retryTip,
}: {
	error: unknown;
	onRetry?: (() => void) | undefined;
	retryTip?: string | undefined;
}) {
	if (!error) return null;
	return (
		<p className="error" role="alert">
			{message(error)}
			<QueryErrorAction error={error} onRetry={onRetry} retryTip={retryTip} />
		</p>
	);
}
