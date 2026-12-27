import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type {
	Card as WebCard,
	ChapterRef,
	Difficulty,
	Editorial,
	Figure as WebFigure,
	FigureRow as WebFigureRow,
	TestSpec as WebTestSpec,
} from '../../shared/leetcode.ts';
import { renderMarkdownToHtml } from '../../shared/markdown-html.ts';
import {
	FiguresFileSchema,
	GlossarySchema,
	ProblemSchema,
	QuizSchema,
	SetSchema,
	TestsSchema,
	TopicsSchema,
	TourSchema,
	type Figure as SchemaFigure,
	type QuizCard as SchemaQuizCard,
	type TestSpec as SchemaTestSpec,
} from '../../shared/schemas.ts';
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
	RatingBand,
} from './context.ts';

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

function isWhitespaceChar(ch: string): boolean {
	const code = ch.charCodeAt(0);
	if (code === 32 || (code >= 9 && code <= 13)) return true;
	return code >= 160 && ch.trim().length === 0;
}

/** Normalize Unicode NFC, trim ends, and collapse internal whitespace runs to a single space. */
function collapseWhitespace(value: string): string {
	const nfc = value.normalize('NFC');
	let out = '';
	let inSpace = true;
	for (let i = 0; i < nfc.length; i++) {
		const ch = nfc[i];
		if (isWhitespaceChar(ch)) {
			if (!inSpace) {
				out += ' ';
				inSpace = true;
			}
		} else {
			out += ch;
			inSpace = false;
		}
	}
	if (out.endsWith(' ')) {
		return out.slice(0, -1);
	}
	return out;
}

function isAsciiDigits(value: string): boolean {
	if (value.length === 0) return false;
	for (let i = 0; i < value.length; i++) {
		const c = value.charCodeAt(i);
		if (c < 48 || c > 57) return false;
	}
	return true;
}

function isCodeforcesIndex(value: string): boolean {
	if (value.length !== 1 && value.length !== 2) return false;
	const first = value.charCodeAt(0);
	if (first < 97 || first > 122) return false;
	if (value.length === 2) {
		const second = value.charCodeAt(1);
		if (second < 48 || second > 57) return false;
	}
	return true;
}

/** Return the canonical URL for a problem slug (Codeforces or LeetCode). */
export function canonicalProblemUrl(slug: string): string {
	if (slug.startsWith('cf-')) {
		const rest = slug.slice(3);
		const dash = rest.indexOf('-');
		if (dash > 0) {
			const contest = rest.slice(0, dash);
			const idx = rest.slice(dash + 1);
			if (isAsciiDigits(contest) && isCodeforcesIndex(idx)) {
				return `https://codeforces.com/problemset/problem/${contest}/${idx.toUpperCase()}`;
			}
		}
	}
	return `https://leetcode.com/problems/${slug}/`;
}

function formatProblemLabel(slug: string, number: number | null): string {
	if (slug.startsWith('cf-')) {
		const rest = slug.slice(3);
		const dash = rest.indexOf('-');
		const compact = dash >= 0 ? `${rest.slice(0, dash)}${rest.slice(dash + 1)}` : rest;
		return `Codeforces ${compact.toUpperCase()}`;
	}
	if (number !== null && number !== 0) {
		return `LeetCode ${number}`;
	}
	return 'LeetCode';
}

export function bankDifficultyFromRating(rating: number): Difficulty {
	if (rating === 800) return 'easy';
	if (rating >= 900 && rating <= 1100) return 'medium';
	return 'hard';
}

export function bankPointsFromDifficulty(difficulty: Difficulty): number {
	if (difficulty === 'easy') return 3;
	if (difficulty === 'medium') return 4;
	return 6;
}

