package db

import (
	"errors"
	"slices"
	"strings"
	"testing"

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
		{name: "discussion_reads", columns: "role,problem_id,read_at"},
		{name: "earned_badges", columns: "id"},
		{name: "feedback", columns: "id,problem_id,task_id,submission_id,author,kind,body,created_at"},
		{name: "homework", columns: "id,title,instructions,due_date,version,created_at,updated_at"},
		{name: "homework_sets", columns: "homework_id,set_slug"},
		{name: "homework_tasks", columns: "id,homework_id,problem_id,state,current_submission_id,version,created_at,updated_at,kind,set_slug,chapter,completed_at"},
		{name: "judge_runs", columns: "problem_id,seed,created_at"},
		{name: "problem_sets", columns: "problem_id,set_slug"},
		{name: "problem_tests", columns: "id,problem_id,input,created_at"},
		{name: "problems", columns: "id,slug,number,title,difficulty,topics,summary,search_text,understanding,next_review_date,archived_at,version,created_at,updated_at,progress_version"},
		{name: "quiz_attempts", columns: "id,deck,correct,total,passed,created_at"},
		{name: "quiz_rounds", columns: "deck,answers,created_at,updated_at"},
		{name: "reviews", columns: "id,problem_id,result,note,reviewed_on,next_review_date,created_at"},
		{name: "sessions", columns: "token_hash,role,credential_fingerprint,created_at,expires_at"},
		{name: "submissions", columns: "id,task_id,attempt_id,task_version,created_at"},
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
		{name: "problems_topics", table: "problems", columns: "topics"},
		{name: "one_draft_per_problem", table: "attempts", columns: "problem_id", unique: true},
		{name: "attempts_problem_state", table: "attempts", columns: "problem_id,state,saved_at"},
		{name: "one_active_task", table: "homework_tasks", columns: "problem_id", unique: true},
		{name: "one_active_content", table: "homework_tasks", columns: "kind,set_slug,chapter", unique: true},
		{name: "homework_tasks_homework", table: "homework_tasks", columns: "homework_id"},
		{name: "feedback_problem", table: "feedback", columns: "problem_id,created_at"},
		{name: "reviews_problem_date", table: "reviews", columns: "problem_id,reviewed_on"},
		{name: "tutor_messages_thread", table: "tutor_messages", columns: "context_kind,context_ref,created_at"},
		{name: "problem_tests_problem", table: "problem_tests", columns: "problem_id,created_at"},
		{name: "test_runs_problem", table: "test_runs", columns: "problem_id,run_on"},
		{name: "contest_problems_slug", table: "contest_problems", columns: "slug", unique: true},
	}
	ctx := t.Context()
	pool := baseline(t)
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
		ts   = "2026-10-07T00:00:00Z"
		p1   = "00000000-0000-4000-8000-000000000001"
		p2   = "00000000-0000-4000-8000-000000000002"
		a1   = "00000000-0000-4000-8000-000000000011"
		a2   = "00000000-0000-4000-8000-000000000012"
		a3   = "00000000-0000-4000-8000-000000000013"
		a4   = "00000000-0000-4000-8000-000000000014"
		a5   = "00000000-0000-4000-8000-000000000015"
		a6   = "00000000-0000-4000-8000-000000000016"
		h1   = "00000000-0000-4000-8000-000000000021"
		t1   = "00000000-0000-4000-8000-000000000031"
		t2   = "00000000-0000-4000-8000-000000000032"
		t3   = "00000000-0000-4000-8000-000000000033"
		t4   = "00000000-0000-4000-8000-000000000034"
		t5   = "00000000-0000-4000-8000-000000000035"
		t6   = "00000000-0000-4000-8000-000000000036"
		t7   = "00000000-0000-4000-8000-000000000037"
		t8   = "00000000-0000-4000-8000-000000000038"
		t9   = "00000000-0000-4000-8000-000000000039"
		t10  = "00000000-0000-4000-8000-00000000003a"
		t11  = "00000000-0000-4000-8000-00000000003b"
		s1   = "00000000-0000-4000-8000-000000000041"
		s2   = "00000000-0000-4000-8000-000000000042"
		s3   = "00000000-0000-4000-8000-000000000043"
		c1   = "00000000-0000-4000-8000-000000000051"
		c2   = "00000000-0000-4000-8000-000000000052"
		c3   = "00000000-0000-4000-8000-000000000053"
		q1   = "00000000-0000-4000-8000-000000000061"
		k1   = "00000000-0000-4000-8000-000000000071"
		cs1  = "00000000-0000-4000-8000-000000000081"
		cs2  = "00000000-0000-4000-8000-000000000082"
		cs3  = "00000000-0000-4000-8000-000000000083"
		miss = "ffffffff-ffff-4fff-8fff-ffffffffffff"
	)
	for _, sql := range []string{
		"INSERT INTO problems (id, slug, title, difficulty, topics, summary, search_text, created_at, updated_at) VALUES ('" + p1 + "', 'two-sum', 'Two Sum', 'easy', '{\"Array\"}', '', 'two sum', '" + ts + "', '" + ts + "')",
		"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES ('" + a1 + "', '" + p1 + "', 'draft', '{}', '', 'not_submitted', 'needs_practice', '" + ts + "', '" + ts + "')",
		"INSERT INTO homework (id, title, instructions, created_at, updated_at) VALUES ('" + h1 + "', 'Week 41', '', '" + ts + "', '" + ts + "')",
		"INSERT INTO homework_tasks (id, homework_id, problem_id, state, created_at, updated_at) VALUES ('" + t1 + "', '" + h1 + "', '" + p1 + "', 'assigned', '" + ts + "', '" + ts + "')",
		"INSERT INTO homework_tasks (id, homework_id, state, created_at, updated_at, kind, set_slug, chapter) VALUES ('" + t2 + "', '" + h1 + "', 'assigned', '" + ts + "', '" + ts + "', 'chapter', 'two-pointers', 1)",
		"INSERT INTO submissions VALUES ('" + s1 + "', '" + t1 + "', '" + a1 + "', 2, '" + ts + "')",
		"INSERT INTO card_answers VALUES ('" + c1 + "', 'card', true, 1, '2026-10-07', '2026-10-08', '" + ts + "')",
		"INSERT INTO contests VALUES ('" + k1 + "', '" + ts + "', '2026-10-07T01:30:00Z')",
		"INSERT INTO contest_problems VALUES ('" + k1 + "', 1, 'cf-1-a', 'Watermelon', 800, 'Math', 'easy', 3, '')",
	} {
		if _, err := pool.Exec(ctx, sql); err != nil {
			t.Fatalf("%s: %v", sql, err)
		}
	}
	const attempt = "INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES "
	const problemTask = "INSERT INTO homework_tasks (id, homework_id, problem_id, state, created_at, updated_at) VALUES "
	const contentTask = "INSERT INTO homework_tasks (id, homework_id, problem_id, state, created_at, updated_at, kind, set_slug, chapter) VALUES "
	tests := []struct {
		name     string
		sql      string
		wantCode string
	}{
		{name: "one_draft_per_problem rejects a second draft of a problem", sql: attempt + "('" + a2 + "', '" + p1 + "', 'draft', '{}', '', 'not_submitted', 'needs_practice', '" + ts + "', '" + ts + "')", wantCode: "23505"},
		{name: "one_draft_per_problem accepts a saved attempt next to the draft", sql: attempt + "('" + a3 + "', '" + p1 + "', 'saved', '{}', '', 'accepted', 'with_help', '" + ts + "', '" + ts + "')"},
		{name: "one_active_task rejects a second active homework task of a problem", sql: problemTask + "('" + t3 + "', '" + h1 + "', '" + p1 + "', 'changes_requested', '" + ts + "', '" + ts + "')", wantCode: "23505"},
		{name: "one_active_task accepts a completed homework task next to the active one", sql: problemTask + "('" + t4 + "', '" + h1 + "', '" + p1 + "', 'completed', '" + ts + "', '" + ts + "')"},
		{name: "one_active_content rejects a second active homework task of a chapter", sql: contentTask + "('" + t5 + "', '" + h1 + "', NULL, 'in_progress', '" + ts + "', '" + ts + "', 'chapter', 'two-pointers', 1)", wantCode: "23505"},
		{name: "one_active_content accepts a quiz task of the same chapter", sql: contentTask + "('" + t6 + "', '" + h1 + "', NULL, 'assigned', '" + ts + "', '" + ts + "', 'quiz', 'two-pointers', 1)"},
		{name: "one_active_content accepts a completed homework task of the chapter", sql: contentTask + "('" + t7 + "', '" + h1 + "', NULL, 'completed', '" + ts + "', '" + ts + "', 'chapter', 'two-pointers', 1)"},
		{name: "a homework task rejects a current submission that does not exist", sql: "UPDATE homework_tasks SET current_submission_id = '" + miss + "' WHERE id = '" + t1 + "'", wantCode: "23503"},
		{name: "a homework task accepts its submission as the current one", sql: "UPDATE homework_tasks SET current_submission_id = '" + s1 + "' WHERE id = '" + t1 + "'"},
		{name: "a submission rejects a homework task that does not exist", sql: "INSERT INTO submissions VALUES ('" + s2 + "', '" + miss + "', '" + a1 + "', 1, '" + ts + "')", wantCode: "23503"},
		{name: "a homework task version has one submission", sql: "INSERT INTO submissions VALUES ('" + s3 + "', '" + t1 + "', '" + a1 + "', 2, '" + ts + "')", wantCode: "23505"},
		{name: "a chapter task has no problem", sql: contentTask + "('" + t8 + "', '" + h1 + "', '" + p1 + "', 'completed', '" + ts + "', '" + ts + "', 'chapter', 'heap', 1)", wantCode: "23514"},
		{name: "a chapter task has no review state", sql: contentTask + "('" + t9 + "', '" + h1 + "', NULL, 'submitted', '" + ts + "', '" + ts + "', 'chapter', 'heap', 1)", wantCode: "23514"},
		{name: "a chapter number is above zero", sql: contentTask + "('" + t10 + "', '" + h1 + "', NULL, 'completed', '" + ts + "', '" + ts + "', 'chapter', 'heap', 0)", wantCode: "23514"},
		{name: "a problem task has a problem", sql: problemTask + "('" + t11 + "', '" + h1 + "', NULL, 'completed', '" + ts + "', '" + ts + "')", wantCode: "23514"},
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
		{name: "contest submission accepts existing contest problem", sql: "INSERT INTO contest_submissions VALUES ('" + cs1 + "', '" + k1 + "', 1, 'accepted', NULL, NULL, 'pass', '" + ts + "')"},
		{name: "contest submission rejects nonexistent problem position", sql: "INSERT INTO contest_submissions VALUES ('" + cs2 + "', '" + k1 + "', 2, 'wrong', 1, NULL, 'pass', '" + ts + "')", wantCode: "23503"},
		{name: "contest submission rejects position outside 1..4", sql: "INSERT INTO contest_submissions VALUES ('" + cs3 + "', '" + k1 + "', 5, 'wrong', 1, NULL, 'pass', '" + ts + "')", wantCode: "23514"},
		{name: "the ChatGPT connection has no table", sql: "SELECT 1 FROM tutor_account", wantCode: "42P01"},
		{name: "quiz_decks guard table is absent", sql: "SELECT 1 FROM quiz_decks", wantCode: "42P01"},
		{name: "contest_starts guard table is absent", sql: "SELECT 1 FROM contest_starts", wantCode: "42P01"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := pool.Exec(ctx, tt.sql)
			if got := sqlState(err); got != tt.wantCode {
				t.Errorf("SQLSTATE %q (%v), want %q\n%s", got, err, tt.wantCode, strings.TrimSpace(tt.sql))
			}
		})
	}
	t.Run("homework_tasks current submission FK is validated", func(t *testing.T) {
		var validated bool
		err := pool.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('homework_tasks') AND conname = 'homework_tasks_current_submission_id_fkey' AND convalidated)").Scan(&validated)
		if err != nil {
			t.Fatal(err)
		}
		if !validated {
			t.Error("homework_tasks_current_submission_id_fkey is missing or not validated")
		}
	})
}
