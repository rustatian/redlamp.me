import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

const CM_LINT_DATA_URI_EXPR =
	"`url('data:image/svg+xml,<svg xmlns=\"http://www.w3.org/2000/svg\" ${attrs}>${encodeURIComponent(content)}</svg>')`";

const CM_VIEW_TAB_DATA_URI_EXPR =
	"`url('data:image/svg+xml,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"200\" height=\"20\"><path stroke=\"%23888\" stroke-width=\"1\" fill=\"none\" d=\"M1 10H196L190 5M190 15L196 10M197 4L197 16\"/></svg>')`";

// Replace inline SVG data URIs in @codemirror packages with CSS 'none' so strict img-src 'self' and zero data: URIs hold.
function stripCodeMirrorDataUris(): Plugin {
	return {
		name: 'strip-cm-data-uris',
		transform(code, id) {
			if (!id.includes('@codemirror/') && !id.includes('@codemirror+')) return null;
			let next = code;
			if (next.includes(CM_LINT_DATA_URI_EXPR)) {
				next = next.replaceAll(CM_LINT_DATA_URI_EXPR, "'none'");
			}
			if (next.includes(CM_VIEW_TAB_DATA_URI_EXPR)) {
				next = next.replaceAll(CM_VIEW_TAB_DATA_URI_EXPR, "'none'");
			}
			if (next === code) return null;
			return { code: next, map: null };
		},
	};
}

export default defineConfig({
	root: '.',
	publicDir: 'public',
	plugins: [stripCodeMirrorDataUris()],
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
