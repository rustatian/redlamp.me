import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

export default defineConfig({
	root: '.',
	publicDir: 'public',
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version),
	},
	build: {
		outDir: 'dist',
		emptyOutDir: true,
		assetsInlineLimit: 0,
		sourcemap: false,
		target: 'es2022',
	},
});
