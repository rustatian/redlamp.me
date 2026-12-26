declare module '*.py' { const text: string; export default text; }
// scripts/build.ts builds web/math.ts to /leetcode/assets/math.js. TypeScript reads a name that starts with / as a file path, so this declaration is a pattern.
declare module '*/assets/math.js' {
	export function renderMath(root: HTMLElement): Promise<void>;
	export function renderSafeMath(root: HTMLElement, text: string, current?: () => boolean): Promise<void>;
}
// scripts/build.ts sets the version from package.json.
declare const __APP_VERSION__: string;
