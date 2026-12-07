-- PostgreSQL 18 baseline schema for redlamp.me notebook.

-- sessions stores active login tokens. created_at and expires_at are milliseconds since the Unix epoch.
CREATE TABLE sessions (
	token_hash text PRIMARY KEY,
	role text NOT NULL CHECK (role IN ('parent', 'student')),
	credential_fingerprint text NOT NULL,
	created_at bigint NOT NULL,
	expires_at bigint NOT NULL
);

CREATE INDEX sessions_expiry ON sessions (expires_at);

-- problems holds LeetCode and Codeforces problems saved to the library.
CREATE TABLE problems (
	id uuid PRIMARY KEY,
	slug text NOT NULL UNIQUE,
	number bigint,
	title text NOT NULL,
	difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
	topics text[] NOT NULL DEFAULT '{}',
	summary text NOT NULL,
	search_text text NOT NULL,
	understanding text NOT NULL DEFAULT 'needs_practice' CHECK (understanding IN ('needs_practice', 'with_help', 'independent')),
	next_review_date date,
	archived_at timestamptz,
	version bigint NOT NULL DEFAULT 1,
	created_at timestamptz NOT NULL,
	updated_at timestamptz NOT NULL,
	progress_version bigint NOT NULL DEFAULT 1
);

CREATE INDEX problems_topics ON problems USING GIN (topics);

-- attempts holds student drafts and saved versions. document stays text so reads preserve key order.
CREATE TABLE attempts (
	id uuid PRIMARY KEY,
	problem_id uuid NOT NULL REFERENCES problems (id),
	state text NOT NULL CHECK (state IN ('draft', 'saved')),
	document text NOT NULL CHECK (document IS JSON AND octet_length(document) <= 256000),
	search_text text NOT NULL,
	acceptance text NOT NULL CHECK (acceptance IN ('not_submitted', 'not_accepted', 'accepted')),
	understanding text NOT NULL CHECK (understanding IN ('needs_practice', 'with_help', 'independent')),
	version bigint NOT NULL DEFAULT 1,
	created_at timestamptz NOT NULL,
	updated_at timestamptz NOT NULL,
	saved_at timestamptz
);

CREATE UNIQUE INDEX one_draft_per_problem ON attempts (problem_id) WHERE state = 'draft';
CREATE INDEX attempts_problem_state ON attempts (problem_id, state, saved_at);

-- homework groups homework tasks under a title and optional due date.
CREATE TABLE homework (
	id uuid PRIMARY KEY,
	title text NOT NULL,
	instructions text NOT NULL,
	due_date date,
	version bigint NOT NULL DEFAULT 1,
	created_at timestamptz NOT NULL,
	updated_at timestamptz NOT NULL
);

-- homework_tasks assigns one problem, chapter, or quiz deck. current_submission_id FK is added after submissions.
CREATE TABLE homework_tasks (
	id uuid PRIMARY KEY,
	homework_id uuid NOT NULL REFERENCES homework (id),
	problem_id uuid REFERENCES problems (id),
	state text NOT NULL CHECK (state IN ('assigned', 'in_progress', 'submitted', 'changes_requested', 'completed', 'cancelled')),
	current_submission_id uuid,
	version bigint NOT NULL DEFAULT 1,
	created_at timestamptz NOT NULL,
	updated_at timestamptz NOT NULL,
	kind text NOT NULL DEFAULT 'problem' CHECK (kind IN ('problem', 'chapter', 'quiz')),
	set_slug text,
	chapter bigint,
	completed_at timestamptz,
	CHECK ((kind = 'problem' AND problem_id IS NOT NULL AND set_slug IS NULL AND chapter IS NULL)
		OR (kind IN ('chapter', 'quiz') AND problem_id IS NULL AND set_slug IS NOT NULL AND chapter IS NOT NULL AND chapter > 0 AND current_submission_id IS NULL AND state IN ('assigned', 'in_progress', 'completed', 'cancelled')))
);

CREATE UNIQUE INDEX one_active_task ON homework_tasks (problem_id) WHERE state IN ('assigned', 'in_progress', 'submitted', 'changes_requested');
CREATE UNIQUE INDEX one_active_content ON homework_tasks (kind, set_slug, chapter) WHERE state IN ('assigned', 'in_progress');
CREATE INDEX homework_tasks_homework ON homework_tasks (homework_id);

-- submissions links a saved attempt submitted for one version of a homework task.
CREATE TABLE submissions (
	id uuid PRIMARY KEY,
	task_id uuid NOT NULL REFERENCES homework_tasks (id),
	attempt_id uuid NOT NULL REFERENCES attempts (id),
	task_version bigint NOT NULL,
	created_at timestamptz NOT NULL,
	UNIQUE (task_id, task_version)
);

ALTER TABLE homework_tasks
	ADD CONSTRAINT homework_tasks_current_submission_id_fkey
	FOREIGN KEY (current_submission_id) REFERENCES submissions (id);

CREATE TABLE feedback (
	id uuid PRIMARY KEY,
	problem_id uuid NOT NULL REFERENCES problems (id),
	task_id uuid REFERENCES homework_tasks (id),
	submission_id uuid REFERENCES submissions (id),
	author text NOT NULL CHECK (author IN ('parent', 'student')),
	kind text NOT NULL CHECK (kind IN ('reply', 'changes_requested', 'completed')),
	body text NOT NULL,
	created_at timestamptz NOT NULL
);

