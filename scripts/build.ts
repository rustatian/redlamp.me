import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const readJson = async <T>(path: string) => JSON.parse(await readFile(path, 'utf8')) as T;

const { version } = await readJson<{ version: string }>('package.json');
const sitegenBin = process.env.SITEGEN_BIN;
const sitegen = sitegenBin
	? spawnSync(sitegenBin, ['-out', 'dist', '-public', 'public', '-version', version], { stdio: 'inherit' })
	: spawnSync('go', ['run', './cmd/sitegen', '-out', '../dist', '-public', '../public', '-version', version], { cwd: 'backend', stdio: 'inherit' });
if (sitegen.error) throw sitegen.error;
if (sitegen.status !== 0) throw new Error(`sitegen failed with exit code ${sitegen.status ?? sitegen.signal}`);
await build({
	entryPoints: ['web/main.tsx', 'web/style.css', 'web/python.worker.ts', 'web/math.ts'],
	outdir: 'dist/leetcode/assets',
	entryNames: '[name]',
	chunkNames: 'chunk-[hash]',
	assetNames: '[name]',
	bundle: true,
	splitting: true,
	platform: 'browser',
	format: 'esm',
	minify: true,
	jsx: 'automatic',
	external: ['/leetcode/assets/*', 'node:*'],
	loader: { '.py': 'text' },
	define: { 'process.env.NODE_ENV': JSON.stringify('production'), __APP_VERSION__: JSON.stringify(version) },
});
await cp('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', 'dist/leetcode/assets/jetbrains-mono-latin-wght-normal.woff2');
await cp('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-cyrillic-wght-normal.woff2', 'dist/leetcode/assets/jetbrains-mono-cyrillic-wght-normal.woff2');
// web/math.ts loads the KaTeX styles from /leetcode/assets/katex/. The browser takes the first font format of the styles, woff2.
await cp('node_modules/katex/dist/katex.min.css', 'dist/leetcode/assets/katex/katex.min.css');
await cp('node_modules/katex/dist/fonts', 'dist/leetcode/assets/katex/fonts', { recursive: true, filter: source => !/\.(?:woff|ttf)$/.test(source) });
// The Python worker loads these files at run time from /leetcode/assets/pyodide/ and /leetcode/assets/ruff/.
for (const file of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) await cp(`node_modules/pyodide/${file}`, `dist/leetcode/assets/pyodide/${file}`);
// The jedi and parso wheels come from public/. Pyodide does not load a wheel whose sha256 is not the one in its lock, and it does not throw.
const lock = await readJson<{ packages: Record<string, { file_name: string; sha256: string }> }>('node_modules/pyodide/pyodide-lock.json');
const { version: pyodide } = await readJson<{ version: string }>('node_modules/pyodide/package.json');
for (const { file_name, sha256 } of [lock.packages.jedi, lock.packages.parso]) {
	const digest = createHash('sha256').update(await readFile(`dist/leetcode/assets/pyodide/${file_name}`)).digest('hex');
	if (digest !== sha256) throw new Error(`Put ${file_name} from https://cdn.jsdelivr.net/pyodide/v${pyodide}/full/ in public/leetcode/assets/pyodide/.`);
}
await cp('node_modules/@astral-sh/ruff-wasm-web/ruff_wasm_bg.wasm', 'dist/leetcode/assets/ruff/ruff_wasm_bg.wasm');
