-- Drop the retired problem_tests table after 0009_cleanup moved its rows into scoped_own_tests.
-- Lock the table first so the final drain and the drop run without a lock upgrade.
-- The final drain moves rows that an older API revision wrote after 0009_cleanup.
-- Qualify every name with current_schema() so the migration never touches a problem_tests table in another schema on search_path.

DO $$
BEGIN
	IF to_regclass(format('%I.problem_tests', current_schema())) IS NOT NULL THEN
		EXECUTE format('LOCK TABLE %I.problem_tests IN ACCESS EXCLUSIVE MODE', current_schema());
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
		EXECUTE format('DROP TABLE IF EXISTS %I.problem_tests', current_schema());
	END IF;
END
$$;
