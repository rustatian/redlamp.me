-- Drain remaining problem_tests rows into scoped_own_tests, drop retired judge_runs,
-- and restrict tutor_messages.context_kind to active thread kinds ('problem', 'set').
-- Keep the empty problem_tests table present during this deploy so the running API revision
-- stays compatible during rollout and rollback.

DO $$
BEGIN
	IF to_regclass(format('%I.problem_tests', current_schema())) IS NOT NULL THEN
		EXECUTE format(
			'WITH moved AS ( ' ||
			'DELETE FROM %I.problem_tests ' ||
			'RETURNING id, problem_id, input, created_at ' ||
			') ' ||
			'INSERT INTO %I.scoped_own_tests (id, scope, ref, input, created_at) ' ||
			'SELECT id, ''problem'', problem_id::text, input, created_at ' ||
			'FROM moved ' ||
			'ON CONFLICT (id) DO NOTHING',
			current_schema(),
			current_schema()
		);
	END IF;
END
$$;

DROP TABLE IF EXISTS judge_runs;

DELETE FROM tutor_messages
WHERE context_kind NOT IN ('problem', 'set');

ALTER TABLE tutor_messages
	DROP CONSTRAINT IF EXISTS tutor_messages_context_kind_check;

ALTER TABLE tutor_messages
	ADD CONSTRAINT tutor_messages_context_kind_check
	CHECK (context_kind IN ('problem', 'set'));
