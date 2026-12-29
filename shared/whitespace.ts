/** Return true when code is an ECMAScript whitespace or line terminator code unit. */
export function isJsSpace(code: number): boolean {
	if (code === 0x20 || (code >= 0x09 && code <= 0x0d) || code === 0xa0) return true;
	if (code < 0x1680) return false;
	return (
		code === 0x1680 ||
		(code >= 0x2000 && code <= 0x200a) ||
		code === 0x2028 ||
		code === 0x2029 ||
		code === 0x202f ||
		code === 0x205f ||
		code === 0x3000 ||
		code === 0xfeff
	);
}

/** Collapse runs of ECMAScript whitespace to one ASCII space and trim both ends. */
export function squashSpaces(value: string): string {
	let out = '';
	let inSpace = false;
	for (let i = 0; i < value.length; i++) {
		if (isJsSpace(value.charCodeAt(i))) {
			if (out.length > 0) inSpace = true;
		} else {
			if (inSpace) {
				out += ' ';
				inSpace = false;
			}
			out += value[i];
		}
	}
	return out;
}
