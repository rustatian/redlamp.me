import { useLayoutEffect } from 'react';

const HOLIDAY_KEY = 'redlamp:holiday';

export function isHolidaySeason(now: Date = new Date()): boolean {
	const month = now.getMonth();
	const day = now.getDate();
	return (month === 11 && day >= 15) || (month === 0 && day <= 15);
}

export function readHolidayMode(now: Date = new Date()): 'on' | 'off' {
	try {
		const stored = localStorage.getItem(HOLIDAY_KEY);
		if (stored === 'on' || stored === 'off') return stored;
	} catch { /* Fall back to parent frame or seasonal default. */ }
	try {
		if (window.parent !== window) {
			const parentMode = window.parent.document.documentElement.dataset.holiday;
			if (parentMode === 'on' || parentMode === 'off') return parentMode;
		}
	} catch { /* Fall back to seasonal default. */ }
	return isHolidaySeason(now) ? 'on' : 'off';
}

export function useHolidaySync() {
	useLayoutEffect(() => {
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
		<svg viewBox="0 0 60 41" className="sidebar-holiday-svg" shapeRendering="crispEdges" aria-hidden="true">
			<rect x="0" y="0" width="60" height="41" className="sh-sky" />
			<rect x="0" y="1" width="2" height="1" fill="#082E18" />
			<rect x="29" y="1" width="3" height="1" fill="#082E18" />
			<rect x="59" y="1" width="1" height="1" fill="#082E18" />
			<rect x="2" y="2" width="4" height="1" fill="#082E18" />
			<rect x="25" y="2" width="4" height="1" fill="#082E18" />
			<rect x="32" y="2" width="4" height="1" fill="#082E18" />
			<rect x="55" y="2" width="4" height="1" fill="#082E18" />
			<rect x="6" y="3" width="9" height="1" fill="#082E18" />
			<rect x="16" y="3" width="9" height="1" fill="#082E18" />
			<rect x="36" y="3" width="9" height="1" fill="#082E18" />
			<rect x="46" y="3" width="9" height="1" fill="#082E18" />
			<rect x="15" y="4" width="1" height="1" fill="#082E18" />
			<rect x="45" y="4" width="1" height="1" fill="#082E18" />
			<rect x="42" y="12" width="1" height="1" fill="#082E18" />
			<rect x="41" y="13" width="1" height="1" fill="#082E18" />
			<rect x="43" y="13" width="1" height="1" fill="#082E18" />
			<rect x="40" y="14" width="1" height="1" fill="#082E18" />
			<rect x="44" y="14" width="1" height="1" fill="#082E18" />
			<rect x="39" y="15" width="1" height="1" fill="#082E18" />
			<rect x="45" y="15" width="1" height="1" fill="#082E18" />
			<rect x="38" y="16" width="1" height="1" fill="#082E18" />
			<rect x="46" y="16" width="1" height="1" fill="#082E18" />
			<rect x="37" y="17" width="1" height="1" fill="#082E18" />
			<rect x="47" y="17" width="1" height="1" fill="#082E18" />
			<rect x="36" y="18" width="1" height="1" fill="#082E18" />
			<rect x="48" y="18" width="1" height="1" fill="#082E18" />
			<rect x="39" y="19" width="1" height="1" fill="#082E18" />
			<rect x="45" y="19" width="1" height="1" fill="#082E18" />
			<rect x="38" y="20" width="1" height="1" fill="#082E18" />
			<rect x="46" y="20" width="1" height="1" fill="#082E18" />
			<rect x="37" y="21" width="1" height="1" fill="#082E18" />
			<rect x="47" y="21" width="1" height="1" fill="#082E18" />
			<rect x="36" y="22" width="1" height="1" fill="#082E18" />
			<rect x="48" y="22" width="1" height="1" fill="#082E18" />
			<rect x="35" y="23" width="1" height="1" fill="#082E18" />
			<rect x="49" y="23" width="1" height="1" fill="#082E18" />
			<rect x="34" y="24" width="1" height="1" fill="#082E18" />
			<rect x="50" y="24" width="1" height="1" fill="#082E18" />
			<rect x="38" y="25" width="1" height="1" fill="#082E18" />
			<rect x="46" y="25" width="1" height="1" fill="#082E18" />
			<rect x="37" y="26" width="1" height="1" fill="#082E18" />
			<rect x="47" y="26" width="1" height="1" fill="#082E18" />
			<rect x="36" y="27" width="1" height="1" fill="#082E18" />
			<rect x="48" y="27" width="1" height="1" fill="#082E18" />
			<rect x="35" y="28" width="1" height="1" fill="#082E18" />
			<rect x="49" y="28" width="1" height="1" fill="#082E18" />
			<rect x="34" y="29" width="1" height="1" fill="#082E18" />
			<rect x="50" y="29" width="1" height="1" fill="#082E18" />
			<rect x="33" y="30" width="1" height="1" fill="#082E18" />
			<rect x="51" y="30" width="1" height="1" fill="#082E18" />
			<rect x="32" y="31" width="1" height="1" fill="#082E18" />
			<rect x="52" y="31" width="1" height="1" fill="#082E18" />
			<rect x="0" y="2" width="2" height="1" fill="#17733E" />
			<rect x="29" y="2" width="3" height="1" fill="#17733E" />
			<rect x="59" y="2" width="1" height="1" fill="#17733E" />
			<rect x="2" y="3" width="4" height="1" fill="#17733E" />
			<rect x="25" y="3" width="4" height="1" fill="#17733E" />
			<rect x="32" y="3" width="4" height="1" fill="#17733E" />
			<rect x="55" y="3" width="4" height="1" fill="#17733E" />
			<rect x="6" y="4" width="9" height="1" fill="#17733E" />
			<rect x="16" y="4" width="9" height="1" fill="#17733E" />
			<rect x="36" y="4" width="9" height="1" fill="#17733E" />
			<rect x="46" y="4" width="9" height="1" fill="#17733E" />
			<rect x="15" y="5" width="1" height="1" fill="#17733E" />
			<rect x="45" y="5" width="1" height="1" fill="#17733E" />
			<rect x="42" y="13" width="1" height="1" fill="#17733E" />
			<rect x="41" y="14" width="3" height="1" fill="#17733E" />
			<rect x="40" y="15" width="5" height="1" fill="#17733E" />
			<rect x="39" y="16" width="7" height="1" fill="#17733E" />
			<rect x="38" y="17" width="9" height="1" fill="#17733E" />
			<rect x="37" y="18" width="11" height="1" fill="#17733E" />
			<rect x="40" y="19" width="5" height="1" fill="#17733E" />
			<rect x="39" y="20" width="7" height="1" fill="#17733E" />
			<rect x="38" y="21" width="9" height="1" fill="#17733E" />
			<rect x="37" y="22" width="11" height="1" fill="#17733E" />
			<rect x="36" y="23" width="13" height="1" fill="#17733E" />
			<rect x="35" y="24" width="15" height="1" fill="#17733E" />
			<rect x="39" y="25" width="7" height="1" fill="#17733E" />
			<rect x="38" y="26" width="9" height="1" fill="#17733E" />
			<rect x="37" y="27" width="11" height="1" fill="#17733E" />
			<rect x="36" y="28" width="13" height="1" fill="#17733E" />
			<rect x="35" y="29" width="15" height="1" fill="#17733E" />
			<rect x="34" y="30" width="17" height="1" fill="#17733E" />
			<rect x="33" y="31" width="19" height="1" fill="#17733E" />
			<rect x="25" y="8" width="1" height="1" fill="#F4FAFF" />
			<rect x="6" y="9" width="1" height="1" fill="#F4FAFF" />
			<rect x="52" y="10" width="1" height="1" fill="#F4FAFF" />
			<rect x="36" y="12" width="1" height="1" fill="#F4FAFF" />
			<rect x="15" y="13" width="1" height="1" fill="#F4FAFF" />
			<rect x="16" y="19" width="1" height="1" fill="#F4FAFF" />
			<rect x="55" y="19" width="1" height="1" fill="#F4FAFF" />
			<rect x="10" y="20" width="1" height="1" fill="#F4FAFF" />
			<rect x="15" y="20" width="1" height="1" fill="#F4FAFF" />
			<rect x="16" y="21" width="1" height="1" fill="#F4FAFF" />
			<rect x="15" y="24" width="2" height="1" fill="#F4FAFF" />
			<rect x="14" y="25" width="2" height="1" fill="#F4FAFF" />
			<rect x="17" y="25" width="2" height="1" fill="#F4FAFF" />
			<rect x="15" y="26" width="3" height="1" fill="#F4FAFF" />
			<rect x="14" y="29" width="5" height="1" fill="#F4FAFF" />
			<rect x="13" y="30" width="7" height="1" fill="#F4FAFF" />
			<rect x="13" y="31" width="7" height="1" fill="#F4FAFF" />
			<rect x="13" y="32" width="7" height="1" fill="#F4FAFF" />
			<rect x="14" y="33" width="5" height="1" fill="#F4FAFF" />
			<rect x="27" y="33" width="6" height="1" fill="#F4FAFF" />
			<rect x="38" y="33" width="3" height="1" fill="#F4FAFF" />
			<rect x="48" y="33" width="1" height="1" fill="#F4FAFF" />
			<rect x="0" y="34" width="4" height="1" fill="#F4FAFF" />
			<rect x="19" y="34" width="14" height="1" fill="#F4FAFF" />
			<rect x="38" y="34" width="3" height="1" fill="#F4FAFF" />
			<rect x="44" y="34" width="2" height="1" fill="#F4FAFF" />
			<rect x="48" y="34" width="1" height="1" fill="#F4FAFF" />
			<rect x="0" y="35" width="33" height="1" fill="#F4FAFF" />
			<rect x="38" y="35" width="8" height="1" fill="#F4FAFF" />
			<rect x="48" y="35" width="1" height="1" fill="#F4FAFF" />
			<rect x="51" y="35" width="9" height="1" fill="#F4FAFF" />
			<rect x="0" y="36" width="60" height="1" fill="#F4FAFF" />
			<rect x="0" y="37" width="60" height="1" fill="#F4FAFF" />
			<rect x="0" y="38" width="60" height="1" fill="#F4FAFF" />
			<rect x="0" y="39" width="60" height="1" fill="#F4FAFF" />
			<rect x="0" y="40" width="60" height="1" fill="#F4FAFF" />
			<rect x="42" y="9" width="1" height="1" fill="#FFD426" />
			<rect x="41" y="10" width="3" height="1" fill="#FFD426" />
			<rect x="42" y="11" width="1" height="1" fill="#FFD426" />
			<rect x="35" y="32" width="1" height="1" fill="#FFD426" />
			<rect x="35" y="33" width="1" height="1" fill="#FFD426" />
			<rect x="35" y="34" width="1" height="1" fill="#FFD426" />
			<rect x="35" y="35" width="1" height="1" fill="#FFD426" />
			<rect x="14" y="14" width="5" height="1" fill="#1A2230" />
			<rect x="14" y="15" width="5" height="1" fill="#1A2230" />
			<rect x="13" y="17" width="7" height="1" fill="#1A2230" />
			<rect x="14" y="16" width="5" height="1" fill="#D92626" />
			<rect x="14" y="22" width="5" height="1" fill="#D92626" />
			<rect x="17" y="23" width="1" height="1" fill="#D92626" />
			<rect x="17" y="24" width="1" height="1" fill="#D92626" />
			<rect x="33" y="32" width="2" height="1" fill="#D92626" />
			<rect x="36" y="32" width="2" height="1" fill="#D92626" />
			<rect x="33" y="33" width="2" height="1" fill="#D92626" />
			<rect x="36" y="33" width="2" height="1" fill="#D92626" />
			<rect x="33" y="34" width="2" height="1" fill="#D92626" />
			<rect x="36" y="34" width="2" height="1" fill="#D92626" />
			<rect x="33" y="35" width="2" height="1" fill="#D92626" />
			<rect x="36" y="35" width="2" height="1" fill="#D92626" />
			<rect x="16" y="18" width="1" height="1" fill="#1D3647" />
			<rect x="14" y="19" width="1" height="1" fill="#1D3647" />
			<rect x="18" y="19" width="1" height="1" fill="#1D3647" />
			<rect x="14" y="20" width="1" height="1" fill="#1D3647" />
			<rect x="14" y="21" width="2" height="1" fill="#1D3647" />
			<rect x="17" y="21" width="2" height="1" fill="#1D3647" />
			<rect x="14" y="23" width="3" height="1" fill="#1D3647" />
			<rect x="18" y="23" width="1" height="1" fill="#1D3647" />
			<rect x="14" y="24" width="1" height="1" fill="#1D3647" />
			<rect x="18" y="24" width="1" height="1" fill="#1D3647" />
			<rect x="13" y="25" width="1" height="1" fill="#1D3647" />
			<rect x="19" y="25" width="1" height="1" fill="#1D3647" />
			<rect x="14" y="26" width="1" height="1" fill="#1D3647" />
			<rect x="18" y="26" width="1" height="1" fill="#1D3647" />
			<rect x="14" y="27" width="2" height="1" fill="#1D3647" />
			<rect x="17" y="27" width="2" height="1" fill="#1D3647" />
			<rect x="14" y="28" width="5" height="1" fill="#1D3647" />
			<rect x="13" y="29" width="1" height="1" fill="#1D3647" />
			<rect x="19" y="29" width="1" height="1" fill="#1D3647" />
			<rect x="12" y="30" width="1" height="1" fill="#1D3647" />
			<rect x="20" y="30" width="1" height="1" fill="#1D3647" />
			<rect x="12" y="31" width="1" height="1" fill="#1D3647" />
			<rect x="20" y="31" width="1" height="1" fill="#1D3647" />
			<rect x="12" y="32" width="1" height="1" fill="#1D3647" />
			<rect x="20" y="32" width="1" height="1" fill="#1D3647" />
			<rect x="13" y="33" width="1" height="1" fill="#1D3647" />
			<rect x="19" y="33" width="1" height="1" fill="#1D3647" />
			<rect x="14" y="34" width="5" height="1" fill="#1D3647" />
			<rect x="15" y="19" width="1" height="1" fill="#151C26" />
			<rect x="17" y="19" width="1" height="1" fill="#151C26" />
			<rect x="16" y="25" width="1" height="1" fill="#151C26" />
			<rect x="16" y="27" width="1" height="1" fill="#151C26" />
			<rect x="16" y="20" width="3" height="1" fill="#FF7B1C" />
			<rect x="11" y="23" width="1" height="1" fill="#6B3E1E" />
			<rect x="21" y="23" width="1" height="1" fill="#6B3E1E" />
			<rect x="12" y="24" width="1" height="1" fill="#6B3E1E" />
			<rect x="20" y="24" width="1" height="1" fill="#6B3E1E" />
			<rect x="41" y="32" width="3" height="1" fill="#6B3E1E" />
			<rect x="41" y="33" width="3" height="1" fill="#6B3E1E" />
			<rect x="41" y="34" width="3" height="1" fill="#6B3E1E" />
			<rect x="27" y="32" width="6" height="1" fill="#DCEFF9" />
			<rect x="38" y="32" width="3" height="1" fill="#DCEFF9" />
			<rect x="0" y="33" width="4" height="1" fill="#DCEFF9" />
			<rect x="20" y="33" width="7" height="1" fill="#DCEFF9" />
			<rect x="44" y="33" width="2" height="1" fill="#DCEFF9" />
			<rect x="4" y="34" width="10" height="1" fill="#DCEFF9" />
			<rect x="51" y="34" width="9" height="1" fill="#DCEFF9" />
			<rect x="46" y="33" width="2" height="1" fill="#1F5CA8" />
			<rect x="49" y="33" width="2" height="1" fill="#1F5CA8" />
			<rect x="46" y="34" width="2" height="1" fill="#1F5CA8" />
			<rect x="49" y="34" width="2" height="1" fill="#1F5CA8" />
			<rect x="46" y="35" width="2" height="1" fill="#1F5CA8" />
			<rect x="49" y="35" width="2" height="1" fill="#1F5CA8" />
			<g className="sh-bulb-a">
				<rect x="30" y="3" width="1" height="1" fill="#FFD426" />
				<rect x="44" y="23" width="1" height="1" fill="#FFD426" />
				<rect x="9" y="4" width="1" height="1" fill="#FF3B30" />
				<rect x="41" y="17" width="1" height="1" fill="#FF3B30" />
				<rect x="51" y="4" width="1" height="1" fill="#38D6FF" />
				<rect x="39" y="29" width="1" height="1" fill="#38D6FF" />
			</g>
			<g className="sh-bulb-b">
				<rect x="20" y="4" width="1" height="1" fill="#32E66B" />
				<rect x="40" y="4" width="1" height="1" fill="#FF5CA8" />
				<rect x="40" y="24" width="1" height="1" fill="#FF5CA8" />
				<rect x="43" y="19" width="1" height="1" fill="#38D6FF" />
				<rect x="46" y="29" width="1" height="1" fill="#FF3B30" />
			</g>
		</svg>
		<span className="sidebar-holiday-caption">С Новым годом!</span>
	</div>;
}

export function LoginGarland() {
	return <div className="login-garland" aria-hidden="true">
		<svg viewBox="0 0 85 6" className="login-garland-svg" shapeRendering="crispEdges" aria-hidden="true">
			<rect x="0" y="1" width="5" height="1" fill="#156B39" />
			<rect x="24" y="1" width="9" height="1" fill="#156B39" />
			<rect x="52" y="1" width="9" height="1" fill="#156B39" />
			<rect x="80" y="1" width="5" height="1" fill="#156B39" />
			<rect x="5" y="2" width="19" height="1" fill="#156B39" />
			<rect x="33" y="2" width="19" height="1" fill="#156B39" />
			<rect x="61" y="2" width="19" height="1" fill="#156B39" />
			<rect x="0" y="2" width="5" height="1" fill="#0B3D20" />
			<rect x="24" y="2" width="9" height="1" fill="#0B3D20" />
			<rect x="52" y="2" width="9" height="1" fill="#0B3D20" />
			<rect x="80" y="2" width="5" height="1" fill="#0B3D20" />
			<rect x="5" y="3" width="19" height="1" fill="#0B3D20" />
			<rect x="33" y="3" width="19" height="1" fill="#0B3D20" />
			<rect x="61" y="3" width="19" height="1" fill="#0B3D20" />
			<g className="sh-bulb-a">
				<rect x="28" y="3" width="1" height="1" fill="#FFD426" />
				<rect x="68" y="4" width="1" height="1" fill="#FFD426" />
				<rect x="8" y="4" width="1" height="1" fill="#FF3B30" />
				<rect x="48" y="4" width="1" height="1" fill="#FF3B30" />
			</g>
			<g className="sh-bulb-b">
				<rect x="58" y="3" width="1" height="1" fill="#32E66B" />
				<rect x="18" y="4" width="1" height="1" fill="#32E66B" />
				<rect x="38" y="4" width="1" height="1" fill="#FF5CA8" />
				<rect x="78" y="4" width="1" height="1" fill="#FF5CA8" />
			</g>
		</svg>
	</div>;
}
