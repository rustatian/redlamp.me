import { lazy, Suspense, useEffect, useState } from 'react';
import { ErrorIcon } from '../shell/Icons';
import { useOsAppearance } from '../shell/OsAppearanceContext';

const HolidayGarland = lazy(() =>
	import('./holiday/HolidayScene').then(m => ({ default: m.HolidayGarland })),
);

export function NotFoundPage() {
	const { holiday } = useOsAppearance();
	const [loadHoliday, setLoadHoliday] = useState(() => holiday === 'on');

	useEffect(() => {
		if (holiday === 'on') setLoadHoliday(true);
	}, [holiday]);

	return (
		<div className="desktop desktop-centered">
			{loadHoliday && (
				<Suspense fallback={null}>
					<HolidayGarland />
				</Suspense>
			)}

			<main className="w95-window error-window" aria-labelledby="err-heading">
				<div className="w95-titlebar">
					<div className="w95-title-left">
						<span className="w95-title-text">Ошибка 404 - Файл не найден</span>
					</div>
				</div>
				<div className="dialog-body">
					<div className="error-row">
						<ErrorIcon size={32} className="error-icon" />
						<div>
							<h1 id="err-heading" className="error-title">
								404 - Страница не найдена
							</h1>
							<p className="row-prose">
								Такого адреса на redlamp.me нет. Возможно, файл был перемещён или удалён.
							</p>
						</div>
					</div>
					<div className="dialog-actions">
						<a href="/" className="w95-btn w95-btn-primary">
							ОК (На рабочий стол)
						</a>
					</div>
				</div>
			</main>
		</div>
	);
}
