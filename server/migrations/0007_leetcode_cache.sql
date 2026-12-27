CREATE TABLE problem_leetcode_cache (
	slug text PRIMARY KEY,
	statement_text text NOT NULL,
	starter_code text NOT NULL,
	tests_json jsonb CHECK (tests_json IS NULL OR jsonb_typeof(tests_json) = 'object'),
	fetched_at timestamptz NOT NULL
);
