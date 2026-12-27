import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
	ApiError,
	BlockedReason,
	FinishReason,
	ThinkingLevel,
	type Content,
	type GenerateContentResponse,
} from '@google/genai';
import type { Hono } from 'hono';
import { z } from 'zod';
import type { AttemptDocument, TutorEvent, TutorKind, TutorMessage } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv } from '../context.ts';
import { conflict, HttpError, invalidInput, notFound, requireRole } from '../errors.ts';
import {
	assertUuid,
	formatTs,
	isUuid,
	makePage,
	parsePagination,
	readJsonBody,
	truncateUtf16,
} from '../http.ts';
import { getLeetCodeMeta } from '../routes/leetcodeCache.ts';
import { clipText, htmlText, squashSpaces } from '../routes/text-utils.ts';

export const TUTOR_MODEL = 'gemini-4-neon';
export const TUTOR_MAX_TOKENS = 64_000;
const TUTOR_TIMEOUT_MS = 9 * 60 * 1000;
const MAX_MESSAGE_CHARS = 4_000;
const MAX_QUOTE_CHARS = 2_000;
const MAX_SET_SLUG_CHARS = 100;
const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_CHARS = 16_000;

const REFUSAL_REASONS = new Set<string>([
	FinishReason.SAFETY,
	FinishReason.RECITATION,
	FinishReason.LANGUAGE,
	FinishReason.BLOCKLIST,
	FinishReason.PROHIBITED_CONTENT,
	FinishReason.SPII,
	FinishReason.MODEL_ARMOR,
]);

function loadPrompt(name: string): string {
	const primary = path.resolve(import.meta.dirname, 'prompts', name);
	if (fs.existsSync(primary)) {
		return fs.readFileSync(primary, 'utf8');
	}
	const fallback = path.resolve(import.meta.dirname, '..', 'src', 'ai', 'prompts', name);
	return fs.readFileSync(fallback, 'utf8');
}

export const TUTOR_PROMPT = loadPrompt('tutor-prompt.txt');
export const EVALUATE_PROMPT = loadPrompt('evaluate-prompt.txt');

function tutorUnavailable(): HttpError {
	return new HttpError(
		503,
		'ai_unavailable',
		'ИИ-репетитор сейчас недоступен. Попробуйте снова через несколько минут.',
	);
}

function tutorInterrupted(): HttpError {
	return new HttpError(502, 'ai_interrupted', 'Ответ прервался. Отправьте сообщение ещё раз.');
}

function tutorSetup(): HttpError {
	return new HttpError(
		503,
		'setup_required',
		'ИИ-репетитор не настроен. Попросите родителя проверить настройки доступа.',
	);
}

function tutorRefused(): HttpError {
	return new HttpError(
		502,
		'ai_refused',
		'ИИ-репетитор не может ответить на это сообщение. Измените вопрос и отправьте его снова.',
	);
}

function extractGrpcStatus(message: string): string {
	const brace = message.indexOf('{');
	if (brace < 0) return '';
	try {
		const parsed = JSON.parse(message.slice(brace)) as { error?: { status?: unknown } };
		return typeof parsed?.error?.status === 'string' ? parsed.error.status : '';
	} catch {
		return '';
	}
}

function asApiError(err: unknown): { status: number; grpcStatus: string } | null {
	if (err instanceof ApiError) {
		return { status: err.status, grpcStatus: extractGrpcStatus(err.message) };
	}
	if (
		typeof err === 'object' &&
		err !== null &&
		'status' in err &&
		typeof (err as { status: unknown }).status === 'number'
	) {
		const msg = err instanceof Error ? err.message : '';
		const explicitGrpc =
			'grpcStatus' in err && typeof (err as { grpcStatus: unknown }).grpcStatus === 'string'
				? (err as { grpcStatus: string }).grpcStatus
				: '';
		return {
			status: (err as { status: number }).status,
			grpcStatus: explicitGrpc || extractGrpcStatus(msg),
		};
	}
	return null;
}

/** Map a Vertex AI error to the notebook HttpError status, code, and Russian message. */
export function tutorFailure(err: unknown): HttpError {
	const apiErr = asApiError(err);
	if (!apiErr) {
		return tutorUnavailable();
	}
	const { status, grpcStatus } = apiErr;
	if (status === 429 || grpcStatus === 'RESOURCE_EXHAUSTED') {
		return new HttpError(429, 'ai_usage_limit', 'Лимит запросов к ИИ-репетитору исчерпан. Попробуйте позже.');
	}
	if (status === 401 || status === 403 || grpcStatus === 'UNAUTHENTICATED' || grpcStatus === 'PERMISSION_DENIED') {
		return tutorSetup();
	}
	if (status >= 500 || grpcStatus === 'INTERNAL' || grpcStatus === 'UNAVAILABLE' || grpcStatus === 'DEADLINE_EXCEEDED') {
		return tutorUnavailable();
	}
	return new HttpError(502, 'ai_failed', 'ИИ-репетитор сейчас не может ответить. Попробуйте снова.');
}

