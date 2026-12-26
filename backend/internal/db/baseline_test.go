package db

import (
	"errors"
	"io/fs"
	"slices"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/rustatian/redlamp.me/backend/internal/dbtest"
	"github.com/rustatian/redlamp.me/backend/migrations"
)

func baseline(t *testing.T) *pgxpool.Pool {
	t.Helper()
	pool := dbtest.New(t)
	if _, err := Migrate(t.Context(), pool, migrations.FS); err != nil {
		t.Fatal(err)
	}
	return pool
}

func TestBaselineTables(t *testing.T) {
	tests := []struct {
		name    string
		columns string
	}{
		{name: "attempts", columns: "id,problem_id,state,document,search_text,acceptance,understanding,version,created_at,updated_at,saved_at"},
		{name: "card_answers", columns: "id,card_id,correct,interval_days,answered_on,next_date,created_at"},
		{name: "contest_problems", columns: "contest_id,position,slug,title,rating,topic,difficulty,points,code"},
		{name: "contest_submissions", columns: "id,contest_id,position,verdict,failed_test,error,code,created_at"},
		{name: "contests", columns: "id,started_at,ends_at"},
		{name: "earned_badges", columns: "id"},
		{name: "judge_runs", columns: "problem_id,seed,created_at"},
		{name: "poleno_code", columns: "slug,code,updated_at"},
		{name: "poleno_submissions", columns: "id,slug,verdict,failed_test,error,code,created_at"},
		{name: "problem_leetcode_cache", columns: "slug,statement_text,starter_code,tests_json,fetched_at"},
		{name: "problem_sets", columns: "problem_id,set_slug"},
		{name: "problem_tests", columns: "id,problem_id,input,created_at"},
		{name: "problems", columns: "id,slug,number,title,difficulty,topics,summary,search_text,understanding,next_review_date,archived_at,version,created_at,updated_at,progress_version"},
		{name: "quiz_attempts", columns: "id,deck,correct,total,passed,created_at"},
		{name: "quiz_rounds", columns: "deck,answers,created_at,updated_at"},
		{name: "reviews", columns: "id,problem_id,result,note,reviewed_on,next_review_date,created_at"},
		{name: "sessions", columns: "token_hash,role,credential_fingerprint,created_at,expires_at"},
		{name: "test_runs", columns: "id,problem_id,attempt_id,approach_id,code_hash,passed,total,run_on,created_at"},
		{name: "tutor_messages", columns: "id,context_kind,context_ref,author,body,quote,created_at"},
		{name: "visits", columns: "day"},
	}
	ctx := t.Context()
	pool := baseline(t)
	want := []string{"schema_migrations"}
	for _, tt := range tests {
		want = append(want, tt.name)
		t.Run(tt.name, func(t *testing.T) {
			var columns string
			err := pool.QueryRow(ctx, "SELECT coalesce(string_agg(column_name, ',' ORDER BY ordinal_position), '') FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1", tt.name).Scan(&columns)
			if err != nil {
				t.Fatal(err)
			}
			if columns != tt.columns {
				t.Errorf("columns = %s, want %s", columns, tt.columns)
			}
		})
	}
	slices.Sort(want)
	var tables []string
	if err := pool.QueryRow(ctx, "SELECT array_agg(table_name::text ORDER BY table_name) FROM information_schema.tables WHERE table_schema = current_schema()").Scan(&tables); err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(tables, want) {
		t.Errorf("tables = %v, want %v", tables, want)
	}
}

