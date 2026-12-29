import type { FloatingWindowId } from './WindowManagerContext';

export function StartFlagIcon() {
	return (
		<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
			<rect x="1" y="1" width="6" height="6" fill="#C83228" />
			<rect x="9" y="1" width="6" height="6" fill="#2E8B57" />
			<rect x="1" y="9" width="6" height="6" fill="#1F5CA8" />
			<rect x="9" y="9" width="6" height="6" fill="#D4A017" />
		</svg>
	);
}

export function SnowflakeIcon() {
	return (
		<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
			<g stroke="currentColor" strokeWidth="1.4" strokeLinecap="square">
				<line x1="8" y1="1.5" x2="8" y2="14.5" />
				<line x1="1.5" y1="8" x2="14.5" y2="8" />
				<line x1="3.4" y1="3.4" x2="12.6" y2="12.6" />
				<line x1="12.6" y1="3.4" x2="3.4" y2="12.6" />
			</g>
			<circle cx="8" cy="8" r="1.6" fill="currentColor" />
		</svg>
	);
}

export function ThemeToggleIcon() {
	return (
		<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
			<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
			<path d="M8 2A6 6 0 0 1 8 14Z" fill="currentColor" />
		</svg>
	);
}

export function LeetCodeIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<rect x="1" y="1" width="14" height="14" fill="#C0C0C0" stroke="#000000" strokeWidth="1" />
				<rect x="2" y="2" width="12" height="3" fill="#000080" />
				<rect x="2" y="6" width="12" height="8" fill="#FFFFFF" />
				<path d="M4 8L7 10.5L4 13" fill="none" stroke="#000080" strokeWidth="1.5" />
				<rect x="8" y="11.5" width="4" height="1.5" fill="#C82828" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="2" y="2" width="28" height="28" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
			<rect x="4" y="4" width="24" height="6" fill="#000080" />
			<rect x="23" y="5" width="4" height="4" fill="#C0C0C0" />
			<rect x="4" y="11" width="24" height="17" fill="#FFFFFF" />
			<path d="M8 14L13 19L8 24" fill="none" stroke="#000080" strokeWidth="2.4" strokeLinecap="square" />
			<rect x="15" y="22" width="8" height="2.4" fill="#C82828" />
		</svg>
	);
}

export function WordLadderIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<rect x="1" y="1" width="14" height="14" fill="#16161E" stroke="#000000" strokeWidth="1" />
				<line x1="4.5" y1="5" x2="11.5" y2="5" stroke="#7C6AF7" strokeWidth="1.2" />
				<line x1="4.5" y1="5" x2="8" y2="11.5" stroke="#5CF7A2" strokeWidth="1.2" />
				<circle cx="4.5" cy="5" r="2" fill="#5CF7A2" />
				<circle cx="11.5" cy="5" r="2" fill="#7C6AF7" />
				<circle cx="8" cy="11.5" r="2" fill="#5CF7A2" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="2" y="2" width="28" height="28" fill="#16161E" stroke="#000000" strokeWidth="2" />
			<line x1="9" y1="10" x2="23" y2="10" stroke="#7C6AF7" strokeWidth="2" />
			<line x1="9" y1="10" x2="16" y2="23" stroke="#5CF7A2" strokeWidth="2" />
			<line x1="23" y1="10" x2="16" y2="23" stroke="#7C6AF7" strokeWidth="2" />
			<circle cx="9" cy="10" r="4" fill="#1E3A2E" stroke="#5CF7A2" strokeWidth="2" />
			<circle cx="23" cy="10" r="4" fill="#2A1E3A" stroke="#7C6AF7" strokeWidth="2" />
			<circle cx="16" cy="23" r="4" fill="#1E3A2E" stroke="#5CF7A2" strokeWidth="2" />
		</svg>
	);
}