function isTutorRefusal(reason: string | undefined): boolean {
	return reason !== undefined && REFUSAL_REASONS.has(reason);
}

function said(message: string, quote: string | null): string {
	if (quote === null) return message;
	return `Selected text:\n> ${quote}\n\n${message}`;
}

function isOutlineHeader(line: string): boolean {
	return (
		line.startsWith('# ') ||
		line.startsWith('## ') ||
		line.startsWith('### ') ||
		line.startsWith('#### ')
	);
}

/** Build lesson outline and h2 sections starting at the quoted section within the 90,000-char budget. */
export function lessonText(html: string, quote: string | null): string {
	const value = htmlText(html);
	const sections: string[] = [];
	let from = 0;
	let pos = value.indexOf('\n## ');
	while (pos >= 0) {
		const start = pos + 1;
		sections.push(value.slice(from, start));
		from = start;
		pos = value.indexOf('\n## ', start + 3);
	}
	sections.push(value.slice(from));

	const needle = quote !== null ? truncateUtf16(squashSpaces(quote), 80).text : '';
	let start = sections.findIndex(section => squashSpaces(section).includes(needle));
	if (start < 0) start = 0;

	let end = start + 1;
	let size = sections[start].length;
	while (end < sections.length && size + sections[end].length <= 90_000) {
		size += sections[end].length;
		end++;
	}

	const outline: string[] = [];
	for (const line of value.split('\n')) {
		if (isOutlineHeader(line)) outline.push(line);
	}
	const rest = start > 0 || end < sections.length ? ' The rest is cut.' : '';
	return `Lesson outline:\n${clipText(outline.join('\n'), 3000)}\n\nLesson text (sections ${start + 1}-${end} of ${sections.length}).${rest}\n${clipText(sections.slice(start, end).join(''), 90_000)}`;
}

/** Build the tutor context block for a learning set or a library problem. */
export async function buildTutorContext(
	ctx: AppContext,
	kind: TutorKind,
	id: string,
	quote: string | null,
	signal?: AbortSignal,
): Promise<string> {
	if (kind === 'set') {
		const set = ctx.content.getSet(id);
		if (!set) {
			throw notFound('Такого набора нет.');
		}
		const chapters: string[] = [];
		const lessons: string[] = [];
		for (let i = 0; i < set.chapters.length; i++) {
			const chapter = set.chapters[i];
			chapters.push(`${i + 1}. ${chapter.title}: ${chapter.summary}`);
			for (const task of chapter.tasks) {
				chapters.push(`${task.title} (${task.label}, ${task.difficulty}). ${task.note}`);
			}
			lessons.push(`<h1>Глава ${i + 1}. ${chapter.title}</h1>\n${chapter.lessonHtml}`);
		}
		const header = `Learning set: ${set.title}\nSummary: ${set.summary}\nTopics: ${set.topics.join(', ')}\nChapters:\n${chapters.join('\n')}`;
		return `${clipText(header, 4000)}\n\n${lessonText(lessons.join('\n'), quote)}`;
	}

	const { rows } = await ctx.db.query<{
		id: string;
		slug: string;
		number: string | number | null;
		title: string;
		difficulty: string;
		topics: string[];
		summary: string;
	}>('SELECT id, slug, number, title, difficulty, topics, summary FROM problems WHERE id = $1', [id]);
	if (rows.length === 0) {
		throw notFound('Такой задачи нет.');
	}
	const problem = rows[0];
	const normalizedTopics = ctx.content.normalizeTopics(problem.topics, problem.slug);
	const codeforces = problem.slug.startsWith('cf-');

	let statementText = '';
	const setTask = ctx.content.getSetTask(problem.slug);
	if (setTask?.statement) {
		statementText = htmlText(setTask.statement);
	} else if (!codeforces) {
		const cached = await getLeetCodeMeta(ctx, problem.slug, signal);
		if (cached) {
			statementText = cached.statementText;
		}
	}

	const numberPrefix = problem.number !== null ? `${Number(problem.number)}. ` : '';
	const headerLines = [
		`Problem: ${numberPrefix}${problem.title} (${problem.difficulty})`,
		`Topics: ${normalizedTopics.join(', ')}`,
		`Summary: ${problem.summary}`,
	];
	const parts: string[] = [clipText(headerLines.join('\n'), 4000)];

	if (statementText !== '') {
		const site = codeforces ? 'Codeforces' : 'LeetCode';
		parts.push(`${site} statement:\n${clipText(statementText, 6000)}`);
	}

	const chapters = ctx.content.getChaptersOf(problem.slug);
	if (chapters.length > 0) {
		const ref = chapters[0];
		const chapter = ctx.content.getChapter(ref.set, ref.number);
		if (chapter) {
			parts.push(
				`Chapter: ${ref.setTitle}, глава ${ref.number}. ${ref.title}\n${clipText(lessonText(chapter.lessonHtml, quote), 27_000)}`,
			);
		}
	}

	const attemptRes = await ctx.db.query<{ state: string; document: string }>(
		'SELECT state, document FROM attempts WHERE problem_id = $1 ORDER BY state, saved_at DESC LIMIT 1',
		[id],
	);
	if (attemptRes.rows.length > 0) {
		const row = attemptRes.rows[0];
		const work = JSON.parse(row.document) as AttemptDocument;
		const texts: string[] = [`Notes: ${work.notes}`];
		for (let i = 0; i < work.approaches.length; i++) {
			const a = work.approaches[i];
			texts.push(
				`Approach ${i + 1}: ${a.label}\nIdea: ${a.idea}\nWhy it works: ${a.correctness}\nTime complexity: ${a.timeComplexity}\nSpace complexity: ${a.spaceComplexity}\nEdge cases: ${a.edgeCases}\nMistakes: ${a.mistakes}\nLanguage: ${a.language}\nCode:\n${a.code}`,
			);
		}
		const label = row.state === 'draft' ? 'Current draft' : 'Newest saved attempt';
		parts.push(`${label}:\n${clipText(texts.join('\n\n'), 12_000)}`);
	}

	return parts.join('\n\n');
}

