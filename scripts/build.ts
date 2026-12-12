import { cp } from 'node:fs/promises';

const { version } = await Bun.file('package.json').json() as { version: string };
const sitegenBin = process.env.SITEGEN_BIN;
const sitegen = sitegenBin
	? Bun.spawnSync([sitegenBin, '-out', 'dist', '-public', 'public', '-version', version], { stdout: 'inherit', stderr: 'inherit' })
	: Bun.spawnSync(['go', 'run', './cmd/sitegen', '-out', '../dist', '-public', '../public', '-version', version], { cwd: 'backend', stdout: 'inherit', stderr: 'inherit' });
if (sitegen.exitCode !== 0) throw new Error(`sitegen failed with exit code ${sitegen.exitCode}`);
const result = await Bun.build({
	entrypoints: ['web/main.tsx', 'web/style.css', 'web/python.worker.ts', 'web/math.ts'],
	outdir: 'dist/leetcode/assets',
	naming: { entry: '[name].[ext]', chunk: 'chunk-[hash].[ext]', asset: '[name].[ext]' },
	splitting: true,
	target: 'browser',
	format: 'esm',
	minify: true,
	external: ['/leetcode/assets/*'],
	env: 'disable',
	define: { 'process.env.NODE_ENV': JSON.stringify('production'), __APP_VERSION__: JSON.stringify(version) },
});
if (!result.success) throw new Error(result.logs.map(log => log.message).join('\n'));
await cp('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', 'dist/leetcode/assets/jetbrains-mono-latin-wght-normal.woff2');
await cp('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-cyrillic-wght-normal.woff2', 'dist/leetcode/assets/jetbrains-mono-cyrillic-wght-normal.woff2');
// web/math.ts loads the KaTeX styles from /leetcode/assets/katex/. The browser takes the first font format of the styles, woff2.
await cp('node_modules/katex/dist/katex.min.css', 'dist/leetcode/assets/katex/katex.min.css');
await cp('node_modules/katex/dist/fonts', 'dist/leetcode/assets/katex/fonts', { recursive: true, filter: source => !/\.(?:woff|ttf)$/.test(source) });
// The Python worker loads these files at run time from /leetcode/assets/pyodide/ and /leetcode/assets/ruff/.
for (const file of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) await cp(`node_modules/pyodide/${file}`, `dist/leetcode/assets/pyodide/${file}`);
// The jedi and parso wheels come from public/. Pyodide does not load a wheel whose sha256 is not the one in its lock, and it does not throw.
const lock = await Bun.file('node_modules/pyodide/pyodide-lock.json').json() as { packages: Record<string, { file_name: string; sha256: string }> }, pyodide = (await Bun.file('node_modules/pyodide/package.json').json() as { version: string }).version;
for (const { file_name, sha256 } of [lock.packages.jedi, lock.packages.parso]) if (new Bun.CryptoHasher('sha256').update(await Bun.file(`dist/leetcode/assets/pyodide/${file_name}`).bytes()).digest('hex') !== sha256) throw new Error(`Put ${file_name} from https://cdn.jsdelivr.net/pyodide/v${pyodide}/full/ in public/leetcode/assets/pyodide/.`);
await cp('node_modules/@astral-sh/ruff-wasm-web/ruff_wasm_bg.wasm', 'dist/leetcode/assets/ruff/ruff_wasm_bg.wasm');
