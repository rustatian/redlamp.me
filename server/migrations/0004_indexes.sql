-- Add indexes for contest submissions, quiz deck lookups, and latest test runs, and drop unused problems_topics GIN index.
DROP INDEX IF EXISTS problems_topics;

CREATE INDEX contest_submissions_problem ON contest_submissions (contest_id, position, created_at, id);
CREATE UNIQUE INDEX contest_submissions_accepted ON contest_submissions (contest_id, position) WHERE verdict = 'accepted';
CREATE INDEX quiz_attempts_deck_created ON quiz_attempts (deck, created_at DESC);
CREATE INDEX test_runs_attempt_approach ON test_runs (problem_id, attempt_id, approach_id, created_at DESC, id DESC);