function toWebFigures(figures: readonly SchemaFigure[]): WebFigure[] {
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

function toWebCard(card: SchemaQuizCard): WebCard {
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

function toWebTestSpec(spec: SchemaTestSpec): WebTestSpec {
	if (spec.mode === 'call') {
		return {
			mode: 'call',
			method: spec.method,
			...(spec.check ? { check: spec.check } : {}),
			...(spec.order ? { order: spec.order } : {}),
		};
	}
	return {
		mode: 'stdio',
		...(spec.ignoreCase ? { ignoreCase: spec.ignoreCase } : {}),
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

export function resolveContentDir(explicit?: string): string {
	const candidates = [
		explicit,
		process.env.CONTENT_DIR,
		path.resolve(process.cwd(), 'content'),
		path.resolve(import.meta.dirname, '..', '..', 'content'),
		path.resolve(import.meta.dirname, '..', 'content'),
	];
	for (const candidate of candidates) {
		if (candidate && existsSync(path.join(candidate, 'topics.json'))) {
			return candidate;
		}
	}
	throw new Error('content directory not found (set --content or CONTENT_DIR)');
}

/** Load and validate the entire content/ tree once at server startup. */
export function loadContentStore(contentDir: string): ContentStore {
	const topics = readJsonFile(path.join(contentDir, 'topics.json'), raw => TopicsSchema.parse(raw));
	const glossary = readJsonFile(path.join(contentDir, 'glossary.json'), raw => GlossarySchema.parse(raw));

	const topicNameMap = new Map<string, string>();
	for (const topic of topics.topics) {
		topicNameMap.set(topic.name.toLowerCase(), topic.name);
		for (const alias of topic.aliases) {
			topicNameMap.set(alias.normalize('NFC').toLowerCase(), topic.name);
		}
	}

	const contextualRules = new Map<string, { slugs: Set<string>; canonical: string }[]>();
	for (const rule of topics.contextualAliases) {
		const key = rule.alias.normalize('NFC').toLowerCase();
		const list = contextualRules.get(key) ?? [];
		list.push({ slugs: new Set(rule.slugs), canonical: rule.canonical });
		contextualRules.set(key, list);
	}

	const normalizeTopic = (value: string, slug = ''): string => {
		const name = collapseWhitespace(value);
		const key = name.toLowerCase();
		if (slug) {
			const rules = contextualRules.get(key);
			if (rules) {
				for (const rule of rules) {
					if (rule.slugs.has(slug)) return rule.canonical;
				}
			}
		}
		return topicNameMap.get(key) ?? name;
	};

	const normalizeTopics = (values: readonly string[], slug = ''): string[] => {
		const out: string[] = [];
		const seen = new Set<string>();
		for (const value of values) {
			const canonical = normalizeTopic(value, slug);
			const key = canonical.toLowerCase();
			if (!seen.has(key)) {
				seen.add(key);
				out.push(canonical);
			}
		}
		return out;
	};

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

	// 1. Load all problems from content/problems/<slug>/
	const problemsRoot = path.join(contentDir, 'problems');
	const problems: ContentProblem[] = [];
	const problemsBySlug = new Map<string, ContentProblem>();

	for (const slug of sortedDirNames(problemsRoot)) {
		const dir = path.join(problemsRoot, slug);
		const pJson = readJsonFile(path.join(dir, 'problem.json'), raw => ProblemSchema.parse(raw));
		const tests = readJsonFile(path.join(dir, 'tests.json'), raw => TestsSchema.parse(raw));
		const figs = readJsonFile(path.join(dir, 'figures.json'), raw => FiguresFileSchema.parse(raw));
		const statementMd = readFileSync(path.join(dir, 'statement.md'), 'utf8');
		const editorialMd = readFileSync(path.join(dir, 'editorial.md'), 'utf8');
		const starterCode = readFileSync(path.join(dir, 'starter.py'), 'utf8');
		const referenceCode = readFileSync(path.join(dir, 'reference.py'), 'utf8');
		const checkerPath = path.join(dir, 'checker.py');
		const checkerCode = existsSync(checkerPath) ? readFileSync(checkerPath, 'utf8') : null;

		const number = pJson.source.kind === 'leetcode' ? (pJson.source.number ?? null) : null;
		const url = pJson.source.url ?? canonicalProblemUrl(pJson.slug);
		const getStatementHtml = lazyString(() => renderMarkdownToHtml(statementMd));
		const getEditorialHtml = lazyString(() => renderMarkdownToHtml(editorialMd));
		const editorial: Editorial = {
			get html() {
				return getEditorialHtml();
			},
			figures: toWebFigures(figs),
		};

		const loaded: ContentProblem = {
			slug: pJson.slug,
			title: pJson.title,
			source: pJson.source,
			url,
			number,
			label: formatProblemLabel(pJson.slug, number),
			pools: [...pJson.pools],
			difficulty: pJson.difficulty,
			rating: pJson.rating ?? null,
			ratingBand: (pJson.ratingBand ?? null) as RatingBand | null,
			topics: [...pJson.topics],
			teaser: pJson.teaser,
			hints: [...pJson.hints],
			complexityNote: pJson.complexityNote ?? pJson.teaser,
			spec: pJson.spec,
			statementMd,
			get statementHtml() {
				return getStatementHtml();
			},
			editorialMd,
			editorial,
			tests,
			starterCode,
			referenceCode,
			hasGenerator: referenceCode.includes('def generate_hidden('),
			checkerCode,
		};
		problems.push(loaded);
		problemsBySlug.set(loaded.slug, loaded);
	}

	// 2. Load all learning sets, chapters, and quiz decks from content/sets/<slug>/
	const setsRoot = path.join(contentDir, 'sets');
	const rawSets = sortedDirNames(setsRoot).map(slug => {
		const dir = path.join(setsRoot, slug);
		return {
			dir,
			json: readJsonFile(path.join(dir, 'set.json'), raw => SetSchema.parse(raw)),
		};
	});
	rawSets.sort((a, b) => a.json.order - b.json.order);

	const sets: ContentSet[] = [];
	const setsBySlug = new Map<string, ContentSet>();
	const decks: ContentDeck[] = [];
	const decksBySlug = new Map<string, ContentDeck>();
	const setTasksBySlug = new Map<string, ContentSetTask>();
	const chaptersByProblemSlug = new Map<string, ChapterRef[]>();

	for (const { dir, json: setJson } of rawSets) {
		const chapters: ContentChapter[] = [];
		for (const ch of setJson.chapters) {
			const lessonMd = readFileSync(path.join(dir, ch.file), 'utf8');
			const figs = readJsonFile(path.join(dir, ch.figures), raw => FiguresFileSchema.parse(raw));
			const quiz = readJsonFile(path.join(dir, ch.quiz), raw => QuizSchema.parse(raw));
			const exercises = quiz.exercises ?? [];
			const getLessonHtml = lazyString(() => renderMarkdownToHtml(lessonMd, { exercises }));
			const webFigures = toWebFigures(figs);
			const cards = quiz.cards.map(toWebCard);
			const deckSlug = `${setJson.slug}-${ch.number}`;
			const chapterRef: ChapterRef = {
				set: setJson.slug,
				setTitle: setJson.title,
				number: ch.number,
				title: ch.title,
			};

			const tasks: ContentSetTask[] = ch.tasks.map(taskSlug => {
				const problem = problemsBySlug.get(taskSlug);
				if (!problem) {
					throw new Error(`set ${setJson.slug} chapter ${ch.number} references unknown problem "${taskSlug}"`);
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
					tests: {
						...toWebTestSpec(problem.spec),
						cases: problem.tests.standard.map(tc => ({ input: tc.input, expected: tc.expected })),
					},
				};
				if (!setTasksBySlug.has(problem.slug)) {
					setTasksBySlug.set(problem.slug, task);
				}
				const refs = chaptersByProblemSlug.get(problem.slug) ?? [];
				refs.push(chapterRef);
				chaptersByProblemSlug.set(problem.slug, refs);
				return task;
			});

			const deck: ContentDeck = {
				slug: deckSlug,
				title: `${setJson.title}, глава ${ch.number}`,
				chapter: chapterRef,
				cards,
			};
			decks.push(deck);
			decksBySlug.set(deck.slug, deck);

			chapters.push({
				setSlug: setJson.slug,
				setTitle: setJson.title,
				number: ch.number,
				slug: ch.slug,
				deckSlug,
				title: ch.title,
				summary: ch.summary,
				prerequisites: ch.prerequisites.map(p => ({ set: p.set, chapter: p.chapter })),
				links: ch.links.map(l => ({ title: l.title, url: l.url, source: l.source })),
				taskSlugs: [...ch.tasks],
				tasks,
				lessonMd,
				get lessonHtml() {
					return getLessonHtml();
				},
				figures: webFigures,
				cards,
				exercises: [...exercises],
			});
		}

		const loadedSet: ContentSet = {
			slug: setJson.slug,
			order: setJson.order,
			group: setJson.group,
			title: setJson.title,
			summary: setJson.summary,
			topics: [...setJson.topics],
			chapters,
		};
		sets.push(loadedSet);
		setsBySlug.set(loadedSet.slug, loadedSet);
	}

	// 3. Build contest bank from problems in the 'contest' pool.
	const bank: ContentBankProblem[] = [];
	const bankBySlug = new Map<string, ContentBankProblem>();
	for (const p of problems) {
		if (!p.pools.includes('contest')) continue;
		if (p.rating === null || p.ratingBand === null) {
			throw new Error(`contest problem "${p.slug}" is missing rating or ratingBand`);
		}
		const difficulty = bankDifficultyFromRating(p.rating);
		const entry: ContentBankProblem = {
			slug: p.slug,
			title: p.title,
			rating: p.rating,
			ratingBand: p.ratingBand,
			difficulty,
			points: bankPointsFromDifficulty(difficulty),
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

	// 4. Load Poleno tours from content/tours/*.json.
	const toursRoot = path.join(contentDir, 'tours');
	const rawTours = sortedJsonFiles(toursRoot).map(file =>
		readJsonFile(path.join(toursRoot, file), raw => TourSchema.parse(raw)),
	);
	rawTours.sort((a, b) => a.order - b.order);

	const poleno: ContentPolenoTour[] = [];
	const polenoBySlug = new Map<string, ContentPolenoProblem>();
	for (const tour of rawTours) {
		const tourProblems: ContentPolenoProblem[] = tour.problems.map(ref => {
			const p = problemsBySlug.get(ref.slug);
			if (!p) {
				throw new Error(`tour ${tour.slug} references unknown problem "${ref.slug}"`);
			}
			if (p.rating === null || p.ratingBand === null) {
				throw new Error(`poleno problem "${p.slug}" is missing rating or ratingBand`);
			}
			const entry: ContentPolenoProblem = {
				slug: p.slug,
				letter: ref.letter,
				title: p.title,
				rating: p.rating,
				ratingBand: p.ratingBand,
				difficulty: bankDifficultyFromRating(p.rating),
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
			title: tour.title,
			source: tour.source,
			problems: tourProblems,
		});
	}

	return {
		problems,
		problemsBySlug,
		sets,
		setsBySlug,
		decks,
		decksBySlug,
		bank,
		bankBySlug,
		poleno,
		polenoBySlug,
		topics,
		glossary,
		dictationVocabulary,
		getProblem: slug => problemsBySlug.get(slug),
		getSet: slug => setsBySlug.get(slug),
		getChapter: (setSlug, number) => {
			const set = setsBySlug.get(setSlug);
			if (!set || !Number.isInteger(number) || number < 1 || number > set.chapters.length) {
				return undefined;
			}
			return set.chapters[number - 1];
		},
		getSetTask: slug => setTasksBySlug.get(slug),
		getChaptersOf: slug => [...(chaptersByProblemSlug.get(slug) ?? [])],
		getEditorial: slug => problemsBySlug.get(slug)?.editorial,
		normalizeTopic,
		normalizeTopics,
	};
}