export function PrimeIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<rect x="2" y="1" width="12" height="14" fill="#C0C0C0" stroke="#000000" strokeWidth="1" />
				<rect x="4" y="3" width="8" height="3.5" fill="#E8F5E9" stroke="#000000" strokeWidth="0.8" />
				<rect x="4" y="8.5" width="2" height="2" fill="#FFFFFF" />
				<rect x="7" y="8.5" width="2" height="2" fill="#FFFFFF" />
				<rect x="10" y="8.5" width="2" height="2" fill="#C82828" />
				<rect x="4" y="11.5" width="2" height="2" fill="#FFFFFF" />
				<rect x="7" y="11.5" width="2" height="2" fill="#FFFFFF" />
				<rect x="10" y="11.5" width="2" height="2" fill="#000080" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="4" y="2" width="24" height="28" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
			<rect x="7" y="5" width="18" height="7" fill="#E8F5E9" stroke="#000000" strokeWidth="1.5" />
			<rect x="17" y="7" width="6" height="3" fill="#000080" />
			<rect x="7" y="15" width="4" height="4" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
			<rect x="14" y="15" width="4" height="4" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
			<rect x="21" y="15" width="4" height="4" fill="#C82828" stroke="#000000" strokeWidth="1" />
			<rect x="7" y="22" width="4" height="4" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
			<rect x="14" y="22" width="4" height="4" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
			<rect x="21" y="22" width="4" height="4" fill="#000080" stroke="#000000" strokeWidth="1" />
		</svg>
	);
}

export function WinampIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<path d="M9.5 1L3.5 9H7.5L5.5 15L12.5 7H8.5L9.5 1Z" fill="#FFD21E" stroke="#6B4000" strokeWidth="0.8" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="2" y="2" width="28" height="28" fill="#1E2030" stroke="#000000" strokeWidth="2" />
			<rect x="4" y="4" width="24" height="24" fill="none" stroke="#545A75" strokeWidth="1" />
			<path d="M18 5L9 17H15L12 27L23 14H17L18 5Z" fill="#FFD21E" stroke="#7A4800" strokeWidth="1.3" strokeLinejoin="miter" />
			<path d="M17.2 7.5L11.5 15.5H16.2L14.3 22.8L20.5 15.2H16L17.2 7.5Z" fill="#FFF28A" />
		</svg>
	);
}

export function GamesFolderIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<path d="M1 3H6.5L8 5H15V13H1V3Z" fill="#F0C846" stroke="#000000" strokeWidth="1" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<path d="M3 7H13L16 10H29V26H3V7Z" fill="#F0C846" stroke="#000000" strokeWidth="2" />
			<path d="M4 12H28V25H4V12Z" fill="#FFE066" />
			<rect x="11" y="15" width="10" height="7" fill="#000080" stroke="#000000" strokeWidth="1" />
			<rect x="13" y="17" width="2" height="3" fill="#FFFFFF" />
			<rect x="17" y="17" width="2" height="2" fill="#FF3B30" />
		</svg>
	);
}

export function MinesweeperIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<line x1="8" y1="2" x2="8" y2="14" stroke="#FFFFFF" strokeWidth="1.5" />
				<line x1="2" y1="8" x2="14" y2="8" stroke="#FFFFFF" strokeWidth="1.5" />
				<circle cx="8" cy="8" r="4" fill="#000000" stroke="#FFFFFF" strokeWidth="1" />
				<rect x="6" y="6" width="1.8" height="1.8" fill="#FFFFFF" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="3" y="3" width="26" height="26" fill="#C0C0C0" stroke="#000000" strokeWidth="2" />
			<line x1="16" y1="6" x2="16" y2="26" stroke="#000000" strokeWidth="2.5" />
			<line x1="6" y1="16" x2="26" y2="16" stroke="#000000" strokeWidth="2.5" />
			<line x1="9" y1="9" x2="23" y2="23" stroke="#000000" strokeWidth="2" />
			<line x1="23" y1="9" x2="9" y2="23" stroke="#000000" strokeWidth="2" />
			<circle cx="16" cy="16" r="6.5" fill="#000000" />
			<rect x="12.5" y="12.5" width="3" height="3" fill="#FFFFFF" />
		</svg>
	);
}

export function SolitaireIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<rect x="2" y="3" width="7" height="10" rx="1" fill="#1F5CA8" stroke="#000000" strokeWidth="1" />
				<rect x="6" y="2" width="8" height="11" rx="1" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
				<path d="M10 5L12 7.5L10 10L8 7.5Z" fill="#D40000" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="4" y="6" width="15" height="21" rx="2" fill="#1F5CA8" stroke="#000000" strokeWidth="2" />
			<rect x="7" y="9" width="9" height="15" fill="none" stroke="#FFFFFF" strokeWidth="1" />
			<rect x="13" y="4" width="15" height="21" rx="2" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
			<path d="M20.5 11L24 15L20.5 19L17 15Z" fill="#D40000" />
			<text x="15" y="11" fontSize="6" fontWeight="700" fill="#D40000">A</text>
		</svg>
	);
}

