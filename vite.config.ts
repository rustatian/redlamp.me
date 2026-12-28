import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

const SVG_DATA_URI_MARKER = 'data:image/svg+xml';

/**
 * Replaces JS string or template literal expressions containing `url('data:image/svg+xml,...')`
 * with `'none'` using zero-regex token scanning so strict img-src 'self' CSP holds across
 * upstream @codemirror formatting changes.
 */
function stripSvgDataUriLiterals(source: string): string {
	let out = '';
	let cursor = 0;

	while (cursor < source.length) {
		const hit = source.indexOf(SVG_DATA_URI_MARKER, cursor);
		if (hit < 0) {
			out += source.slice(cursor);
			break;
		}

		// Walk backward from the marker to find the enclosing string or template literal delimiter.
		let start = hit;
		let delim = '';
		while (start > cursor) {
			start--;
			const ch = source[start];
			if (ch === '`' || ch === '"' || ch === "'") {
				const slice = source.slice(start + 1, hit);
				if (slice.includes('url(')) {
					delim = ch;
					break;
				}
			}
			if (hit - start > 32) break;
		}
		if (!delim) {
			out += source.slice(cursor, hit + SVG_DATA_URI_MARKER.length);
			cursor = hit + SVG_DATA_URI_MARKER.length;
			continue;
		}

		// Walk forward to the matching closing delimiter, respecting escapes and ${...} template nesting.
		let end = hit + SVG_DATA_URI_MARKER.length;
		let braceDepth = 0;
		let closed = false;
		while (end < source.length) {
			const ch = source[end];
			if (ch === '\\') {
				end += 2;
				continue;
			}
			if (delim === '`' && ch === '$' && source[end + 1] === '{') {
				braceDepth++;
				end += 2;
				continue;
			}
			if (braceDepth > 0) {
				if (ch === '{') braceDepth++;
				else if (ch === '}') braceDepth--;
				end++;
				continue;
			}
			if (ch === delim) {
				end++;
				closed = true;
				break;
			}
			end++;
		}
		if (!closed) {
			out += source.slice(cursor, hit + SVG_DATA_URI_MARKER.length);
			cursor = hit + SVG_DATA_URI_MARKER.length;
			continue;
		}

		out += source.slice(cursor, start) + "'none'";
		cursor = end;
	}

	return out;
}

// Replace inline SVG data URIs in @codemirror packages with CSS 'none' and verify none survive into emitted bundles.
function stripCodeMirrorDataUris(): Plugin {
	return {
		name: 'strip-cm-data-uris',
		transform(code, id) {
			if (!id.includes('@codemirror/') && !id.includes('@codemirror+')) return null;
			if (!code.includes(SVG_DATA_URI_MARKER)) return null;
			const next = stripSvgDataUriLiterals(code);
			if (next === code) return null;
			return { code: next, map: null };
		},
		generateBundle(_options, bundle) {
			for (const [fileName, output] of Object.entries(bundle)) {
				const text =
					output.type === 'chunk'
						? output.code
						: typeof output.source === 'string'
							? output.source
							: '';
				if (text.includes(SVG_DATA_URI_MARKER)) {
					throw new Error(`CSP build guard: emitted asset ${fileName} still contains ${SVG_DATA_URI_MARKER}`);
				}
			}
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
