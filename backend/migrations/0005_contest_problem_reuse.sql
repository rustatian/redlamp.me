-- Allow a bank problem to appear in multiple contests while keeping each slug unique within one contest.
DROP INDEX IF EXISTS contest_problems_slug;
CREATE UNIQUE INDEX contest_problems_contest_slug ON contest_problems (contest_id, slug);
