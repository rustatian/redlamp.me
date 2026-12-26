import { z } from 'zod';

function isAsciiLower(code: number): boolean {
	return code >= 97 && code <= 122;
}

function isAsciiUpper(code: number): boolean {
	return code >= 65 && code <= 90;
}

function isAsciiDigit(code: number): boolean {
	return code >= 48 && code <= 57;
}

function isSlugChar(code: number): boolean {
	return isAsciiLower(code) || isAsciiDigit(code);
}

/** Return true when value is a kebab-case ASCII slug (`a-z0-9` segments separated by `-`). */
export function isSlug(value: string): boolean {
	if (value.length === 0) return false;
	let prevDash = true;
	for (let i = 0; i < value.length; i++) {
		const code = value.charCodeAt(i);
		if (code === 45) {
			if (prevDash) return false;
			prevDash = true;
		} else if (isSlugChar(code)) {
			prevDash = false;
		} else {
			return false;
		}
	}
	return !prevDash;
}

/** Return true when value is a valid lowerCamelCase Python method name. */
export function isMethodName(value: string): boolean {
	if (value.length === 0 || !isAsciiLower(value.charCodeAt(0))) return false;
	for (let i = 1; i < value.length; i++) {
		const code = value.charCodeAt(i);
		if (!isAsciiLower(code) && !isAsciiUpper(code) && !isAsciiDigit(code)) {
			return false;
		}
	}
	return true;
}

/** Return true when value is an optional `-` followed by one or more ASCII digits. */
export function isIntegerString(value: string): boolean {
	if (value.length === 0) return false;
	const start = value.charCodeAt(0) === 45 ? 1 : 0;
	if (start >= value.length) return false;
	for (let i = start; i < value.length; i++) {
		if (!isAsciiDigit(value.charCodeAt(i))) return false;
	}
	return true;
}

/** Return true when value is non-empty and contains only printable ASCII (`0x20..0x7E`). */
export function isAsciiPrintable(value: string): boolean {
	if (value.trim().length === 0) return false;
	for (let i = 0; i < value.length; i++) {
		const code = value.charCodeAt(i);
		if (code < 0x20 || code > 0x7e) return false;
	}
	return true;
}

/** Return true when value parses as an `https://` URL with a non-empty hostname. */
export function isHttpsUrl(value: string): boolean {
	try {
		const parsed = new URL(value);
		return parsed.protocol === 'https:' && parsed.hostname.length > 0;
	} catch {
		return false;
	}
}

export function expectedRatingBand(rating: number): 'easy' | 'medium' | 'hard' | 'olympiad' {
	if (rating === 800) return 'easy';
	if (rating <= 1100) return 'medium';
	if (rating <= 1500) return 'hard';
	return 'olympiad';
}

const NonBlankString = z.string().refine(s => s.trim().length > 0, 'must not be blank');
const SlugString = z.string().refine(isSlug, 'must be a kebab-case ASCII slug');
const MethodNameString = z.string().refine(isMethodName, 'must be a lowerCamelCase method name');
const IntegerString = z.string().refine(isIntegerString, 'must be an integer string');
const AsciiPrintableString = z.string().refine(isAsciiPrintable, 'must be printable ASCII');
const HttpsUrlString = z.string().refine(isHttpsUrl, 'must be a valid https URL');

export const TopicEntrySchema = z.strictObject({
	name: AsciiPrintableString,
	aliases: z.array(NonBlankString),
});

export const ContextualAliasSchema = z.strictObject({
	alias: NonBlankString,
	slugs: z.array(SlugString).min(1),
	canonical: AsciiPrintableString,
});

export const TopicsSchema = z.strictObject({
	topics: z.array(TopicEntrySchema).min(1),
	contextualAliases: z.array(ContextualAliasSchema),
});

export const WordPatternSchema = z.union([
	z.strictObject({ exact: NonBlankString, join: z.literal('-').optional() }),
	z.strictObject({ oneOf: z.array(NonBlankString).min(1), join: z.literal('-').optional() }),
	z.strictObject({ stem: NonBlankString, suffixes: z.array(z.string()).optional(), join: z.literal('-').optional() }),
]);

export const GlossaryMatcherRuleSchema = z.strictObject({
	phrases: z.array(NonBlankString).min(1).optional(),
	forms: z.array(NonBlankString).min(1).optional(),
	stems: z.array(NonBlankString).min(1).optional(),
	sequences: z.array(z.array(WordPatternSchema).min(1)).min(1).optional(),
	kind: z.literal('big-o').optional(),
	caseSensitive: z.boolean().optional(),
	boundary: z.enum(['word', 'code', 'digit']).optional(),
	allowTrailingParen: z.boolean().optional(),
});