async function loadTutorHistory(ctx: AppContext, kind: TutorKind, id: string): Promise<Content[]> {
	const { rows } = await ctx.db.query<{ author: string; body: string; quote: string | null }>(
		'SELECT author, body, quote FROM tutor_messages WHERE context_kind = $1 AND context_ref = $2 ORDER BY created_at DESC, id DESC LIMIT $3',
		[kind, id, MAX_HISTORY_MESSAGES],
	);
	const history: Content[] = [];
	let size = 0;
	for (const row of rows) {
		const text = said(row.body, row.quote);
		if (text.trim() === '') continue;
		size += text.length;
		if (size > MAX_HISTORY_CHARS) break;
		history.push({
			role: row.author === 'student' ? 'user' : 'model',
			parts: [{ text }],
		});
	}
	while (history.length > 0 && history[history.length - 1].role === 'model') {
		history.pop();
	}
	history.reverse();
	return history;
}

function parseThread(kindRaw: unknown, idRaw: unknown): { kind: TutorKind; id: string } {
	if (kindRaw !== 'problem' && kindRaw !== 'set') {
		throw invalidInput('Выберите допустимое значение.');
	}
	if (typeof idRaw !== 'string') {
		throw invalidInput(kindRaw === 'problem' ? 'Неверный идентификатор записи.' : 'Проверьте текстовые поля.');
	}
	if (kindRaw === 'problem') {
		return { kind: 'problem', id: assertUuid(idRaw) };
	}
	if (idRaw.length > MAX_SET_SLUG_CHARS) {
		throw invalidInput('Проверьте текстовые поля.');
	}
	return { kind: 'set', id: idRaw };
}

const TutorAskSchema = z
	.strictObject({
		kind: z.enum(['problem', 'set']),
		id: z.string(),
		message: z
			.string()
			.max(MAX_MESSAGE_CHARS)
			.refine(s => s.trim().length > 0),
		quote: z
			.string()
			.max(MAX_QUOTE_CHARS)
			.refine(s => s.trim().length > 0)
			.nullable(),
		evaluate: z.literal(true).optional(),
	})
	.superRefine((data, issueCtx) => {
		if (data.kind === 'problem' && !isUuid(data.id)) {
			issueCtx.addIssue({ code: 'custom', path: ['id'], message: 'invalid uuid' });
		}
		if (data.kind === 'set' && data.id.length > MAX_SET_SLUG_CHARS) {
			issueCtx.addIssue({ code: 'custom', path: ['id'], message: 'slug too long' });
		}
		if (data.evaluate === true && data.kind !== 'problem') {
			issueCtx.addIssue({ code: 'custom', path: ['evaluate'], message: 'evaluate requires problem kind' });
		}
	});

