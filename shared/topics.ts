import rawTopics from '../content/topics.json' with { type: 'json' };
import type { TopicsFile } from './schemas.ts';

function isJsSpace(code: number): boolean {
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

function squashSpaces(value: string): string {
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

const topicsFile: TopicsFile = rawTopics;

const names = new Map<string, string>();
for (const topic of topicsFile.topics) {
	names.set(topic.name.toLowerCase(), topic.name);
	for (const alias of topic.aliases) {
		names.set(alias.normalize('NFC').toLowerCase(), topic.name);
	}
}

export function normalizeTopic(value: string): string {
	const name = squashSpaces(value.normalize('NFC'));
	return names.get(name.toLowerCase()) ?? name;
}