export const GlossaryEntrySchema = z.strictObject({
	id: SlugString,
	tip: NonBlankString,
	rule: GlossaryMatcherRuleSchema,
});

export const AuditTermSchema = z.strictObject({
	id: SlugString,
	rule: GlossaryMatcherRuleSchema,
});

export const GlossarySchema = z.strictObject({
	entries: z.array(GlossaryEntrySchema).min(1),
	auditTerms: z.array(AuditTermSchema).min(1),
});

export const SourceSchema = z.discriminatedUnion('kind', [
	z.strictObject({
		kind: z.literal('leetcode'),
		url: HttpsUrlString,
		number: z.number().int().positive().optional(),
		attribution: NonBlankString.optional(),
	}),
	z.strictObject({
		kind: z.literal('codeforces'),
		url: HttpsUrlString,
		attribution: NonBlankString.optional(),
	}),
	z.strictObject({
		kind: z.literal('olympiad'),
		attribution: NonBlankString,
		url: HttpsUrlString.optional(),
	}),
	z.strictObject({
		kind: z.literal('custom'),
		attribution: NonBlankString,
		url: HttpsUrlString.optional(),
	}),
]);

export const TestSpecSchema = z.discriminatedUnion('mode', [
	z.strictObject({
		mode: z.literal('call'),
		method: MethodNameString,
		check: z.enum(['return', 'arg0', 'prefix']).optional(),
		order: z.enum(['exact', 'any', 'any-nested']).optional(),
		checker: SlugString.optional(),
	}),
	z.strictObject({
		mode: z.literal('stdio'),
		ignoreCase: z.boolean().optional(),
		checker: SlugString.optional(),
	}),
]);

export const ComplexitySchema = z.strictObject({
	time: NonBlankString,
	memory: NonBlankString,
});

export const ProblemSchema = z.strictObject({
	slug: SlugString,
	title: NonBlankString,
	source: SourceSchema,
	pools: z.array(z.enum(['set', 'contest', 'poleno'])).min(1),
	difficulty: z.enum(['easy', 'medium', 'hard']),
	rating: z.number().int().min(800).max(2500).refine(n => n % 100 === 0, 'rating must be a multiple of 100').optional(),
	ratingBand: z.enum(['easy', 'medium', 'hard', 'olympiad']).optional(),
	topics: z.array(AsciiPrintableString).min(1).max(12),
	teaser: NonBlankString,
	hints: z.array(NonBlankString).max(4),
	complexity: ComplexitySchema.optional(),
	complexityNote: z.string().optional(),
	spec: TestSpecSchema,
	editorialCredit: NonBlankString.optional(),
}).superRefine((data, ctx) => {
	const poolSet = new Set(data.pools);
	if (poolSet.size !== data.pools.length) {
		ctx.addIssue({ code: 'custom', path: ['pools'], message: 'duplicate pool entries' });
	}
	if (poolSet.has('set') && poolSet.has('contest')) {
		ctx.addIssue({ code: 'custom', path: ['pools'], message: 'set and contest pools must be disjoint' });
	}
	if (poolSet.has('contest') || poolSet.has('poleno')) {
		if (data.rating === undefined) {
			ctx.addIssue({ code: 'custom', path: ['rating'], message: 'contest and poleno problems require rating' });
		}
	}
	if (data.rating !== undefined) {
		const wantBand = expectedRatingBand(data.rating);
		if (data.ratingBand !== wantBand) {
			ctx.addIssue({ code: 'custom', path: ['ratingBand'], message: `expected ratingBand ${wantBand} for rating ${data.rating}` });
		}
	} else if (data.ratingBand !== undefined) {
		ctx.addIssue({ code: 'custom', path: ['ratingBand'], message: 'ratingBand requires rating' });
	}
	if (new Set(data.topics).size !== data.topics.length) {
		ctx.addIssue({ code: 'custom', path: ['topics'], message: 'duplicate topics' });
	}
});

export const TestCaseSchema = z.strictObject({
	input: z.string(),
	expected: z.string(),
});

export const TestsSchema = z.strictObject({
	examples: z.array(TestCaseSchema).min(1),
	standard: z.array(TestCaseSchema),
	hidden: z.array(TestCaseSchema),
});