/** Register student-only AI tutor message listing and streaming SSE endpoints. */
export function registerTutorRoutes(api: Hono<AppEnv>): void {
	api.get('/tutor/messages', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');

		const url = new URL(c.req.url);
		const { limit, offset } = parsePagination(url.searchParams);
		const { kind, id } = parseThread(url.searchParams.get('kind'), url.searchParams.get('id'));

		if (kind === 'set') {
			if (!ctx.content.getSet(id)) {
				throw notFound('Такого набора нет.');
			}
		} else {
			const { rows } = await ctx.db.query<{ id: string }>('SELECT id FROM problems WHERE id = $1', [id]);
			if (rows.length === 0) {
				throw notFound('Такой задачи нет.');
			}
		}

		const { rows } = await ctx.db.query<{
			id: string;
			author: 'student' | 'assistant';
			body: string;
			quote: string | null;
			created_at: Date | string;
		}>(
			`SELECT id, author, body, quote, created_at
			 FROM tutor_messages
			 WHERE context_kind = $1 AND context_ref = $2
			 ORDER BY created_at DESC, id DESC
			 LIMIT $3 OFFSET $4`,
			[kind, id, limit + 1, offset],
		);
		const items: TutorMessage[] = rows.map(row => ({
			id: row.id,
			author: row.author,
			body: row.body,
			quote: row.quote,
			createdAt: formatTs(row.created_at),
		}));
		return c.json(makePage(items, limit, offset), 200);
	});

	api.post('/tutor/messages', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');

		const raw = await readJsonBody(c);
		const parsed = TutorAskSchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте поля запроса.');
		}
		const { kind, id, message, quote, evaluate } = parsed.data;
		if (!ctx.ai) {
			throw tutorSetup();
		}

		const lockKey = `${kind}:${id}`;
		if (ctx.tutorLocks.has(lockKey)) {
			throw conflict('tutor_busy', 'ИИ-репетитор уже отвечает. Дождитесь окончания ответа.');
		}
		ctx.tutorLocks.add(lockKey);

		let block: string;
		let history: Content[];
		const askedMs = ctx.now().getTime();
		const askedAt = formatTs(new Date(askedMs));
		try {
			block = await buildTutorContext(ctx, kind, id, quote, c.req.raw.signal);
			history = await loadTutorHistory(ctx, kind, id);
		} catch (err) {
			ctx.tutorLocks.delete(lockKey);
			throw err;
		}

		const systemInstruction = evaluate === true ? EVALUATE_PROMPT : TUTOR_PROMPT;
		const contents: Content[] = [
			...history,
			{ role: 'user', parts: [{ text: `<context>\n${block}\n</context>` }] },
			{ role: 'user', parts: [{ text: said(message, quote) }] },
		];

		const encoder = new TextEncoder();
		const queuedChunks: Uint8Array[] = [];
		let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
		let clientClosed = false;
		let streamEnded = false;
		let sseStarted = false;

		type StartOutcome = { kind: 'sse' } | { kind: 'pre_stream_error'; error: HttpError };
		let resolveStart!: (outcome: StartOutcome) => void;
		const startPromise = new Promise<StartOutcome>(resolve => {
			resolveStart = resolve;
		});

		const openSse = () => {
			if (sseStarted) return;
			sseStarted = true;
			resolveStart({ kind: 'sse' });
		};

		const emitEvent = (event: TutorEvent) => {
			openSse();
			if (clientClosed || streamEnded) return;
			const encoded = encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
			if (streamController) {
				try {
					streamController.enqueue(encoded);
				} catch {
					clientClosed = true;
				}
			} else {
				queuedChunks.push(encoded);
			}
		};

		const closeSse = () => {
			if (streamEnded) return;
			streamEnded = true;
			if (streamController && !clientClosed) {
				try {
					streamController.close();
				} catch {
					clientClosed = true;
				}
			}
		};

		const aiClient = ctx.ai;
		const thinkingEveryMs = ctx.thinkingEveryMs > 0 ? ctx.thinkingEveryMs : 10_000;
		const upstreamController = new AbortController();

		const task = (async () => {
			const timeoutHandle = setTimeout(() => upstreamController.abort(), TUTOR_TIMEOUT_MS);
			let thinkingHandle: ReturnType<typeof setTimeout> | null = null;
			const resetThinkingTimer = () => {
				if (thinkingHandle !== null) clearTimeout(thinkingHandle);
				thinkingHandle = setTimeout(() => {
					emitEvent({ thinking: true });
					resetThinkingTimer();
				}, thinkingEveryMs);
			};

			let answerText = '';
			let finishReason: string | undefined;
			let blockedReason: string | undefined;
			let opened = false;
			let streamErr: unknown = null;

			resetThinkingTimer();
			try {
				const stream: AsyncGenerator<GenerateContentResponse> = await aiClient.models.generateContentStream({
					model: TUTOR_MODEL,
					contents,
					config: {
						abortSignal: upstreamController.signal,
						systemInstruction: { role: 'user', parts: [{ text: systemInstruction }] },
						maxOutputTokens: TUTOR_MAX_TOKENS,
						thinkingConfig: {
							includeThoughts: false,
							thinkingLevel: ThinkingLevel.XHIGH,
						},
						automaticContinuation: false,
					},
				});

				for await (const resp of stream) {
					if (!opened) {
						opened = true;
						openSse();
					}
					const blockReason = resp.promptFeedback?.blockReason;
					if (blockReason && blockReason !== BlockedReason.BLOCKED_REASON_UNSPECIFIED) {
						blockedReason = blockReason;
					}
					const cand = resp.candidates?.[0];
					if (!cand) continue;
					for (const part of cand.content?.parts ?? []) {
						if (!part.thought && part.text) {
							answerText += part.text;
							emitEvent({ delta: part.text });
							resetThinkingTimer();
						}
					}
					if (cand.finishReason && cand.finishReason !== FinishReason.FINISH_REASON_UNSPECIFIED) {
						finishReason = cand.finishReason;
					}
				}
			} catch (err) {
				streamErr = err;
			} finally {
				clearTimeout(timeoutHandle);
				if (thinkingHandle !== null) clearTimeout(thinkingHandle);
			}

			try {
				let failure: HttpError | null = null;
				if (
					streamErr === null &&
					finishReason === FinishReason.STOP &&
					blockedReason === undefined &&
					answerText.trim() !== ''
				) {
					try {
						const answeredAt = formatTs(new Date(Math.max(ctx.now().getTime(), askedMs + 1)));
						await ctx.db.tx(async tx => {
							const insertSql =
								'INSERT INTO tutor_messages (id, context_kind, context_ref, author, body, quote, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)';
							await tx.query(insertSql, [crypto.randomUUID(), kind, id, 'student', message, quote, askedAt]);
							await tx.query(insertSql, [
								crypto.randomUUID(),
								kind,
								id,
								'assistant',
								answerText,
								null,
								answeredAt,
							]);
						});
						emitEvent({ done: true });
						closeSse();
						return;
					} catch (dbErr) {
						console.error(
							JSON.stringify({
								severity: 'ERROR',
								message: 'tutor turn is not stored',
								err: dbErr instanceof Error ? dbErr.message : String(dbErr),
							}),
						);
						failure = tutorInterrupted();
					}
				} else if (asApiError(streamErr) !== null || (streamErr !== null && !opened)) {
					failure = tutorFailure(streamErr);
				} else if (blockedReason !== undefined || isTutorRefusal(finishReason)) {
					failure = tutorRefused();
				} else {
					failure = tutorInterrupted();
				}

				console.error(
					JSON.stringify({
						severity: 'ERROR',
						message: 'tutor answer failed',
						code: failure.code,
						finish: finishReason ?? '',
						blocked: blockedReason ?? '',
						err: streamErr === null ? '' : streamErr instanceof Error ? streamErr.message : String(streamErr),
					}),
				);

				if (!sseStarted) {
					resolveStart({ kind: 'pre_stream_error', error: failure });
					return;
				}
				emitEvent({ error: { code: failure.code, message: failure.message } });
				closeSse();
			} finally {
				ctx.tutorLocks.delete(lockKey);
			}
		})();

		ctx.activeTutorTasks.add(task);
		void task.finally(() => {
			ctx.activeTutorTasks.delete(task);
		});

		const outcome = await startPromise;
		if (outcome.kind === 'pre_stream_error') {
			throw outcome.error;
		}

		const body = new ReadableStream<Uint8Array>({
			start(controller) {
				streamController = controller;
				for (const chunk of queuedChunks) {
					controller.enqueue(chunk);
				}
				queuedChunks.length = 0;
				if (streamEnded) {
					controller.close();
				}
			},
			cancel() {
				clientClosed = true;
			},
		});

		return new Response(body, {
			status: 200,
			headers: {
				'Content-Type': 'text/event-stream; charset=utf-8',
				'Cache-Control': 'private, no-store',
			},
		});
	});
}