func TestBaselineIndexes(t *testing.T) {
	tests := []struct {
		name    string
		table   string
		columns string
		unique  bool
	}{
		{name: "sessions_expiry", table: "sessions", columns: "expires_at"},
		{name: "one_draft_per_problem", table: "attempts", columns: "problem_id", unique: true},
		{name: "attempts_problem_state", table: "attempts", columns: "problem_id,state,saved_at"},
		{name: "reviews_problem_date", table: "reviews", columns: "problem_id,reviewed_on"},
		{name: "tutor_messages_thread", table: "tutor_messages", columns: "context_kind,context_ref,created_at"},
		{name: "problem_tests_problem", table: "problem_tests", columns: "problem_id,created_at"},
		{name: "test_runs_problem", table: "test_runs", columns: "problem_id,run_on"},
		{name: "test_runs_attempt_approach", table: "test_runs", columns: "problem_id,attempt_id,approach_id,created_at,id"},
		{name: "quiz_attempts_deck_created", table: "quiz_attempts", columns: "deck,created_at"},
		{name: "contest_problems_contest_slug", table: "contest_problems", columns: "contest_id,slug", unique: true},
		{name: "contest_submissions_problem", table: "contest_submissions", columns: "contest_id,position,created_at,id"},
		{name: "contest_submissions_accepted", table: "contest_submissions", columns: "contest_id,position", unique: true},
		{name: "poleno_submissions_slug", table: "poleno_submissions", columns: "slug,created_at,id"},
	}
	ctx := t.Context()
	pool := baseline(t)
	for _, name := range []string{"problems_topics", "contest_problems_slug"} {
		t.Run(name+" is dropped", func(t *testing.T) {
			var dropped *string
			if err := pool.QueryRow(ctx, "SELECT to_regclass($1)::text", name).Scan(&dropped); err != nil {
				t.Fatal(err)
			}
			if dropped != nil {
				t.Errorf("%s index = %q, want dropped", name, *dropped)
			}
		})
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var table, columns string
			var unique bool
			err := pool.QueryRow(ctx, `SELECT t.relname, i.indisunique, (SELECT string_agg(a.attname, ',' ORDER BY k.n)
					FROM unnest(i.indkey::int2[]) WITH ORDINALITY AS k (attnum, n) JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum)
				FROM pg_index i JOIN pg_class t ON t.oid = i.indrelid WHERE i.indexrelid = to_regclass($1)`, tt.name).Scan(&table, &unique, &columns)
			if err != nil {
				t.Fatal(err)
			}
			if table != tt.table || columns != tt.columns || unique != tt.unique {
				t.Errorf("index = %s(%s) unique %v, want %s(%s) unique %v", table, columns, unique, tt.table, tt.columns, tt.unique)
			}
		})
	}
}

func sqlState(err error) string {
	if pgErr, ok := errors.AsType[*pgconn.PgError](err); ok {
		return pgErr.Code
	}
	if err != nil {
		return err.Error()
	}
	return ""
}

