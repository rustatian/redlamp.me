import { message } from './api';
import { isUnauthorized, loginHref } from './query';

export function QueryLoading({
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

export function QueryErrorBanner({
	error,
	onRetry,
	retryTip,
}: {
	error: unknown;
	onRetry?: () => void;
	retryTip?: string;
}) {
	if (!error) return null;
	return (
		<p className="error" role="alert">
			{message(error)}
			{isUnauthorized(error) ? (
				<>
					{' '}
					<a href={loginHref()}>Войти снова</a>
				</>
			) : onRetry ? (
				<>
					{' '}
					<button onClick={onRetry} data-tip={retryTip}>
						Попробовать снова
					</button>
				</>
			) : null}
		</p>
	);
}
