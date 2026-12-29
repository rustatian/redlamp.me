import rawTopics from '../content/topics.json' with { type: 'json' };
import type { TopicsFile } from './schemas.ts';
import { squashSpaces } from './whitespace.ts';

/** Build a topic normalizer from a validated TopicsFile. */
export function createTopicNormalizer(topicsFile: TopicsFile): (raw: string) => string {
	const names = new Map<string, string>();
	for (const topic of topicsFile.topics) {
		names.set(topic.name.normalize('NFC').toLowerCase(), topic.name);
		for (const alias of topic.aliases) {
			names.set(alias.normalize('NFC').toLowerCase(), topic.name);
		}
	}

	return (raw: string): string => {
		const name = squashSpaces(raw.normalize('NFC'));
		return names.get(name.toLowerCase()) ?? name;
	};
}

export const normalizeTopic = createTopicNormalizer(rawTopics);