// TestBaselineRules runs ordered SQL checks on one database; earlier accepted inserts provide rows for later cases.
func TestBaselineRules(t *testing.T) {
	ctx := t.Context()
	pool := baseline(t)
	const (
		ts  = "2026-10-07T00:00:00Z"
		p1  = "00000000-0000-4000-8000-000000000001"
		p2  = "00000000-0000-4000-8000-000000000002"
		a1  = "00000000-0000-4000-8000-000000000011"
		a2  = "00000000-0000-4000-8000-000000000012"
		a3  = "00000000-0000-4000-8000-000000000013"
		a4  = "00000000-0000-4000-8000-000000000014"
		a5  = "00000000-0000-4000-8000-000000000015"
		a6  = "00000000-0000-4000-8000-000000000016"
		c1  = "00000000-0000-4000-8000-000000000051"
		c2  = "00000000-0000-4000-8000-000000000052"
		c3  = "00000000-0000-4000-8000-000000000053"
		q1  = "00000000-0000-4000-8000-000000000061"
		k1  = "00000000-0000-4000-8000-000000000071"
		k2  = "00000000-0000-4000-8000-000000000072"
		cs1 = "00000000-0000-4000-8000-000000000081"
		cs2 = "00000000-0000-4000-8000-000000000082"
		cs3 = "00000000-0000-4000-8000-000000000083"
		cs4 = "00000000-0000-4000-8000-000000000084"
		cs5 = "00000000-0000-4000-8000-000000000085"
		cs6 = "00000000-0000-4000-8000-000000000086"
		ps1 = "00000000-0000-4000-8000-000000000091"
		ps2 = "00000000-0000-4000-8000-000000000092"
		ps3 = "00000000-0000-4000-8000-000000000093"
		ps4 = "00000000-0000-4000-8000-000000000094"
		ps5 = "00000000-0000-4000-8000-000000000095"
	)
	for _, sql := range []string{
		"INSERT INTO problems (id, slug, title, difficulty, topics, summary, search_text, created_at, updated_at) VALUES ('" + p1 + "', 'two-sum', 'Two Sum', 'easy', '{\"Array\"}', '', 'two sum', '" + ts + "', '" + ts + "')",
		"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES ('" + a1 + "', '" + p1 + "', 'draft', '{}', '', 'not_submitted', 'needs_practice', '" + ts + "', '" + ts + "')",
		"INSERT INTO card_answers VALUES ('" + c1 + "', 'card', true, 1, '2026-10-07', '2026-10-08', '" + ts + "')",
		"INSERT INTO contests VALUES ('" + k1 + "', '" + ts + "', '2026-10-07T01:30:00Z')",
		"INSERT INTO contests VALUES ('" + k2 + "', '" + ts + "', '2026-10-07T01:30:00Z')",
		"INSERT INTO contest_problems VALUES ('" + k1 + "', 1, 'cf-1-a', 'Watermelon', 800, 'Math', 'easy', 3, '')",
	} {
		if _, err := pool.Exec(ctx, sql); err != nil {
			t.Fatalf("%s: %v", sql, err)
		}
	}
	const attempt = "INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES "
	tests := []struct {
		name     string
		sql      string
		wantCode string
	}{
		{name: "one_draft_per_problem rejects a second draft of a problem", sql: attempt + "('" + a2 + "', '" + p1 + "', 'draft', '{}', '', 'not_submitted', 'needs_practice', '" + ts + "', '" + ts + "')", wantCode: "23505"},
		{name: "one_draft_per_problem accepts a saved attempt next to the draft", sql: attempt + "('" + a3 + "', '" + p1 + "', 'saved', '{}', '', 'accepted', 'with_help', '" + ts + "', '" + ts + "')"},
		{name: "an attempt document is JSON", sql: attempt + "('" + a4 + "', '" + p1 + "', 'saved', '{', '', 'accepted', 'with_help', '" + ts + "', '" + ts + "')", wantCode: "23514"},
		{name: "an attempt document of 256000 bytes is stored", sql: attempt + "('" + a5 + "', '" + p1 + "', 'saved', '\"' || repeat('я', 127999) || '\"', '', 'accepted', 'with_help', '" + ts + "', '" + ts + "')"},
		{name: "an attempt document of 256002 bytes in 128002 characters is too large", sql: attempt + "('" + a6 + "', '" + p1 + "', 'saved', '\"' || repeat('я', 128000) || '\"', '', 'accepted', 'with_help', '" + ts + "', '" + ts + "')", wantCode: "23514"},
		{name: "a problem slug is unique", sql: "INSERT INTO problems (id, slug, title, difficulty, summary, search_text, created_at, updated_at) VALUES ('" + p2 + "', 'two-sum', 'Two Sum', 'easy', '', '', '" + ts + "', '" + ts + "')", wantCode: "23505"},
		{name: "the level badge is not stored", sql: "INSERT INTO earned_badges VALUES ('level-five')", wantCode: "23514"},
		{name: "a quiz attempt has no more correct answers than cards", sql: "INSERT INTO quiz_attempts VALUES ('" + q1 + "', 'deck', 3, 2, true, '" + ts + "')", wantCode: "23514"},
		{name: "a quiz round stores an answers object", sql: "INSERT INTO quiz_rounds VALUES ('deck', '{}'::jsonb, '" + ts + "', '" + ts + "')"},
		{name: "a quiz round rejects non-object answers", sql: "INSERT INTO quiz_rounds VALUES ('deck-bad', '[]'::jsonb, '" + ts + "', '" + ts + "')", wantCode: "23514"},
		{name: "a card has one answer for each day", sql: "INSERT INTO card_answers VALUES ('" + c2 + "', 'card', false, 1, '2026-10-07', '2026-10-08', '" + ts + "')", wantCode: "23505"},
		{name: "a card interval is one of the five steps", sql: "INSERT INTO card_answers VALUES ('" + c3 + "', 'card', true, 2, '2026-10-09', '2026-10-11', '" + ts + "')", wantCode: "23514"},
		{name: "a judge seed uses 32 bits without a sign", sql: "INSERT INTO judge_runs VALUES ('" + p1 + "', 4294967295, '" + ts + "')"},
		{name: "a session time is in milliseconds", sql: "INSERT INTO sessions VALUES ('hash', 'student', 'fingerprint', 1794787200000, 1795392000000)"},
		{name: "contest_problems allows reusing a slug in another contest", sql: "INSERT INTO contest_problems VALUES ('" + k2 + "', 1, 'cf-1-a', 'Watermelon', 800, 'Math', 'easy', 3, '')"},
		{name: "contest_problems_contest_slug rejects a duplicate slug in the same contest", sql: "INSERT INTO contest_problems VALUES ('" + k1 + "', 2, 'cf-1-a', 'Watermelon', 800, 'Math', 'easy', 3, '')", wantCode: "23505"},
		{name: "contest submission accepts existing contest problem", sql: "INSERT INTO contest_submissions VALUES ('" + cs1 + "', '" + k1 + "', 1, 'accepted', NULL, NULL, 'pass', '" + ts + "')"},
		{name: "contest_submissions_accepted rejects a second accepted row for the same problem", sql: "INSERT INTO contest_submissions VALUES ('" + cs4 + "', '" + k1 + "', 1, 'accepted', NULL, NULL, 'pass2', '" + ts + "')", wantCode: "23505"},
		{name: "contest_submissions_accepted allows multiple non-accepted rows for the same problem", sql: "INSERT INTO contest_submissions VALUES ('" + cs5 + "', '" + k1 + "', 1, 'wrong', 1, NULL, 'fail1', '" + ts + "'), ('" + cs6 + "', '" + k1 + "', 1, 'wrong', 2, NULL, 'fail2', '" + ts + "')"},
		{name: "contest submission rejects nonexistent problem position", sql: "INSERT INTO contest_submissions VALUES ('" + cs2 + "', '" + k1 + "', 2, 'wrong', 1, NULL, 'pass', '" + ts + "')", wantCode: "23503"},
		{name: "contest submission rejects position outside 1..4", sql: "INSERT INTO contest_submissions VALUES ('" + cs3 + "', '" + k1 + "', 5, 'wrong', 1, NULL, 'pass', '" + ts + "')", wantCode: "23514"},
		{name: "poleno_code stores a draft", sql: "INSERT INTO poleno_code VALUES ('ro26-1a', 'print(1)', '" + ts + "')"},
		{name: "poleno_submissions accepts a first accepted submission", sql: "INSERT INTO poleno_submissions VALUES ('" + ps1 + "', 'ro26-1a', 'accepted', NULL, NULL, 'pass1', '" + ts + "')"},
		{name: "poleno_submissions allows a second accepted submission for the same slug", sql: "INSERT INTO poleno_submissions VALUES ('" + ps2 + "', 'ro26-1a', 'accepted', NULL, NULL, 'pass2', '" + ts + "')"},
		{name: "poleno_submissions accepts wrong verdict with failed_test 1", sql: "INSERT INTO poleno_submissions VALUES ('" + ps3 + "', 'ro26-1a', 'wrong', 1, NULL, 'fail', '" + ts + "')"},
		{name: "poleno_submissions rejects invalid verdict", sql: "INSERT INTO poleno_submissions VALUES ('" + ps4 + "', 'ro26-1a', 'skipped', NULL, NULL, 'bad', '" + ts + "')", wantCode: "23514"},
		{name: "poleno_submissions rejects failed_test below 1", sql: "INSERT INTO poleno_submissions VALUES ('" + ps5 + "', 'ro26-1a', 'wrong', 0, NULL, 'bad', '" + ts + "')", wantCode: "23514"},
		{name: "problem_leetcode_cache stores cached LeetCode metadata", sql: "INSERT INTO problem_leetcode_cache VALUES ('two-sum', 'Find two numbers.', 'class Solution:\n    pass', '{\"spec\":{\"mode\":\"call\",\"method\":\"twoSum\"},\"cases\":[]}'::jsonb, '" + ts + "')"},
		{name: "problem_leetcode_cache allows null tests_json for non-runnable problems", sql: "INSERT INTO problem_leetcode_cache VALUES ('lru-cache', 'Design LRU.', 'class LRUCache:\n    pass', NULL, '" + ts + "')"},
		{name: "problem_leetcode_cache rejects JSON array tests_json", sql: "INSERT INTO problem_leetcode_cache VALUES ('bad-array', 'Statement.', 'class Solution:\n    pass', '[]'::jsonb, '" + ts + "')", wantCode: "23514"},
		{name: "problem_leetcode_cache rejects JSON null tests_json", sql: "INSERT INTO problem_leetcode_cache VALUES ('bad-null', 'Statement.', 'class Solution:\n    pass', 'null'::jsonb, '" + ts + "')", wantCode: "23514"},
		{name: "the ChatGPT connection has no table", sql: "SELECT 1 FROM tutor_account", wantCode: "42P01"},
		{name: "quiz_decks guard table is absent", sql: "SELECT 1 FROM quiz_decks", wantCode: "42P01"},
		{name: "contest_starts guard table is absent", sql: "SELECT 1 FROM contest_starts", wantCode: "42P01"},
		{name: "homework table is absent", sql: "SELECT 1 FROM homework", wantCode: "42P01"},
		{name: "homework_tasks table is absent", sql: "SELECT 1 FROM homework_tasks", wantCode: "42P01"},
		{name: "submissions table is absent", sql: "SELECT 1 FROM submissions", wantCode: "42P01"},
		{name: "feedback table is absent", sql: "SELECT 1 FROM feedback", wantCode: "42P01"},
		{name: "discussion_reads table is absent", sql: "SELECT 1 FROM discussion_reads", wantCode: "42P01"},
		{name: "homework_sets table is absent", sql: "SELECT 1 FROM homework_sets", wantCode: "42P01"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := pool.Exec(ctx, tt.sql)
			if got := sqlState(err); got != tt.wantCode {
				t.Errorf("SQLSTATE %q (%v), want %q\n%s", got, err, tt.wantCode, strings.TrimSpace(tt.sql))
			}
		})
	}
}

