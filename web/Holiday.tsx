import { useEffect } from 'react';

const HOLIDAY_KEY = 'redlamp:holiday';

function readHolidayMode(): 'on' | 'off' {
	try {
		const stored = localStorage.getItem(HOLIDAY_KEY);
		if (stored === 'on' || stored === 'off') return stored;
	} catch { /* Fall back to parent frame or default. */ }
	try {
		if (window.parent !== window) {
			const parentMode = window.parent.document.documentElement.dataset.holiday;
			if (parentMode === 'on' || parentMode === 'off') return parentMode;
		}
	} catch { /* Default to holiday mode enabled. */ }
	return 'on';
}

export function useHolidaySync() {
	useEffect(() => {
		document.documentElement.dataset.holiday = readHolidayMode();
		function synced(event: StorageEvent) {
			if (event.key === HOLIDAY_KEY && (event.newValue === 'on' || event.newValue === 'off')) {
				document.documentElement.dataset.holiday = event.newValue;
			}
		}
		window.addEventListener('storage', synced);
		return () => window.removeEventListener('storage', synced);
	}, []);
}

export function SidebarHoliday() {
	return <div className="sidebar-holiday" aria-hidden="true">
		<svg viewBox="0 0 180 124" className="sidebar-holiday-svg" aria-hidden="true">
			<rect x="0" y="0" width="180" height="124" className="sh-sky" />
			{/* Garland across top of the frame */}
			<path d="M0,4 Q45,16 90,4 Q135,16 180,4" fill="none" stroke="#186E3B" strokeWidth="4" />
			<g className="sh-bulb-a">
				<circle cx="28" cy="11" r="2.6" fill="#FF3B30" />
				<circle cx="90" cy="7" r="2.6" fill="#FFD426" />
				<circle cx="152" cy="11" r="2.6" fill="#38D6FF" />
			</g>
			<g className="sh-bulb-b">
				<circle cx="58" cy="10" r="2.6" fill="#32E66B" />
				<circle cx="122" cy="10" r="2.6" fill="#FF5CA8" />
			</g>
			{/* Snowflakes in night sky */}
			<g fill="#FFFFFF" opacity="0.85">
				<rect x="18" y="26" width="2" height="2" />
				<rect x="44" y="38" width="2" height="2" />
				<rect x="74" y="24" width="3" height="3" />
				<rect x="108" y="34" width="2" height="2" />
				<rect x="156" y="28" width="2" height="2" />
				<rect x="30" y="58" width="2" height="2" />
				<rect x="164" y="54" width="2" height="2" />
			</g>
			{/* Snowbank */}
			<path d="M0,98 Q50,90 100,96 T180,92 L180,124 L0,124 Z" fill="#DCEFF9" />
			<path d="M0,104 Q60,97 120,103 T180,98 L180,124 L0,124 Z" fill="#F4FAFF" />
			{/* Mini snowman */}
			<g>
				<line x1="40" y1="77" x2="29" y2="71" stroke="#6B3E1E" strokeWidth="2" />
				<line x1="60" y1="77" x2="70" y2="69" stroke="#6B3E1E" strokeWidth="2" />
				<circle cx="50" cy="94" r="13" fill="#FFFFFF" stroke="#1D3647" strokeWidth="1.4" />
				<circle cx="50" cy="76" r="10" fill="#FFFFFF" stroke="#1D3647" strokeWidth="1.4" />
				<circle cx="50" cy="60" r="7.5" fill="#FFFFFF" stroke="#1D3647" strokeWidth="1.4" />
				<rect x="42" y="65" width="16" height="4.5" rx="1.5" fill="#D92626" />
				<rect x="52" y="69" width="4" height="10" fill="#D92626" />
				<rect x="46" y="65.5" width="2.5" height="3.5" fill="#FFD426" />
				<circle cx="47.5" cy="58.5" r="1.2" fill="#151C26" />
				<circle cx="52.5" cy="58.5" r="1.2" fill="#151C26" />
				<polygon points="50,60 59,62 50,63" fill="#FF7B1C" />
				<circle cx="50" cy="74" r="1.2" fill="#151C26" />
				<circle cx="50" cy="80" r="1.2" fill="#151C26" />
				<rect x="42" y="51" width="16" height="2.8" fill="#1A2230" />
				<rect x="45" y="42" width="10" height="9" fill="#212B3D" />
				<rect x="45" y="48.5" width="10" height="2.5" fill="#D92626" />
			</g>
			{/* Mini Christmas tree */}
			<g>
				<rect x="122" y="92" width="8" height="14" fill="#6E3B18" />
				<polygon points="126,70 152,96 100,96" fill="#115E32" stroke="#082E18" strokeWidth="1.2" />
				<polygon points="126,52 146,76 106,76" fill="#17733E" stroke="#082E18" strokeWidth="1.2" />
				<polygon points="126,35 140,56 112,56" fill="#1F8A4B" stroke="#082E18" strokeWidth="1.2" />
				<polygon points="126,25 128.5,31 135,31.5 130,35.5 131.5,41.5 126,38 120.5,41.5 122,35.5 117,31.5 123.5,31" fill="#FFD93B" stroke="#9E6200" strokeWidth="1" />
				<g className="sh-bulb-a">
					<circle cx="122" cy="50" r="2.2" fill="#FF3B30" />
					<circle cx="134" cy="68" r="2.2" fill="#FFD426" />
					<circle cx="116" cy="88" r="2.2" fill="#38D6FF" />
				</g>
				<g className="sh-bulb-b">
					<circle cx="130" cy="58" r="2.2" fill="#38D6FF" />
					<circle cx="118" cy="72" r="2.2" fill="#FF5CA8" />
					<circle cx="138" cy="89" r="2.2" fill="#FF3B30" />
				</g>
				<rect x="103" y="96" width="12" height="10" fill="#D62828" stroke="#14181F" strokeWidth="1" />
				<rect x="108" y="96" width="2.5" height="10" fill="#FFD426" />
				<rect x="136" y="97" width="12" height="9" fill="#1F5CA8" stroke="#14181F" strokeWidth="1" />
				<rect x="141" y="97" width="2.5" height="9" fill="#F0F7FF" />
			</g>
		</svg>
		<span className="sidebar-holiday-caption">С Новым годом!</span>
	</div>;
}

export function LoginGarland() {
	return <div className="login-garland" aria-hidden="true">
		<svg viewBox="0 0 340 24" className="login-garland-svg" aria-hidden="true">
			<path d="M0,4 Q56,18 113,4 Q170,18 226,4 Q283,18 340,4" fill="none" stroke="#156B39" strokeWidth="3.5" strokeLinecap="round" />
			<g className="sh-bulb-a">
				<circle cx="34" cy="11" r="3" fill="#FF3B30" />
				<circle cx="113" cy="8" r="3" fill="#FFD426" />
				<circle cx="192" cy="11" r="3" fill="#38D6FF" />
				<circle cx="283" cy="12" r="3" fill="#32E66B" />
			</g>
			<g className="sh-bulb-b">
				<circle cx="72" cy="11" r="3" fill="#32E66B" />
				<circle cx="150" cy="11" r="3" fill="#FF5CA8" />
				<circle cx="226" cy="8" r="3" fill="#FF3B30" />
				<circle cx="316" cy="9" r="3" fill="#FFD426" />
			</g>
		</svg>
	</div>;
}