export function SkiFreeIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<rect x="1" y="1" width="14" height="14" fill="#F8FBFF" stroke="#000000" strokeWidth="1" />
				<path d="M11.5 4.5L9.5 9.5H13.5Z" fill="#116622" />
				<rect x="4.5" y="5" width="3" height="3.5" fill="#D62828" />
				<line x1="3.5" y1="10.5" x2="9" y2="12.5" stroke="#000000" strokeWidth="1.4" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="3" y="3" width="26" height="26" fill="#F8FBFF" stroke="#000000" strokeWidth="2" />
			<path d="M23 11L19 19H27Z" fill="#116622" />
			<rect x="22" y="19" width="2" height="4" fill="#6B4226" />
			<rect x="11" y="9" width="5" height="3" fill="#000080" />
			<rect x="11" y="12" width="5" height="5" fill="#D62828" />
			<rect x="11" y="17" width="5" height="4" fill="#1C4FB8" />
			<line x1="8" y1="21" x2="18" y2="25" stroke="#000000" strokeWidth="2" />
		</svg>
	);
}

export function BreadRunIcon({ size = 32 }: { size?: number }) {
	if (size <= 16) {
		return (
			<svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
				<rect x="1" y="1" width="14" height="14" fill="#162447" stroke="#000000" strokeWidth="1" />
				<rect x="2" y="11" width="12" height="3" fill="#E6F2FF" />
				<rect x="3" y="6" width="10" height="5" rx="2" fill="#E39A32" stroke="#542C0D" strokeWidth="1" />
				<rect x="6" y="7" width="1" height="3" fill="#A85A18" />
				<rect x="9" y="7" width="1" height="3" fill="#A85A18" />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
			<rect x="3" y="3" width="26" height="26" fill="#162447" stroke="#000000" strokeWidth="2" />
			<rect x="4" y="21" width="24" height="7" fill="#E6F2FF" />
			<rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
			<rect x="23" y="8" width="2" height="2" fill="#FFFFFF" />
			<rect x="15" y="6" width="1" height="1" fill="#FFD875" />
			<rect x="7" y="13" width="18" height="9" rx="4" fill="#E39A32" stroke="#542C0D" strokeWidth="2" />
			<rect x="11" y="14" width="2" height="5" fill="#A85A18" />
			<rect x="16" y="14" width="2" height="5" fill="#A85A18" />
			<rect x="21" y="14" width="2" height="5" fill="#A85A18" />
			<rect x="11" y="23" width="10" height="2" fill="#20242C" />
		</svg>
	);
}

export function ErrorIcon({ size = 32, className }: { size?: number; className?: string }) {
	return (
		<svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className={className}>
			<circle cx="16" cy="16" r="14" fill="#C82828" stroke="#000000" strokeWidth="2" />
			<path d="M10 10L22 22M22 10L10 22" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="square" />
		</svg>
	);
}

export function FloatingWindowIcon({ id, size }: { id: FloatingWindowId; size: number }) {
	switch (id) {
		case 'win-games':
			return <GamesFolderIcon size={size} />;
		case 'win-minesweeper':
			return <MinesweeperIcon size={size} />;
		case 'win-solitaire':
			return <SolitaireIcon size={size} />;
		case 'win-skifree':
			return <SkiFreeIcon size={size} />;
		case 'win-breadrun':
			return <BreadRunIcon size={size} />;
		case 'win-winamp':
			return <WinampIcon size={size} />;
		case 'win-about':
			return <img src="/favicon.svg" width={size} height={size} alt="" aria-hidden="true" />;
	}
}

export function SpeakerIcon({ muted }: { muted: boolean }) {
	return (
		<svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true">
			<path d="M1 5H4L7.5 2V12L4 9H1V5Z" fill={muted ? '#7b829e' : '#00e846'} />
			{muted ? (
				<path d="M9.5 4.5L13 9.5M13 4.5L9.5 9.5" stroke="#e83824" strokeWidth="1.6" strokeLinecap="square" />
			) : (
				<>
					<path d="M9.5 4.8C10.5 5.8 10.5 8.2 9.5 9.2" fill="none" stroke="#00e846" strokeWidth="1.4" />
					<path d="M11.3 3.2C13 5 13 9 11.3 10.8" fill="none" stroke="#00e846" strokeWidth="1.4" />
				</>
			)}
		</svg>
	);
}
