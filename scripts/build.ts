import { cp } from 'node:fs/promises';
import { build as esbuild } from 'esbuild';
import { build as viteBuild } from 'vite';

await viteBuild({ configFile: 'vite.config.ts' });

// web/math.ts loads the KaTeX stylesheet lazily from /assets/katex/. The browser uses the woff2 fonts.
await cp('node_modules/katex/dist/katex.min.css', 'dist/assets/katex/katex.min.css');
await cp('node_modules/katex/dist/fonts', 'dist/assets/katex/fonts', {
	recursive: true,
	filter: source => !source.endsWith('.woff') && !source.endsWith('.ttf'),
});

await esbuild({
	entryPoints: ['server/src/index.ts', 'server/src/migrate.ts'],
	outdir: 'server/dist',
	outExtension: { '.js': '.mjs' },
	bundle: true,
	platform: 'node',
	format: 'esm',
	packages: 'external',
});
await cp('server/src/ai/prompts', 'server/dist/prompts', { recursive: true });
