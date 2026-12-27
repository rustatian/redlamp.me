import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Attempt, AttemptSummary, Page, Problem } from '../../../shared/leetcode.ts';
import { MAX_DOCUMENT_BYTES } from './attempts.ts';
import { createTestHarness, createTestSchemaDb, readError, TEST_DB_URL } from './test-helpers.ts';
import type { TestSchemaDb } from './test-helpers.ts';

const APPROACH_ID = '11111111-1111-4111-8111-111111111111';

function sampleApproach(): Record<string, unknown> {
	return {
		id: APPROACH_ID,
		label: 'Counting',
		idea: 'Count the needed values.',
		correctness: '',
		timeComplexity: '',
		spaceComplexity: '',
		edgeCases: '',
		mistakes: '',
		language: 'Python',
		code: '  return count\n',
	};
}

function sampleDocument(overrides: Record<string, unknown> = {}): Record<string, unknown> {
	return {
		notes: '',
		approaches: [sampleApproach()],
		...overrides,
	};
}

describe('attempts access and validation without DB', () => {
	it('enforces student-only role on draft mutations and method allowlists', async () => {
		const h = createTestHarness();
		const pid = crypto.randomUUID();
		const aid = crypto.randomUUID();

		const parentPut = await h.req(`/problems/${pid}/attempts/${aid}`, {
			method: 'PUT',
			role: 'parent',
			body: { version: 1, document: sampleDocument() },
		});
		expect(parentPut.status).toBe(403);
		expect((await readError(parentPut)).code).toBe('forbidden');

		const parentSave = await h.req(`/problems/${pid}/attempts/${aid}/save`, {
			method: 'POST',
			role: 'parent',
			body: { version: 1 },
		});
		expect(parentSave.status).toBe(403);

		const badMethod = await h.req(`/problems/${pid}/attempts/${aid}/save`, { method: 'GET' });
		expect(badMethod.status).toBe(405);
		expect(badMethod.headers.get('allow')).toBe('POST');
	});
});

