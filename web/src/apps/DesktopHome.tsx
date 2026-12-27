import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import {
	BreadRunIcon,
	GamesFolderIcon,
	LeetCodeIcon,
	MinesweeperIcon,
	PrimeIcon,
	SkiFreeIcon,
	SolitaireIcon,
	WinampIcon,
	WordLadderIcon,
} from '../shell/Icons';
import { useOsAppearance } from '../shell/OsAppearanceContext';
import type { FloatingWindowId } from '../shell/WindowManagerContext';

const HolidayScene = lazy(() => import('./holiday/HolidayScene'));

type DesktopIconAction =
	| { kind: 'route'; href: string }
	| { kind: 'window'; windowId: FloatingWindowId };

interface DesktopIconItem {
	id: string;
	label: string;
	title: string;
	action: DesktopIconAction;
	icon: () => ReactNode;
}

const DESKTOP_ICONS: readonly DesktopIconItem[] = [
	{
		id: 'leetcode',
		label: 'Тетрадь LeetCode',
		title: 'Нажмите, чтобы открыть Тетрадь LeetCode',
		action: { kind: 'route', href: '/leetcode' },
		icon: () => <LeetCodeIcon size={32} />,
	},
	{
		id: 'wordladder',
		label: 'Word Ladder',
		title: 'Нажмите, чтобы открыть Word Ladder: Graph и BFS',
		action: { kind: 'route', href: '/tools/word-ladder' },
		icon: () => <WordLadderIcon size={32} />,
	},
	{
		id: 'prime',
		label: 'Простые множители',
		title: 'Нажмите, чтобы открыть Разложение на простые множители',
		action: { kind: 'route', href: '/tools/prime-factorization' },
		icon: () => <PrimeIcon size={32} />,
	},
	{
		id: 'winamp',
		label: 'Winamp',
		title: 'Нажмите, чтобы запустить Winamp',
		action: { kind: 'window', windowId: 'win-winamp' },
		icon: () => <WinampIcon size={32} />,
	},
	{
		id: 'games',
		label: 'Игры',
		title: 'Нажмите, чтобы открыть папку Игры',
		action: { kind: 'window', windowId: 'win-games' },
		icon: () => <GamesFolderIcon size={32} />,
	},
	{
		id: 'minesweeper',
		label: 'Сапёр',
		title: 'Нажмите, чтобы запустить Сапёр',
		action: { kind: 'window', windowId: 'win-minesweeper' },
		icon: () => <MinesweeperIcon size={32} />,
	},
	{
		id: 'solitaire',
		label: 'Косынка',
		title: 'Нажмите, чтобы запустить Косынку',
		action: { kind: 'window', windowId: 'win-solitaire' },
		icon: () => <SolitaireIcon size={32} />,
	},
	{
		id: 'skifree',
		label: 'SkiFree',
		title: 'Нажмите, чтобы запустить SkiFree',
		action: { kind: 'window', windowId: 'win-skifree' },
		icon: () => <SkiFreeIcon size={32} />,
	},
	{
		id: 'breadrun',
		label: 'Поход за хлебом',
		title: 'Нажмите, чтобы запустить Поход за хлебом',
		action: { kind: 'window', windowId: 'win-breadrun' },
		icon: () => <BreadRunIcon size={32} />,
	},
];

export function DesktopHome({
	onNavigate,
	onOpenWindow,
}: {
	onNavigate: (href: string) => void;
	onOpenWindow: (id: FloatingWindowId) => void;
}) {
	const { holiday } = useOsAppearance();
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [loadHoliday, setLoadHoliday] = useState(() => holiday === 'on');

	useEffect(() => {
		if (holiday === 'on') setLoadHoliday(true);
	}, [holiday]);

	const launch = (item: DesktopIconItem) => {
		setSelectedId(item.id);
		if (item.action.kind === 'route') {
			onNavigate(item.action.href);
		} else {
			onOpenWindow(item.action.windowId);
		}
	};

	return (
		<div
			className="desktop"
			id="desktop"
			onClick={event => {
				if (!(event.target as Element).closest('[data-desktop-icon]')) {
					setSelectedId(null);
				}
			}}
		>
			<nav className="desktop-icons" aria-label="Значки рабочего стола">
				{DESKTOP_ICONS.map(item => (
					<button
						key={item.id}
						type="button"
						className="desktop-icon"
						data-desktop-icon
						data-selected={selectedId === item.id ? 'true' : 'false'}
						title={item.title}
						onClick={event => {
							event.stopPropagation();
							launch(item);
						}}
						onKeyDown={event => {
							if (event.key === 'Enter' || event.key === ' ') {
								event.preventDefault();
								launch(item);
							}
						}}
					>
						{item.icon()}
						<span>{item.label}</span>
					</button>
				))}
			</nav>

			{loadHoliday && (
				<Suspense fallback={null}>
					<HolidayScene />
				</Suspense>
			)}
		</div>
	);
}
