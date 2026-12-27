import { useState, type SubmitEvent } from 'react';
import { isNotebookPagePath, type SessionUser } from '../shared/leetcode';
import { api, message } from './api';
import { LoginGarland, useHolidaySync } from './Holiday';
import { go } from './navigate';
import { useAppearance } from './useAppearance';
import { useSession } from './src/shell/SessionContext';

export function Login() {
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const { setAuthenticatedUser } = useSession();
	useHolidaySync();
	useAppearance();

	async function submit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		setBusy(true);
		setError('');
		try {
			const signedIn = await api<SessionUser>('/session', {
				method: 'POST',
				body: JSON.stringify({
					username: String(form.get('username')).trim(),
					password: form.get('password'),
				}),
			});
			setAuthenticatedUser(signedIn);
			const target = new URL(new URLSearchParams(location.search).get('return') ?? '', location.origin);
			const nextHref = isNotebookPagePath(target.pathname)
				? target.pathname + target.search
				: '/leetcode';
			go(nextHref, true);
		} catch (err) {
			setError(message(err));
			setBusy(false);
		}
	}

	return (
		<main className="login">
			<div className="logo">
				<span className="logo-mark" aria-hidden="true">r.</span>
				<strong>redlamp</strong>
			</div>
			<LoginGarland />
			<div>
				<h1>Тетрадь LeetCode</h1>
				<p>Войдите, чтобы продолжить обучение.</p>
			</div>
			<form className="stack" onSubmit={submit}>
				<label>
					Имя пользователя
					<input name="username" autoComplete="username" required maxLength={40} />
				</label>
				<label>
					Пароль
					<input name="password" type="password" autoComplete="current-password" required maxLength={256} />
				</label>
				{error && <p className="error" role="alert">{error}</p>}
				<button className="primary" disabled={busy} data-tip="Войти с этим именем пользователя и паролем.">
					Войти
				</button>
			</form>
		</main>
	);
}