export const FigureRowSchema = z.strictObject({
	label: z.string().optional(),
	cells: z.array(z.union([z.number(), z.string()])).min(1),
	marked: z.array(z.number().int().nonnegative()).optional(),
	dimmed: z.array(z.number().int().nonnegative()).optional(),
	pointers: z.array(z.tuple([z.string(), z.number().int().nonnegative()])).optional(),
	window: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]).optional(),
	tree: z.literal(true).optional(),
}).superRefine((row, ctx) => {
	const len = row.cells.length;
	if (row.tree && (row.pointers !== undefined || row.window !== undefined)) {
		ctx.addIssue({ code: 'custom', path: ['tree'], message: 'tree row cannot define pointers or window' });
	}
	if (row.window && (row.window[0] > row.window[1] || row.window[1] >= len)) {
		ctx.addIssue({ code: 'custom', path: ['window'], message: 'window bounds out of range' });
	}
	for (const idx of row.marked ?? []) {
		if (idx >= len) ctx.addIssue({ code: 'custom', path: ['marked'], message: `marked index ${idx} out of range` });
	}
	for (const idx of row.dimmed ?? []) {
		if (idx >= len) ctx.addIssue({ code: 'custom', path: ['dimmed'], message: `dimmed index ${idx} out of range` });
	}
	for (const [, cell] of row.pointers ?? []) {
		if (cell >= len) ctx.addIssue({ code: 'custom', path: ['pointers'], message: `pointer cell ${cell} out of range` });
	}
});

export const FigureFrameSchema = z.strictObject({
	caption: NonBlankString,
	rows: z.array(FigureRowSchema).min(1),
});

export const FigureSchema = z.strictObject({
	id: SlugString,
	title: NonBlankString,
	frames: z.array(FigureFrameSchema).min(1),
});

export const FiguresFileSchema = z.array(FigureSchema);

export const PrerequisiteSchema = z.strictObject({
	set: SlugString,
	chapter: z.number().int().positive(),
});

export const ChapterLinkSchema = z.strictObject({
	title: NonBlankString,
	url: HttpsUrlString,
	source: NonBlankString,
});

export const ChapterSchema = z.strictObject({
	number: z.number().int().positive(),
	slug: SlugString,
	title: NonBlankString,
	summary: NonBlankString,
	file: NonBlankString,
	figures: NonBlankString,
	quiz: NonBlankString,
	prerequisites: z.array(PrerequisiteSchema),
	tasks: z.array(SlugString),
	links: z.array(ChapterLinkSchema).min(3).max(5),
});

export const SetSchema = z.strictObject({
	slug: SlugString,
	order: z.number().int().positive(),
	group: NonBlankString,
	title: NonBlankString,
	summary: NonBlankString,
	topics: z.array(AsciiPrintableString).min(1),
	chapters: z.array(ChapterSchema).min(1),
});

export function countOccurrences(haystack: string, needle: string): number {
	let count = 0;
	let pos = 0;
	while (true) {
		const idx = haystack.indexOf(needle, pos);
		if (idx < 0) return count;
		count++;
		pos = idx + needle.length;
	}
}

const ChoiceFields = {
	id: NonBlankString,
	prompt: NonBlankString,
	options: z.array(NonBlankString).min(2),
	answer: z.number().int().nonnegative(),
	explain: NonBlankString,
	optionExplains: z.array(z.string()),
};

function validateChoiceCard(
	card: { options: string[]; answer: number; optionExplains: string[] },
	ctx: z.RefinementCtx,
): void {
	if (new Set(card.options).size !== card.options.length) {
		ctx.addIssue({ code: 'custom', path: ['options'], message: 'duplicate quiz options' });
	}
	if (card.answer >= card.options.length) {
		ctx.addIssue({ code: 'custom', path: ['answer'], message: 'answer index out of range' });
	}
	if (card.optionExplains.length !== card.options.length) {
		ctx.addIssue({ code: 'custom', path: ['optionExplains'], message: 'optionExplains length must match options length' });
		return;
	}
	if (card.answer < card.optionExplains.length && card.optionExplains[card.answer] !== '') {
		ctx.addIssue({ code: 'custom', path: ['optionExplains', card.answer], message: 'correct option explain must be empty' });
	}
	for (let i = 0; i < card.optionExplains.length; i++) {
		if (i !== card.answer && card.optionExplains[i].trim().length === 0) {
			ctx.addIssue({ code: 'custom', path: ['optionExplains', i], message: 'wrong option explain must not be empty' });
		}
	}
}