describe.skipIf(!TEST_DB_URL)('attempts Postgres integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	async function createProblemAndDraft(h: ReturnType<typeof createTestHarness>): Promise<{
		problemId: string;
		attempt: Attempt;
	}> {
		const probRes = await h.req('/problems', {
			method: 'POST',
			body: {
				url: 'https://leetcode.com/problems/two-sum/',
				number: 1,
				title: 'Two Sum',
				difficulty: 'easy',
				topics: [],
				summary: '',
			},
		});
		const prob = (await probRes.json()) as Problem;
		const draftRes = await h.req(`/problems/${prob.id}/attempts`, { method: 'POST', body: {} });
		expect(draftRes.status).toBe(201);
		return { problemId: prob.id, attempt: (await draftRes.json()) as Attempt };
	}

	it('updates draft with canonical key order, enforces version 409, approach bounds, and 256000 byte cap', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		const { problemId, attempt } = await createProblemAndDraft(h);

		// Reordered keys normalize to web client key order.
		const reordered = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: {
				version: 1,
				document: {
					approaches: [
						{
							code: '  return count\n',
							language: 'Python',
							mistakes: '',
							edgeCases: '',
							spaceComplexity: '',
							timeComplexity: '',
							correctness: '',
							idea: 'Count the needed values.',
							label: 'Counting',
							id: APPROACH_ID,
						},
					],
					notes: 'a<b>&c',
				},
			},
		});
		expect(reordered.status).toBe(200);
		const storedRow = await schemaDb.db.query<{ document: string }>(
			'SELECT document FROM attempts WHERE id = $1',
			[attempt.id],
		);
		expect(storedRow.rows[0].document).toBe(
			`{"notes":"a<b>&c","approaches":[{"id":"${APPROACH_ID}","label":"Counting","idea":"Count the needed values.","correctness":"","timeComplexity":"","spaceComplexity":"","edgeCases":"","mistakes":"","language":"Python","code":"  return count\\n"}]}`,
		);

		// Stale version fails with 409.
		const stale = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: { version: 1, document: sampleDocument() },
		});
		expect(stale.status).toBe(409);
		expect((await readError(stale)).code).toBe('conflict');

		// Extra acceptance/understanding fields are rejected with 400.
		const extraFields = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: { version: 2, document: sampleDocument(), acceptance: 'accepted' },
		});
		expect(extraFields.status).toBe(400);

		// Zero, nine, or duplicate approach IDs are rejected with 400.
		const zeroApproaches = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: { version: 2, document: { notes: '', approaches: [] } },
		});
		expect(zeroApproaches.status).toBe(400);

		const dupApproaches = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: {
				version: 2,
				document: {
					notes: '',
					approaches: [sampleApproach(), sampleApproach()],
				},
			},
		});
		expect(dupApproaches.status).toBe(400);

		// Exact 256,000 byte document succeeds; 256,001 bytes returns 413 too_large.
		const baseLen = Buffer.byteLength(JSON.stringify(sampleDocument()), 'utf8');
		const exactRes = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: { version: 2, document: sampleDocument({ notes: 'x'.repeat(MAX_DOCUMENT_BYTES - baseLen) }) },
		});
		expect(exactRes.status).toBe(200);

		const overRes = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: { version: 3, document: sampleDocument({ notes: 'x'.repeat(MAX_DOCUMENT_BYTES - baseLen + 1) }) },
		});
		expect(overRes.status).toBe(413);
		expect((await readError(overRes)).code).toBe('too_large');

		// Multibyte UTF-8 overflow (2 bytes per Cyrillic char) also returns 413 too_large.
		const multiRes = await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: {
				version: 3,
				document: sampleDocument({ notes: 'я'.repeat(Math.ceil((MAX_DOCUMENT_BYTES - baseLen) / 2) + 1) }),
			},
		});
		expect(multiRes.status).toBe(413);

		// Unknown problem ID returns 404.
		const missingProb = await h.req(`/problems/${crypto.randomUUID()}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: { version: 3, document: sampleDocument() },
		});
		expect(missingProb.status).toBe(404);
	});

	it('persists three-day-streak badge when saving a draft on the third consecutive UTC day', async () => {
		const fixedNow = new Date('2026-10-03T12:00:00.000Z');
		const h = createTestHarness({ db: schemaDb.db, now: () => fixedNow });
		const { problemId, attempt } = await createProblemAndDraft(h);

		for (const savedAt of ['2026-10-01T23:59:00.000Z', '2026-10-02T00:01:00.000Z']) {
			await schemaDb.db.query(
				"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, saved_at, created_at, updated_at) VALUES ($1,$2,'saved','{}','','not_accepted','with_help',$3,'now','now')",
				[crypto.randomUUID(), problemId, savedAt],
			);
		}
		const savedRes = await h.req(`/problems/${problemId}/attempts/${attempt.id}/save`, {
			method: 'POST',
			body: { version: 1 },
		});
		expect(savedRes.status).toBe(200);
		const badges = (await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges')).rows.map(r => r.id);
		expect(badges).toEqual(['three-day-streak']);
	});

	it('saves draft, copies saved attempt with fresh approach IDs, enforces single draft, and hides code from search', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		const { problemId, attempt } = await createProblemAndDraft(h);

		// Parent cannot start a draft.
		const parentStart = await h.req(`/problems/${problemId}/attempts`, {
			method: 'POST',
			role: 'parent',
			body: {},
		});
		expect(parentStart.status).toBe(403);

		// Second draft while one exists returns 409 draft_exists with fields.attemptId.
		const conflictDraft = await h.req(`/problems/${problemId}/attempts`, { method: 'POST', body: {} });
		expect(conflictDraft.status).toBe(409);
		const conflictErr = await readError(conflictDraft);
		expect(conflictErr.code).toBe('draft_exists');
		expect(conflictErr.fields?.attemptId).toBe(attempt.id);

		// Update draft with searchable idea + unsearchable code, then save.
		await h.req(`/problems/${problemId}/attempts/${attempt.id}`, {
			method: 'PUT',
			body: { version: 1, document: sampleDocument() },
		});
		const savedRes = await h.req(`/problems/${problemId}/attempts/${attempt.id}/save`, {
			method: 'POST',
			body: { version: 2 },
		});
		expect(savedRes.status).toBe(200);
		const saved = (await savedRes.json()) as Attempt;
		expect(saved.state).toBe('saved');
		expect(saved.version).toBe(3);

		// Saving again returns 409.
		const doubleSave = await h.req(`/problems/${problemId}/attempts/${attempt.id}/save`, {
			method: 'POST',
			body: { version: 3 },
		});
		expect(doubleSave.status).toBe(409);

		// Invalid copyAttemptId false or 0 returns 400.
		for (const badCopy of [false, 0]) {
			const badRes = await h.req(`/problems/${problemId}/attempts`, {
				method: 'POST',
				body: { copyAttemptId: badCopy },
			});
			expect(badRes.status).toBe(400);
		}

		// Copy saved attempt gets new attempt ID and new approach IDs.
		const copiedRes = await h.req(`/problems/${problemId}/attempts`, {
			method: 'POST',
			body: { copyAttemptId: attempt.id },
		});
		expect(copiedRes.status).toBe(201);
		const copied = (await copiedRes.json()) as Attempt;
		expect(copied.id).not.toBe(attempt.id);
		expect(copied.document.approaches[0].id).not.toBe(APPROACH_ID);
		expect(copied.document.approaches[0].code).toBe('  return count\n');

		// List attempts omits document; read single includes document.
		const list = (await (await h.req(`/problems/${problemId}/attempts`)).json()) as Page<AttemptSummary>;
		expect(list.items).toHaveLength(2);
		expect('document' in list.items[0]).toBe(false);

		const single = (await (await h.req(`/problems/${problemId}/attempts/${copied.id}`)).json()) as Attempt;
		expect(single.document.approaches[0].idea).toBe('Count the needed values.');

		// Search matches idea text, not code or JSON keys.
		const foundIdea = (await (await h.req('/problems?q=' + encodeURIComponent('needed values'))).json()) as Page<Problem>;
		expect(foundIdea.items.map(p => p.id)).toEqual([problemId]);

		const hiddenCode = (await (await h.req('/problems?q=return')).json()) as Page<Problem>;
		expect(hiddenCode.items).toHaveLength(0);

		const hiddenKey = (await (await h.req('/problems?q=timecomplexity')).json()) as Page<Problem>;
		expect(hiddenKey.items).toHaveLength(0);
	});
});