CREATE INDEX feedback_problem ON feedback (problem_id, created_at);

CREATE TABLE reviews (
	id uuid PRIMARY KEY,
	problem_id uuid NOT NULL REFERENCES problems (id),
	result text NOT NULL CHECK (result IN ('needs_practice', 'with_help', 'independent')),
	note text NOT NULL,
	reviewed_on date NOT NULL,
	next_review_date date,
	created_at timestamptz NOT NULL
);

CREATE INDEX reviews_problem_date ON reviews (problem_id, reviewed_on);

CREATE TABLE discussion_reads (
	role text NOT NULL CHECK (role IN ('parent', 'student')),
	problem_id uuid NOT NULL REFERENCES problems (id),
	read_at timestamptz NOT NULL,
	PRIMARY KEY (role, problem_id)
);

CREATE TABLE problem_sets (
	problem_id uuid NOT NULL REFERENCES problems (id),
	set_slug text NOT NULL,
	PRIMARY KEY (problem_id, set_slug)
);

CREATE TABLE homework_sets (
	homework_id uuid NOT NULL REFERENCES homework (id),
	set_slug text NOT NULL,
	PRIMARY KEY (homework_id, set_slug)
);

-- tutor_messages keeps AI tutor threads. context_ref stays text because it stores problem UUIDs or set slugs.
CREATE TABLE tutor_messages (
	id uuid PRIMARY KEY,
	context_kind text NOT NULL CHECK (context_kind IN ('problem', 'set', 'lesson')),
	context_ref text NOT NULL,
	author text NOT NULL CHECK (author IN ('student', 'assistant')),
	body text NOT NULL,
	quote text,
	created_at timestamptz NOT NULL
);

CREATE INDEX tutor_messages_thread ON tutor_messages (context_kind, context_ref, created_at);

-- card_answers is kept read-only for historical XP and badge counts.
CREATE TABLE card_answers (
	id uuid PRIMARY KEY,
	card_id text NOT NULL,
	correct boolean NOT NULL,
	interval_days bigint NOT NULL CHECK (interval_days IN (1, 3, 7, 14, 30)),
	answered_on date NOT NULL,
	next_date date NOT NULL,
	created_at timestamptz NOT NULL,
	UNIQUE (card_id, answered_on)
);

CREATE TABLE problem_tests (
	id uuid PRIMARY KEY,
	problem_id uuid NOT NULL REFERENCES problems (id),
	input text NOT NULL,
	created_at timestamptz NOT NULL
);

CREATE INDEX problem_tests_problem ON problem_tests (problem_id, created_at);

CREATE TABLE test_runs (
	id uuid PRIMARY KEY,
	problem_id uuid NOT NULL REFERENCES problems (id),
	attempt_id uuid NOT NULL REFERENCES attempts (id),
	approach_id uuid NOT NULL,
	code_hash text NOT NULL,
	passed bigint NOT NULL,
	total bigint NOT NULL,
	run_on date NOT NULL,
	created_at timestamptz NOT NULL
);

CREATE INDEX test_runs_problem ON test_runs (problem_id, run_on);

-- judge_runs tracks issued hidden-test seeds. seed keeps bigint to store uint32 values.
CREATE TABLE judge_runs (
	problem_id uuid NOT NULL REFERENCES problems (id),
	seed bigint NOT NULL,
	created_at timestamptz NOT NULL,
	PRIMARY KEY (problem_id, seed)
);

CREATE TABLE visits (
	day date PRIMARY KEY
);

CREATE TABLE quiz_attempts (
	id uuid PRIMARY KEY,
	deck text NOT NULL,
	correct bigint NOT NULL,
	total bigint NOT NULL CHECK (total > 0 AND correct BETWEEN 0 AND total),
	passed boolean NOT NULL,
	created_at timestamptz NOT NULL
);

CREATE TABLE earned_badges (
	id text PRIMARY KEY CHECK (id <> 'level-five')
);

CREATE TABLE contests (
	id uuid PRIMARY KEY,
	started_at timestamptz NOT NULL,
	ends_at timestamptz NOT NULL
);

CREATE TABLE contest_problems (
	contest_id uuid NOT NULL REFERENCES contests (id),
	position bigint NOT NULL CHECK (position BETWEEN 1 AND 4),
	slug text NOT NULL,
	title text NOT NULL,
	rating bigint NOT NULL,
	topic text NOT NULL,
	difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
	points bigint NOT NULL,
	code text NOT NULL DEFAULT '',
	PRIMARY KEY (contest_id, position)
);

CREATE UNIQUE INDEX contest_problems_slug ON contest_problems (slug);

CREATE TABLE contest_submissions (
	id uuid PRIMARY KEY,
	contest_id uuid NOT NULL,
	position bigint NOT NULL CHECK (position BETWEEN 1 AND 4),
	verdict text NOT NULL CHECK (verdict IN ('accepted', 'wrong', 'timeout', 'error')),
	failed_test bigint,
	error text,
	code text NOT NULL,
	created_at timestamptz NOT NULL,
	FOREIGN KEY (contest_id, position) REFERENCES contest_problems (contest_id, position)
);
