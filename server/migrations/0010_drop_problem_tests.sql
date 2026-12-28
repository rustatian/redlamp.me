-- Drop the retired problem_tests table after 0009_cleanup moved its rows into scoped_own_tests.
-- Lock the table first so the final copy and the drop run without a lock upgrade.
-- The final copy keeps rows that an older API revision wrote after 0009_cleanup.
-- Qualify every name with current_schema() so the migration never touches a problem_tests table in another schema on search_path.

DO $$
DECLARE
	schema_name text := current_schema();
BEGIN
	IF to_regclass(format('%I.problem_tests', schema_name)) IS NOT NULL THEN
		EXECUTE format('LOCK TABLE %I.problem_tests IN ACCESS EXCLUSIVE MODE', schema_name);
		EXECUTE format(
			'INSERT INTO %1$I.scoped_own_tests (id, scope, ref, input, created_at) ' ||
			'SELECT id, ''problem'', problem_id::text, input, created_at ' ||
			'FROM %1$I.problem_tests ' ||
			'ON CONFLICT (id) DO NOTHING',
			schema_name
		);
		EXECUTE format('DROP TABLE %I.problem_tests', schema_name);
	END IF;
END
$$;