export const ChoiceQuizCardSchema = z.strictObject({
	type: z.literal('choice'),
	...ChoiceFields,
}).superRefine(validateChoiceCard);

export const CodeQuizCardSchema = z.strictObject({
	type: z.literal('code'),
	...ChoiceFields,
	language: NonBlankString,
	code: NonBlankString,
}).superRefine((card, ctx) => {
	validateChoiceCard(card, ctx);
	if (countOccurrences(card.code, '___') > 1) {
		ctx.addIssue({ code: 'custom', path: ['code'], message: 'code card may contain at most one ___ blank' });
	}
});

export const ShortQuizCardSchema = z.strictObject({
	type: z.literal('short'),
	id: NonBlankString,
	prompt: NonBlankString,
	answer: IntegerString,
	explain: NonBlankString,
	wrongHint: NonBlankString,
	commonMistakes: z.record(z.string(), NonBlankString).optional(),
}).superRefine((card, ctx) => {
	for (const key of Object.keys(card.commonMistakes ?? {})) {
		if (!isIntegerString(key)) {
			ctx.addIssue({ code: 'custom', path: ['commonMistakes', key], message: 'commonMistakes key must be an integer string' });
		}
		if (key === card.answer) {
			ctx.addIssue({ code: 'custom', path: ['commonMistakes', key], message: 'commonMistakes key must not equal answer' });
		}
	}
});

export const QuizCardSchema = z.discriminatedUnion('type', [
	ChoiceQuizCardSchema,
	CodeQuizCardSchema,
	ShortQuizCardSchema,
]);

export const InlineExerciseSchema = z.strictObject({
	id: SlugString,
	question: NonBlankString,
	answer: NonBlankString,
	hint: NonBlankString,
	explanation: NonBlankString,
});

export const QuizSchema = z.strictObject({
	cards: z.array(QuizCardSchema).min(6).max(8),
	exercises: z.array(InlineExerciseSchema).optional(),
});

export const TourProblemRefSchema = z.strictObject({
	letter: NonBlankString,
	slug: SlugString,
});

export const TourSchema = z.strictObject({
	slug: SlugString,
	order: z.number().int().positive(),
	title: NonBlankString,
	source: NonBlankString,
	problems: z.array(TourProblemRefSchema).min(1),
});

export const BaselineSchema = z.strictObject({
	spoilerTeaser: z.record(z.string(), z.number().int().positive()),
	citationClarity: z.record(z.string(), z.number().int().positive()),
	statementVsSpec: z.record(z.string(), z.number().int().positive()),
	editorialMissingMistakes: z.record(z.string(), z.number().int().positive()),
	formalRegister: z.record(z.string(), z.number().int().positive()),
});

export type TopicEntry = z.infer<typeof TopicEntrySchema>;
export type ContextualAlias = z.infer<typeof ContextualAliasSchema>;
export type TopicsFile = z.infer<typeof TopicsSchema>;
export type GlossaryMatcherRule = z.infer<typeof GlossaryMatcherRuleSchema>;
export type GlossaryEntry = z.infer<typeof GlossaryEntrySchema>;
export type AuditTerm = z.infer<typeof AuditTermSchema>;
export type GlossaryFile = z.infer<typeof GlossarySchema>;
export type ProblemSource = z.infer<typeof SourceSchema>;
export type TestSpec = z.infer<typeof TestSpecSchema>;
export type ProblemComplexity = z.infer<typeof ComplexitySchema>;
export type ProblemJson = z.infer<typeof ProblemSchema>;
export type TestCase = z.infer<typeof TestCaseSchema>;
export type TestsFile = z.infer<typeof TestsSchema>;
export type FigureRow = z.infer<typeof FigureRowSchema>;
export type FigureFrame = z.infer<typeof FigureFrameSchema>;
export type Figure = z.infer<typeof FigureSchema>;
export type SetChapter = z.infer<typeof ChapterSchema>;
export type SetJson = z.infer<typeof SetSchema>;
export type QuizCard = z.infer<typeof QuizCardSchema>;
export type InlineExercise = z.infer<typeof InlineExerciseSchema>;
export type QuizJson = z.infer<typeof QuizSchema>;
export type TourJson = z.infer<typeof TourSchema>;
export type BaselineFile = z.infer<typeof BaselineSchema>;
