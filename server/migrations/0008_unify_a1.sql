-- Unify scoped own tests across problem, contest, and poleno workspaces,
-- and widen contest_problems.difficulty to include olympiad problems.

CREATE TABLE IF NOT EXISTS scoped_own_tests (
	id uuid PRIMARY KEY,
	scope text NOT NULL CHECK (scope IN ('problem', 'contest', 'poleno')),
	ref text NOT NULL,
	input text NOT NULL CHECK (octet_length(input) <= 65536),
	created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scoped_own_tests_scope_ref
	ON scoped_own_tests (scope, ref, created_at);

INSERT INTO scoped_own_tests (id, scope, ref, input, created_at)
SELECT id, 'problem', problem_id::text, input, created_at
FROM problem_tests
ON CONFLICT (id) DO NOTHING;

ALTER TABLE contest_problems
	DROP CONSTRAINT IF EXISTS contest_problems_difficulty_check;

ALTER TABLE contest_problems
	ADD CONSTRAINT contest_problems_difficulty_check
	CHECK (difficulty IN ('easy', 'medium', 'hard', 'olympiad'));
