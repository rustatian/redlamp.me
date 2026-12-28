import { useState, type SubmitEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import { isNotebookPagePath, type SessionUser } from '../shared/leetcode';
import { api, message } from './api';
import { LoginGarland } from './Holiday';
import { useSession } from './src/shell/SessionContext';

export function Login() {
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const location = useLocation();
	const navigate = useNavigate();
	const qc = useQueryClient();
	const { setAuthenticatedUser } = useSession();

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
			qc.clear();
			setAuthenticatedUser(signedIn);
			const target = new URL(new URLSearchParams(location.search).get('return') ?? '', window.location.origin);
			const nextHref = isNotebookPagePath(target.pathname) ? target.pathname + target.search : '/leetcode';
			void navigate(nextHref, { replace: true });
			window.scrollTo(0, 0);
		} catch (err) {
			setError(message(err));
			setBusy(false);
		}
	}

	return (
		<main className="login">
			<div className="logo">
				<span className="logo-mark" aria-hidden="true">
					r.
				</span>
				<strong>redlamp</strong>
			</div>
			<LoginGarland />
			<div>
				<h1>Тетрадь LeetCode</h1>
				<p>Войди, чтобы продолжить обучение.</p>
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
				{error && (
					<p className="error" role="alert">
						{error}
					</p>
				)}
				<button className="primary" disabled={busy} data-tip="Войти с этим именем пользователя и паролем.">
					Войти
				</button>
			</form>
		</main>
	);
}
