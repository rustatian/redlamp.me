-- Drop retired judge_runs and problem_tests tables after a final backfill into scoped_own_tests,
-- and restrict tutor_messages.context_kind to active thread kinds ('problem', 'set').

DO $$
BEGIN
	IF to_regclass(format('%I.problem_tests', current_schema())) IS NOT NULL THEN
		EXECUTE format(
			'INSERT INTO %I.scoped_own_tests (id, scope, ref, input, created_at) ' ||
			'SELECT id, ''problem'', problem_id::text, input, created_at ' ||
			'FROM %I.problem_tests ' ||
			'ON CONFLICT (id) DO NOTHING',
			current_schema(),
			current_schema()
		);
	END IF;
END
$$;

DROP TABLE IF EXISTS judge_runs;
DROP TABLE IF EXISTS problem_tests;

DELETE FROM tutor_messages
WHERE context_kind NOT IN ('problem', 'set');

ALTER TABLE tutor_messages
	DROP CONSTRAINT IF EXISTS tutor_messages_context_kind_check;

ALTER TABLE tutor_messages
	ADD CONSTRAINT tutor_messages_context_kind_check
	CHECK (context_kind IN ('problem', 'set'));
