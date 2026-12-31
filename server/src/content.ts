import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type {
	Card as WebCard,
	ChapterRef,
	Editorial,
	Figure as WebFigure,
	FigureRow as WebFigureRow,
	LectureTrack,
	TestSpec,
} from '../../shared/leetcode.ts';
import { escapeHtml, renderMarkdownToHtml } from '../../shared/markdown-html.ts';
import {
	expectedRatingBand,
	FiguresFileSchema,
	GlossarySchema,
	ProblemSchema,
	QuizSchema,
	SetSchema,
	TestsSchema,
	TopicsSchema,
	TopkaSetSchema,
	TourSchema,
	type FigureJson,
	type GlossaryFile,
	type ProblemJson,
	type QuizCardJson,
	type QuizJson,
	type SetJson,
	type TestsFile,
	type TopicsFile,
	type TopkaSetJson,
	type TourJson,
} from '../../shared/schemas.ts';
import { createTopicNormalizer } from '../../shared/topics.ts';
import { squashSpaces } from '../../shared/whitespace.ts';
import type {
	ContentBankProblem,
	ContentChapter,
	ContentDeck,
	ContentPolenoProblem,
	ContentPolenoTour,
	ContentProblem,
	ContentSet,
	ContentSetTask,
	ContentStore,
	ContentTopkaChapter,
	ContentTopkaSet,
} from './context.ts';
import { bankPoints } from './routes/contest-score.ts';
import { problemCanonicalUrl, taskLabel } from './routes/text-utils.ts';

const BASE_DICTATION_TERMS = [
	'LeetCode',
	'Codeforces',
	'Python',
	'heapq',
	'deque',
	'bisect',
	'defaultdict',
	'Counter',
	'BFS',
	'DFS',
	'O(n)',
	'O(log n)',
	'O(n log n)',
	'инвариант',
] as const;

function readJsonFile<T>(filePath: string, parse: (raw: unknown) => T): T {
	const raw = JSON.parse(readFileSync(filePath, 'utf8')) as unknown;
	return parse(raw);
}

/** Convert a Zod-parsed TestSpec (whose optional fields include undefined) to exact TestSpec. */
export function toTestSpec(spec: ProblemJson['spec']): TestSpec {
	if (spec.mode === 'call') {
		const out: Extract<TestSpec, { mode: 'call' }> = { mode: 'call', method: spec.method };
		if (spec.check !== undefined) out.check = spec.check;
		if (spec.order !== undefined) out.order = spec.order;
		if (spec.checker !== undefined) out.checker = spec.checker;
		return out;
	}
	const out: Extract<TestSpec, { mode: 'stdio' }> = { mode: 'stdio' };
	if (spec.ignoreCase !== undefined) out.ignoreCase = spec.ignoreCase;
	if (spec.checker !== undefined) out.checker = spec.checker;
	return out;
}

function toWebFigures(figures: readonly FigureJson[]): WebFigure[] {
	return figures.map(fig => ({
		id: fig.id,
		title: fig.title,
		frames: fig.frames.map(frame => ({
			caption: frame.caption,
			rows: frame.rows.map(row => {
				const out: WebFigureRow = { cells: [...row.cells] };
				if (row.label !== undefined) out.label = row.label;
				if (row.marked !== undefined) out.marked = [...row.marked];
				if (row.dimmed !== undefined) out.dimmed = [...row.dimmed];
				if (row.pointers !== undefined) {
					const pointers: Record<string, number> = {};
					for (const [name, cell] of row.pointers) {
						pointers[name] = cell;
					}
					out.pointers = pointers;
				}
				if (row.window !== undefined) out.window = [row.window[0], row.window[1]];
				if (row.tree) out.tree = true;
				return out;
			}),
		})),
	}));
}

function toWebCard(card: QuizCardJson): WebCard {
	if (card.type === 'choice') {
		return {
			id: card.id,
			type: 'choice',
			prompt: card.prompt,
			options: [...card.options],
			answer: card.answer,
			explain: card.explain,
			optionExplains: [...card.optionExplains],
		};
	}
	if (card.type === 'code') {
		return {
			id: card.id,
			type: 'code',
			prompt: card.prompt,
			language: card.language,
			code: card.code,
			options: [...card.options],
			answer: card.answer,
			explain: card.explain,
			optionExplains: [...card.optionExplains],
		};
	}
	return {
		id: card.id,
		type: 'short',
		prompt: card.prompt,
		answer: card.answer,
		explain: card.explain,
		...(card.commonMistakes ? { commonMistakes: { ...card.commonMistakes } } : {}),
		wrongHint: card.wrongHint,
	};
}

