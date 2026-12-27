CREATE TABLE poleno_code (
    slug text PRIMARY KEY,
    code text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL
);

CREATE TABLE poleno_submissions (
    id uuid PRIMARY KEY,
    slug text NOT NULL,
    verdict text NOT NULL CHECK (verdict IN ('accepted', 'wrong', 'timeout', 'error')),
    failed_test bigint CHECK (failed_test IS NULL OR failed_test >= 1),
    error text,
    code text NOT NULL,
    created_at timestamptz NOT NULL
);

CREATE INDEX poleno_submissions_slug ON poleno_submissions (slug, created_at, id);
