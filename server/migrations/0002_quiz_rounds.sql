-- Active in-progress quiz rounds per deck so per-card answers persist across reloads.
CREATE TABLE quiz_rounds (
	deck text PRIMARY KEY,
	answers jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(answers) = 'object'),
	created_at timestamptz NOT NULL,
	updated_at timestamptz NOT NULL
);