function lazyString(compute: () => string): () => string {
	let cached: string | undefined;
	return () => {
		if (cached === undefined) {
			cached = compute();
		}
		return cached;
	};
}

function sortedDirNames(dirPath: string): string[] {
	return readdirSync(dirPath, { withFileTypes: true })
		.filter(entry => entry.isDirectory())
		.map(entry => entry.name)
		.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function sortedJsonFiles(dirPath: string): string[] {
	return readdirSync(dirPath, { withFileTypes: true })
		.filter(entry => entry.isFile() && entry.name.endsWith('.json'))
		.map(entry => entry.name)
		.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Create a contextual topic normalizer from a runtime TopicsFile. */
export function createTopicsNormalizer(topics: TopicsFile): (values: readonly string[], slug?: string) => string[] {
	const normalizeBaseTopic = createTopicNormalizer(topics);
	const contextualRules = new Map<string, { slugs: Set<string>; canonical: string }[]>();
	for (const rule of topics.contextualAliases) {
		const key = rule.alias.normalize('NFC').toLowerCase();
		const list = contextualRules.get(key) ?? [];
		list.push({ slugs: new Set(rule.slugs), canonical: rule.canonical });
		contextualRules.set(key, list);
	}

	const normalizeOne = (value: string, slug = ''): string => {
		const name = squashSpaces(value.normalize('NFC'));
		if (slug) {
			const rules = contextualRules.get(name.toLowerCase());
			if (rules) {
				for (const rule of rules) {
					if (rule.slugs.has(slug)) return rule.canonical;
				}
			}
		}
		return normalizeBaseTopic(name);
	};

	return (values: readonly string[], slug = ''): string[] => {
		const out: string[] = [];
		const seen = new Set<string>();
		for (const value of values) {
			const canonical = normalizeOne(value, slug);
			const key = canonical.toLowerCase();
			if (!seen.has(key)) {
				seen.add(key);
				out.push(canonical);
			}
		}
		return out;
	};
}

export const CONTENT_BUNDLE_FILENAME = 'content-bundle.json';
export const CONTENT_BUNDLE_VERSION = 1;

export interface ContentBundleProblem {
	problem: ProblemJson;
	tests: TestsFile;
	figures: FigureJson[];
	statementMd: string;
	editorialMd: string;
	starterCode: string;
	referenceCode: string;
	checkerCode: string | null;
}

export interface ContentBundleChapter<TChapter extends SetJson['chapters'][number] = SetJson['chapters'][number]> {
	meta: TChapter;
	lessonMd: string;
	figures: FigureJson[];
	quiz: QuizJson;
}

export interface ContentBundleSet {
	set: Omit<SetJson, 'chapters'>;
	chapters: ContentBundleChapter<SetJson['chapters'][number]>[];
}

export interface ContentBundleTopkaSet {
	set: Omit<TopkaSetJson, 'chapters'>;
	chapters: ContentBundleChapter<TopkaSetJson['chapters'][number]>[];
}

export interface ContentBundle {
	version: typeof CONTENT_BUNDLE_VERSION;
	topics: TopicsFile;
	glossary: GlossaryFile;
	problems: ContentBundleProblem[];
	sets: ContentBundleSet[];
	tours: TourJson[];
	topkaSets: ContentBundleTopkaSet[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFile(filePath: string): boolean {
	try {
		return statSync(filePath).isFile();
	} catch {
		return false;
	}
}

/** Return the JSON bundle path when contentPath is a .json bundle file or a directory containing content-bundle.json. */
export function resolveContentBundleFile(contentPath: string): string | null {
	if (!contentPath) return null;
	let st: ReturnType<typeof statSync>;
	try {
		st = statSync(contentPath);
	} catch {
		return null;
	}
	if (st.isFile()) {
		return contentPath.endsWith('.json') ? contentPath : null;
	}
	if (st.isDirectory()) {
		const candidate = path.join(contentPath, CONTENT_BUNDLE_FILENAME);
		return isFile(candidate) ? candidate : null;
	}
	return null;
}

function isContentSource(candidate: string): boolean {
	return resolveContentBundleFile(candidate) !== null || existsSync(path.join(candidate, 'topics.json'));
}

export function resolveContentDir(explicit?: string): string {
	if (explicit !== undefined && explicit.length > 0) {
		if (isContentSource(explicit)) {
			return explicit;
		}
		throw new Error(`content source not found at ${explicit}`);
	}
	const candidates = [
		process.env.CONTENT_DIR,
		path.resolve(process.cwd(), 'content'),
		path.resolve(import.meta.dirname, '..', '..', 'content'),
		path.resolve(import.meta.dirname, '..', 'content'),
	];
	for (const candidate of candidates) {
		if (candidate && isContentSource(candidate)) {
			return candidate;
		}
	}
	throw new Error('content directory not found (set --content or CONTENT_DIR)');
}

interface SetLoaderSharedState {
	glossaryEntries: GlossaryFile['entries'];
	problemsBySlug: ReadonlyMap<string, ContentProblem>;
	setTasksBySlug: Map<string, ContentSetTask>;
	chaptersByProblemSlug: Map<string, ChapterRef[]>;
}

function readChapterBundle<TChapter extends SetJson['chapters'][number]>(
	dir: string,
	ch: TChapter,
): ContentBundleChapter<TChapter> {
	return {
		meta: ch,
		lessonMd: readFileSync(path.join(dir, ch.file), 'utf8'),
		figures: readJsonFile(path.join(dir, ch.figures), raw => FiguresFileSchema.parse(raw)),
		quiz: readJsonFile(path.join(dir, ch.quiz), raw => QuizSchema.parse(raw)),
	};
}

function readContentBundleFromDir(contentDir: string): ContentBundle {
	const topics = readJsonFile(path.join(contentDir, 'topics.json'), raw => TopicsSchema.parse(raw));
	const glossary = readJsonFile(path.join(contentDir, 'glossary.json'), raw => GlossarySchema.parse(raw));

	const problemsRoot = path.join(contentDir, 'problems');
	const problems: ContentBundleProblem[] = sortedDirNames(problemsRoot).map(slug => {
		const dir = path.join(problemsRoot, slug);
		const checkerPath = path.join(dir, 'checker.py');
		return {
			problem: readJsonFile(path.join(dir, 'problem.json'), raw => ProblemSchema.parse(raw)),
			tests: readJsonFile(path.join(dir, 'tests.json'), raw => TestsSchema.parse(raw)),
			figures: readJsonFile(path.join(dir, 'figures.json'), raw => FiguresFileSchema.parse(raw)),
			statementMd: readFileSync(path.join(dir, 'statement.md'), 'utf8'),
			editorialMd: readFileSync(path.join(dir, 'editorial.md'), 'utf8'),
			starterCode: readFileSync(path.join(dir, 'starter.py'), 'utf8'),
			referenceCode: readFileSync(path.join(dir, 'reference.py'), 'utf8'),
			checkerCode: existsSync(checkerPath) ? readFileSync(checkerPath, 'utf8') : null,
		};
	});

	const setsRoot = path.join(contentDir, 'sets');
	const rawSets = sortedDirNames(setsRoot).map(slug => {
		const dir = path.join(setsRoot, slug);
		return {
			dir,
			json: readJsonFile(path.join(dir, 'set.json'), raw => SetSchema.parse(raw)),
		};
	});
	rawSets.sort((a, b) => a.json.order - b.json.order);
	const sets: ContentBundleSet[] = rawSets.map(({ dir, json }) => {
		const { chapters, ...meta } = json;
		return {
			set: meta,
			chapters: chapters.map(ch => readChapterBundle(dir, ch)),
		};
	});

	const toursRoot = path.join(contentDir, 'tours');
	const tours = sortedJsonFiles(toursRoot).map(file =>
		readJsonFile(path.join(toursRoot, file), raw => TourSchema.parse(raw)),
	);
	tours.sort((a, b) => a.order - b.order);

	const topkaRoot = path.join(contentDir, 'topka');
	const rawTopkaSets: { dir: string; json: TopkaSetJson }[] = existsSync(topkaRoot)
		? sortedDirNames(topkaRoot).map(slug => {
				const dir = path.join(topkaRoot, slug);
				return {
					dir,
					json: readJsonFile(path.join(dir, 'set.json'), raw => TopkaSetSchema.parse(raw)),
				};
			})
		: [];
	rawTopkaSets.sort((a, b) => a.json.order - b.json.order);
	const topkaSets: ContentBundleTopkaSet[] = rawTopkaSets.map(({ dir, json }) => {
		const { chapters, ...meta } = json;
		return {
			set: meta,
			chapters: chapters.map(ch => readChapterBundle(dir, ch)),
		};
	});

	return {
		version: CONTENT_BUNDLE_VERSION,
		topics,
		glossary,
		problems,
		sets,
		tours,
		topkaSets,
	};
}

function parseContentBundle(raw: unknown, sourceLabel: string): ContentBundle {
	if (!isRecord(raw)) {
		throw new Error(`invalid content bundle ${sourceLabel}: expected object`);
	}
	if (raw.version !== CONTENT_BUNDLE_VERSION) {
		throw new Error(
			`invalid content bundle ${sourceLabel}: unsupported version ${JSON.stringify(raw.version)} (expected ${CONTENT_BUNDLE_VERSION})`,
		);
	}
	if (!isRecord(raw.topics) || !Array.isArray(raw.topics.topics) || !Array.isArray(raw.topics.contextualAliases)) {
		throw new Error(`invalid content bundle ${sourceLabel}: invalid topics section`);
	}
	if (!isRecord(raw.glossary) || !Array.isArray(raw.glossary.entries) || !Array.isArray(raw.glossary.auditTerms)) {
		throw new Error(`invalid content bundle ${sourceLabel}: invalid glossary section`);
	}
	for (const key of ['problems', 'sets', 'tours', 'topkaSets'] as const) {
		if (!Array.isArray(raw[key])) {
			throw new Error(`invalid content bundle ${sourceLabel}: expected array for "${key}"`);
		}
	}
	return raw as unknown as ContentBundle;
}

function buildChapterRecord(
	setMeta: Pick<SetJson, 'slug' | 'title'>,
	entry: ContentBundleChapter,
	track: LectureTrack,
	state: SetLoaderSharedState,
): { chapterFields: Omit<ContentChapter, 'lessonHtml'>; getLessonHtml: () => string; deck: ContentDeck } {
	const ch = entry.meta;
	const exercises = entry.quiz.exercises ?? [];
	const getLessonHtml = lazyString(() =>
		renderMarkdownToHtml(entry.lessonMd, { exercises, glossary: state.glossaryEntries }),
	);
	const webFigures = toWebFigures(entry.figures);
	const cards = entry.quiz.cards.map(toWebCard);
	const deckSlug = `${setMeta.slug}-${ch.number}`;
	const chapterRef: ChapterRef = {
		set: setMeta.slug,
		setTitle: setMeta.title,
		number: ch.number,
		title: ch.title,
		...(track === 'topka' ? { track: 'topka' as const } : {}),
	};

	const tasks: ContentSetTask[] = ch.tasks.map(taskSlug => {
		const problem = state.problemsBySlug.get(taskSlug);
		if (!problem) {
			throw new Error(`${track} ${setMeta.slug} chapter ${ch.number} references unknown problem "${taskSlug}"`);
		}
		const task: ContentSetTask = {
			slug: problem.slug,
			label: problem.label,
			url: problem.url,
			...(problem.number !== null ? { number: problem.number } : {}),
			title: problem.title,
			difficulty: problem.difficulty,
			topics: [...problem.topics],
			note: problem.complexityNote,
			get statement() {
				return problem.statementHtml;
			},
			spec: problem.spec,
			cases: problem.tests.standard.map(tc => ({ input: tc.input, expected: tc.expected })),
		};
		if (!state.setTasksBySlug.has(problem.slug)) {
			state.setTasksBySlug.set(problem.slug, task);
		}
		const refs = state.chaptersByProblemSlug.get(problem.slug) ?? [];
		refs.push(chapterRef);
		state.chaptersByProblemSlug.set(problem.slug, refs);
		return task;
	});

	const deck: ContentDeck = {
		slug: deckSlug,
		title: `${setMeta.title}, глава ${ch.number}`,
		chapter: chapterRef,
		cards,
	};
	const chapterFields: Omit<ContentChapter, 'lessonHtml'> = {
		setSlug: setMeta.slug,
		setTitle: setMeta.title,
		number: ch.number,
		slug: ch.slug,
		deckSlug,
		title: ch.title,
		summary: ch.summary,
		prerequisites: ch.prerequisites.map(p => ({ set: p.set, chapter: p.chapter })),
		links: ch.links.map(l => ({ title: l.title, url: l.url, source: l.source })),
		tasks,
		figures: webFigures,
		cards,
	};
	return { chapterFields, getLessonHtml, deck };
}

function buildContentStore(bundle: ContentBundle): ContentStore {
	const { topics, glossary } = bundle;
	const normalizeTopics = createTopicsNormalizer(topics);

	const vocabSeen = new Set<string>();
	const dictationVocabulary: string[] = [];
	const pushVocab = (term: string) => {
		if (!vocabSeen.has(term)) {
			vocabSeen.add(term);
			dictationVocabulary.push(term);
		}
	};
	for (const term of BASE_DICTATION_TERMS) pushVocab(term);
	for (const topic of topics.topics) pushVocab(topic.name);

	const problems: ContentProblem[] = [];
	const problemsBySlug = new Map<string, ContentProblem>();

	for (const entry of bundle.problems) {
		const pJson = entry.problem;
		const number = pJson.source.kind === 'leetcode' ? (pJson.source.number ?? null) : null;
		const url = pJson.source.url ?? (pJson.source.kind === 'custom' ? null : problemCanonicalUrl(pJson.slug));
		const getStatementHtml = lazyString(() => renderMarkdownToHtml(entry.statementMd, { glossary: glossary.entries }));
		const editorialCredit = pJson.editorialCredit;
		const getEditorialHtml = lazyString(() => {
			const body = renderMarkdownToHtml(entry.editorialMd, { glossary: glossary.entries });
			if (!editorialCredit) return body;
			const creditHtml = `<p class="small">${escapeHtml(editorialCredit)}</p>`;
			return body ? `${body}\n${creditHtml}` : creditHtml;
		});
		const editorial: Editorial = {
			get html() {
				return getEditorialHtml();
			},
			figures: toWebFigures(entry.figures),
		};

		const loaded: ContentProblem = {
			slug: pJson.slug,
			title: pJson.title,
			source: pJson.source,
			url,
			number,
			label: taskLabel(pJson.slug, number, pJson.source.kind),
			pools: [...pJson.pools],
			difficulty: pJson.difficulty,
			rating: pJson.rating ?? null,
			topics: [...pJson.topics],
			teaser: pJson.teaser,
			hints: [...pJson.hints],
			complexityNote: pJson.complexityNote ?? pJson.teaser,
			spec: toTestSpec(pJson.spec),
			get statementHtml() {
				return getStatementHtml();
			},
			editorial,
			tests: entry.tests,
			starterCode: entry.starterCode,
			referenceCode: entry.referenceCode,
			hasGenerator: entry.referenceCode.includes('def generate_hidden('),
			checkerCode: entry.checkerCode,
		};
		problems.push(loaded);
		problemsBySlug.set(loaded.slug, loaded);
	}

	const sets: ContentSet[] = [];
	const setsBySlug = new Map<string, ContentSet>();
	const decks: ContentDeck[] = [];
	const decksBySlug = new Map<string, ContentDeck>();
	const setTasksBySlug = new Map<string, ContentSetTask>();
	const chaptersByProblemSlug = new Map<string, ChapterRef[]>();
	const loaderState: SetLoaderSharedState = {
		glossaryEntries: glossary.entries,
		problemsBySlug,
		setTasksBySlug,
		chaptersByProblemSlug,
	};

	for (const { set: setMeta, chapters: rawChapters } of bundle.sets) {
		const chapters: ContentChapter[] = [];
		for (const ch of rawChapters) {
			const { chapterFields, getLessonHtml, deck } = buildChapterRecord(setMeta, ch, 'set', loaderState);
			decks.push(deck);
			decksBySlug.set(deck.slug, deck);
			chapters.push({
				...chapterFields,
				get lessonHtml() {
					return getLessonHtml();
				},
			});
		}
		const loadedSet: ContentSet = {
			slug: setMeta.slug,
			order: setMeta.order,
			group: setMeta.group,
			title: setMeta.title,
			summary: setMeta.summary,
			topics: [...setMeta.topics],
			chapters,
		};
		sets.push(loadedSet);
		setsBySlug.set(loadedSet.slug, loadedSet);
	}

	const bank: ContentBankProblem[] = [];
	const bankBySlug = new Map<string, ContentBankProblem>();
	for (const p of problems) {
		if (!p.pools.includes('contest')) continue;
		if (p.rating === null) {
			throw new Error(`contest problem "${p.slug}" is missing rating`);
		}
		const difficulty = expectedRatingBand(p.rating);
		const entry: ContentBankProblem = {
			slug: p.slug,
			title: p.title,
			rating: p.rating,
			difficulty,
			points: bankPoints(difficulty),
			topics: [...p.topics],
			...(p.source.attribution ? { source: p.source.attribution } : {}),
			get statement() {
				return p.statementHtml;
			},
			ignoreCase: p.spec.mode === 'stdio' ? Boolean(p.spec.ignoreCase) : false,
			examples: p.tests.examples.map(e => ({ input: e.input, output: e.expected })),
			tests: p.tests.hidden.map(t => ({ input: t.input, output: t.expected })),
			starterCode: p.starterCode,
			spec: p.spec,
			checkerCode: p.checkerCode,
			editorial: p.editorial,
		};
		bank.push(entry);
		bankBySlug.set(entry.slug, entry);
	}

	const poleno: ContentPolenoTour[] = [];
	const polenoBySlug = new Map<string, ContentPolenoProblem>();
	for (const tour of bundle.tours) {
		const tourProblems: ContentPolenoProblem[] = tour.problems.map(ref => {
			if (ref.slug === 'topka') {
				throw new Error(`tour ${tour.slug} uses reserved slug "topka"`);
			}
			const p = problemsBySlug.get(ref.slug);
			if (!p) {
				throw new Error(`tour ${tour.slug} references unknown problem "${ref.slug}"`);
			}
			if (p.rating === null) {
				throw new Error(`poleno problem "${p.slug}" is missing rating`);
			}
			const entry: ContentPolenoProblem = {
				slug: p.slug,
				letter: ref.letter,
				title: p.title,
				rating: p.rating,
				difficulty: expectedRatingBand(p.rating),
				topics: [...p.topics],
				source: p.source.attribution ?? tour.source,
				get statement() {
					return p.statementHtml;
				},
				ignoreCase: p.spec.mode === 'stdio' ? Boolean(p.spec.ignoreCase) : false,
				...(p.spec.checker ? { checker: p.spec.checker } : {}),
				checkerCode: p.checkerCode,
				examples: p.tests.examples.map(e => ({ input: e.input, output: e.expected })),
				tests: p.tests.hidden.map(t => ({ input: t.input, output: t.expected })),
				starterCode: p.starterCode,
				spec: p.spec,
				editorial: p.editorial,
			};
			polenoBySlug.set(entry.slug, entry);
			return entry;
		});
		poleno.push({
			slug: tour.slug,
			order: tour.order,
			year: tour.year,
			title: tour.title,
			source: tour.source,
			problems: tourProblems,
		});
	}

	const topkaSets: ContentTopkaSet[] = [];
	const topkaSetsBySlug = new Map<string, ContentTopkaSet>();
	const topkaDecks: ContentDeck[] = [];
	const topkaDecksBySlug = new Map<string, ContentDeck>();
	for (const { set: setMeta, chapters: rawChapters } of bundle.topkaSets) {
		if (setsBySlug.has(setMeta.slug)) {
			throw new Error(`topka set "${setMeta.slug}" collides with a learning set slug`);
		}
		if (topkaSetsBySlug.has(setMeta.slug)) {
			throw new Error(`duplicate topka set slug "${setMeta.slug}"`);
		}
		const chapters: ContentTopkaChapter[] = [];
		for (const ch of rawChapters) {
			for (const polenoSlug of ch.meta.polenoTasks) {
				if (!polenoBySlug.has(polenoSlug)) {
					throw new Error(`topka ${setMeta.slug} chapter ${ch.meta.number} references unknown poleno task "${polenoSlug}"`);
				}
			}
			const { chapterFields, getLessonHtml, deck } = buildChapterRecord(setMeta, ch, 'topka', loaderState);
			if (decksBySlug.has(deck.slug) || topkaDecksBySlug.has(deck.slug)) {
				throw new Error(`topka deck "${deck.slug}" collides with an existing deck slug`);
			}
			topkaDecks.push(deck);
			topkaDecksBySlug.set(deck.slug, deck);
			chapters.push({
				...chapterFields,
				polenoTaskSlugs: [...ch.meta.polenoTasks],
				get lessonHtml() {
					return getLessonHtml();
				},
			});
		}
		const loadedTopka: ContentTopkaSet = {
			slug: setMeta.slug,
			order: setMeta.order,
			group: setMeta.group,
			title: setMeta.title,
			summary: setMeta.summary,
			topics: [...setMeta.topics],
			chapters,
		};
		topkaSets.push(loadedTopka);
		topkaSetsBySlug.set(loadedTopka.slug, loadedTopka);
	}

	const topkaProblemSlugs = problems.filter(p => p.pools.includes('topka')).map(p => p.slug);
	const topkaProblemSlugSet = new Set(topkaProblemSlugs);
	const topkaDeckSlugs = topkaDecks.map(d => d.slug);

	function chapterAt<T extends ContentSet>(set: T | undefined, number: number): T['chapters'][number] | undefined {
		if (!set || !Number.isInteger(number) || number < 1 || number > set.chapters.length) {
			return undefined;
		}
		return set.chapters[number - 1];
	}

	return {
		problems,
		sets,
		topkaSets,
		decks,
		topkaDecks,
		topkaProblemSlugs,
		topkaDeckSlugs,
		bank,
		bankBySlug,
		poleno,
		polenoBySlug,
		topics,
		dictationVocabulary,
		getProblem: slug => problemsBySlug.get(slug),
		getSet: slug => setsBySlug.get(slug),
		getTopkaSet: slug => topkaSetsBySlug.get(slug),
		getTopkaChapter: (setSlug, number) => chapterAt(topkaSetsBySlug.get(setSlug), number),
		getAnySet: slug => setsBySlug.get(slug) ?? topkaSetsBySlug.get(slug),
		getChapter: (setSlug, number) => chapterAt(setsBySlug.get(setSlug), number),
		getAnyChapter: (setSlug, number) => chapterAt(setsBySlug.get(setSlug) ?? topkaSetsBySlug.get(setSlug), number),
		getDeck: slug => decksBySlug.get(slug) ?? topkaDecksBySlug.get(slug),
		getSetTask: slug => setTasksBySlug.get(slug),
		getChaptersOf: slug => [...(chaptersByProblemSlug.get(slug) ?? [])],
		getEditorial: slug => problemsBySlug.get(slug)?.editorial,
		isTopkaProblem: slug => topkaProblemSlugSet.has(slug),
		isTopkaDeck: slug => topkaDecksBySlug.has(slug),
		normalizeTopics,
	};
}

/** Validate the entire content/ tree, verify cross-references, and write one compact JSON bundle. */
export function writeContentBundle(contentDir: string, outPath: string): ContentBundle {
	const bundle = readContentBundleFromDir(contentDir);
	buildContentStore(bundle);
	mkdirSync(path.dirname(outPath), { recursive: true });
	writeFileSync(outPath, JSON.stringify(bundle));
	return bundle;
}

/** Load the content store from a prebuilt JSON bundle or validate and load the raw content/ tree. */
export function loadContentStore(contentPath: string): ContentStore {
	const bundleFile = resolveContentBundleFile(contentPath);
	if (bundleFile !== null) {
		const raw = JSON.parse(readFileSync(bundleFile, 'utf8')) as unknown;
		return buildContentStore(parseContentBundle(raw, bundleFile));
	}
	return buildContentStore(readContentBundleFromDir(contentPath));
}

/** Load the content store asynchronously when reading a prebuilt JSON bundle so DB init can overlap I/O. */
export async function loadContentStoreAsync(contentPath: string): Promise<ContentStore> {
	const bundleFile = resolveContentBundleFile(contentPath);
	if (bundleFile !== null) {
		const raw = JSON.parse(await readFile(bundleFile, 'utf8')) as unknown;
		return buildContentStore(parseContentBundle(raw, bundleFile));
	}
	return buildContentStore(readContentBundleFromDir(contentPath));
}
