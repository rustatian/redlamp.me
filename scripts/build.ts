import { spawnSync } from 'node:child_process';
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
	entryPoints: ['web/main.tsx', 'web/style.css', 'web/math.ts'],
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
	define: { 'process.env.NODE_ENV': JSON.stringify('production'), __APP_VERSION__: JSON.stringify(version) },
});
await cp('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2', 'dist/leetcode/assets/jetbrains-mono-latin-wght-normal.woff2');
await cp('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-cyrillic-wght-normal.woff2', 'dist/leetcode/assets/jetbrains-mono-cyrillic-wght-normal.woff2');
// web/math.ts loads the KaTeX styles from /leetcode/assets/katex/. The browser takes the first font format of the styles, woff2.
await cp('node_modules/katex/dist/katex.min.css', 'dist/leetcode/assets/katex/katex.min.css');
await cp('node_modules/katex/dist/fonts', 'dist/leetcode/assets/katex/fonts', {
	recursive: true,
	filter: source => !source.endsWith('.woff') && !source.endsWith('.ttf'),
});
await build({
	entryPoints: ['server/src/index.ts', 'server/src/migrate.ts'],
	outdir: 'server/dist',
	outExtension: { '.js': '.mjs' },
	bundle: true,
	platform: 'node',
	format: 'esm',
	packages: 'external',
});
await cp('server/src/ai/prompts', 'server/dist/prompts', { recursive: true });
