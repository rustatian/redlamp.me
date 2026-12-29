import { cp } from 'node:fs/promises';
import path from 'node:path';
import { build as esbuild } from 'esbuild';
import { build as viteBuild } from 'vite';

/** Bundle the Node.js server entrypoints and copy AI prompt templates into server/dist. */
export async function buildServer(): Promise<void> {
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
}

async function buildAll(): Promise<void> {
	await viteBuild({ configFile: 'vite.config.ts' });

	// web/math.ts loads the KaTeX stylesheet lazily from /assets/katex/. The browser uses the woff2 fonts.
	await cp('node_modules/katex/dist/katex.min.css', 'dist/assets/katex/katex.min.css');
	await cp('node_modules/katex/dist/fonts', 'dist/assets/katex/fonts', {
		recursive: true,
		filter: source => !source.endsWith('.woff') && !source.endsWith('.ttf'),
	});

	await buildServer();
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
	await buildAll();
}