func TestRemoveHomeworkMigration(t *testing.T) {
	ctx := t.Context()
	pool := dbtest.New(t)

	before := fstest.MapFS{}
	for _, name := range []string{"0001_baseline.sql", "0002_quiz_rounds.sql"} {
		data, err := fs.ReadFile(migrations.FS, name)
		if err != nil {
			t.Fatal(err)
		}
		before[name] = &fstest.MapFile{Data: data}
	}
	if _, err := Migrate(ctx, pool, before); err != nil {
		t.Fatal(err)
	}

	const (
		ts = "2026-10-07T00:00:00Z"
		p1 = "00000000-0000-4000-8000-000000000001"
		a1 = "00000000-0000-4000-8000-000000000011"
		h1 = "00000000-0000-4000-8000-000000000021"
		t1 = "00000000-0000-4000-8000-000000000031"
		s1 = "00000000-0000-4000-8000-000000000041"
		f1 = "00000000-0000-4000-8000-000000000051"
	)
	for _, stmt := range []string{
		"INSERT INTO problems (id, slug, title, difficulty, topics, summary, search_text, created_at, updated_at) VALUES ('" + p1 + "', 'two-sum', 'Two Sum', 'easy', '{\"Array\"}', '', 'two sum', '" + ts + "', '" + ts + "')",
		"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES ('" + a1 + "', '" + p1 + "', 'saved', '{}', '', 'accepted', 'independent', '" + ts + "', '" + ts + "')",
		"INSERT INTO homework (id, title, instructions, due_date, created_at, updated_at) VALUES ('" + h1 + "', 'Week 41', '', '2026-10-01', '" + ts + "', '" + ts + "')",
		"INSERT INTO homework_sets (homework_id, set_slug) VALUES ('" + h1 + "', 'two-pointers')",
		"INSERT INTO homework_tasks (id, homework_id, problem_id, state, created_at, updated_at) VALUES ('" + t1 + "', '" + h1 + "', '" + p1 + "', 'submitted', '" + ts + "', '" + ts + "')",
		"INSERT INTO submissions (id, task_id, attempt_id, task_version, created_at) VALUES ('" + s1 + "', '" + t1 + "', '" + a1 + "', 1, '" + ts + "')",
		"UPDATE homework_tasks SET current_submission_id = '" + s1 + "' WHERE id = '" + t1 + "'",
		"INSERT INTO feedback (id, problem_id, task_id, submission_id, author, kind, body, created_at) VALUES ('" + f1 + "', '" + p1 + "', '" + t1 + "', '" + s1 + "', 'parent', 'completed', 'Good', '" + ts + "')",
		"INSERT INTO discussion_reads (role, problem_id, read_at) VALUES ('student', '" + p1 + "', '" + ts + "')",
		"INSERT INTO earned_badges (id) VALUES ('first-accept'), ('on-time-five')",
	} {
		if _, err := pool.Exec(ctx, stmt); err != nil {
			t.Fatalf("%s: %v", stmt, err)
		}
	}

	applied, err := Migrate(ctx, pool, migrations.FS)
	if err != nil {
		t.Fatalf("Migrate(0003..0007): %v", err)
	}
	if !slices.Equal(applied, []string{"0003_remove_homework", "0004_indexes", "0005_contest_problem_reuse", "0006_poleno", "0007_leetcode_cache"}) {
		t.Errorf("applied = %v, want [0003_remove_homework 0004_indexes 0005_contest_problem_reuse 0006_poleno 0007_leetcode_cache]", applied)
	}

	var badges []string
	if err := pool.QueryRow(ctx, "SELECT coalesce(array_agg(id ORDER BY id), '{}') FROM earned_badges").Scan(&badges); err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(badges, []string{"first-accept"}) {
		t.Errorf("earned_badges = %v, want [first-accept]", badges)
	}

	var kept int
	if err := pool.QueryRow(ctx, "SELECT count(*) FROM attempts WHERE id = $1", a1).Scan(&kept); err != nil {
		t.Fatal(err)
	}
	if kept != 1 {
		t.Errorf("kept attempts = %d, want 1", kept)
	}
}
