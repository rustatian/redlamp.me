package notebook

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"regexp"
	"slices"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

var regexpV4 = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`)

const raceProblem = `{"url":"https://leetcode.com/problems/two-sum/","number":1,"title":"Two Sum","difficulty":"easy","topics":[],"summary":""}`

// Each case sends two requests that are in progress at the same time. The rule of the case must hold for the two together.
func TestConcurrentRequestsOfProblemsAndAttempts(t *testing.T) {
	tests := []struct {
		name string
		// setup prepares the data and returns the write that both requests wait for, and the request.
		setup        func(t *testing.T, pool *pgxpool.Pool, s *Server, cookie string) (hold string, args []any, send func() *httptest.ResponseRecorder)
		wantStatuses []int
		count        string
		wantCount    int64
	}{
		{
			name: "one_draft_per_problem gives one draft to two requests that start an attempt",
			setup: func(t *testing.T, _ *pgxpool.Pool, s *Server, cookie string) (string, []any, func() *httptest.ResponseRecorder) {
				id := addProblem(t, s, cookie, raceProblem)
				return "INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,created_at,updated_at) VALUES ('" + newID() + "',$1,'draft','{}','','not_submitted','needs_practice','2026-10-07T00:00:00.000Z','2026-10-07T00:00:00.000Z')", []any{id},
					func() *httptest.ResponseRecorder {
						return call(s, http.MethodPost, "/leetcode/api/problems/"+id+"/attempts", `{}`, cookie)
					}
			},
			wantStatuses: []int{201, 409},
			count:        "SELECT count(*) FROM attempts WHERE state='draft'",
			wantCount:    1,
		},
		{
			name: "the unique slug gives one problem to two requests that add the same problem",
			setup: func(_ *testing.T, _ *pgxpool.Pool, s *Server, cookie string) (string, []any, func() *httptest.ResponseRecorder) {
				return "INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ('" + newID() + "','two-sum','Held','easy','{}','','','2026-10-07T00:00:00.000Z','2026-10-07T00:00:00.000Z')", nil,
					func() *httptest.ResponseRecorder {
						return call(s, http.MethodPost, "/leetcode/api/problems", raceProblem, cookie)
					}
			},
			wantStatuses: []int{200, 201},
			count:        "SELECT count(*) FROM problems",
			wantCount:    1,
		},
		{
			name: "a problem with 19 own tests gets one more from two requests",
			setup: func(t *testing.T, pool *pgxpool.Pool, s *Server, cookie string) (string, []any, func() *httptest.ResponseRecorder) {
				id := addProblem(t, s, cookie, raceProblem)
				exec(t, pool, "INSERT INTO problem_tests (id,problem_id,input,created_at) SELECT ('00000000-0000-4000-8000-' || lpad(to_hex(n), 12, '0'))::uuid,$1,'[1]','2026-10-07T00:00:00.000Z' FROM generate_series(1,19) AS n", id)
				return "UPDATE problems SET version=version WHERE id=$1", []any{id},
					func() *httptest.ResponseRecorder {
						return call(s, http.MethodPost, "/leetcode/api/problems/"+id+"/tests", `{"input":"[2]"}`, cookie)
					}
			},
			wantStatuses: []int{201, 409},
			count:        "SELECT count(*) FROM problem_tests",
			wantCount:    20,
		},
		{
			name: "a problem gets one recall from two requests with one progress version",
			setup: func(t *testing.T, _ *pgxpool.Pool, s *Server, cookie string) (string, []any, func() *httptest.ResponseRecorder) {
				id := addProblem(t, s, cookie, raceProblem)
				return "UPDATE problems SET version=version WHERE id=$1", []any{id},
					func() *httptest.ResponseRecorder {
						return call(s, http.MethodPost, "/leetcode/api/problems/"+id+"/reviews", `{"version":1,"result":"with_help","note":"","reviewedOn":"2026-10-07","nextReviewDate":null}`, cookie)
					}
			},
			wantStatuses: []int{201, 409},
			count:        "SELECT count(*) FROM reviews",
			wantCount:    1,
		},
		{
			name: "two reads of the game on one day record one visit",
			setup: func(_ *testing.T, _ *pgxpool.Pool, s *Server, cookie string) (string, []any, func() *httptest.ResponseRecorder) {
				return "INSERT INTO visits (day) VALUES ($1)", []any{time.Now().UTC().Format(time.DateOnly)},
					func() *httptest.ResponseRecorder {
						return call(s, http.MethodGet, "/leetcode/api/game", "", cookie)
					}
			},
			wantStatuses: []int{200, 200},
			count:        "SELECT count(*) FROM visits",
			wantCount:    1,
		},
		{
			name: "a problem gets one edit from two requests with one version",
			setup: func(t *testing.T, _ *pgxpool.Pool, s *Server, cookie string) (string, []any, func() *httptest.ResponseRecorder) {
				id := addProblem(t, s, cookie, raceProblem)
				return "UPDATE problems SET version=version WHERE id=$1", []any{id},
					func() *httptest.ResponseRecorder {
						return call(s, http.MethodPatch, "/leetcode/api/problems/"+id, `{"url":"https://leetcode.com/problems/two-sum/","number":1,"title":"Updated","difficulty":"easy","topics":[],"summary":"","version":1}`, cookie)
					}
			},
			wantStatuses: []int{200, 409},
			count:        "SELECT version FROM problems",
			wantCount:    2,
		},
		{
			name: "a draft gets one update from two requests with one version",
			setup: func(t *testing.T, _ *pgxpool.Pool, s *Server, cookie string) (string, []any, func() *httptest.ResponseRecorder) {
				id := addProblem(t, s, cookie, raceProblem)
				attempt := decode[Attempt](t, request(t, s, "/problems/"+id+"/attempts", http.MethodPost, `{}`, cookie)).ID
				return "UPDATE attempts SET version=version WHERE id=$1", []any{attempt},
					func() *httptest.ResponseRecorder {
						return call(s, http.MethodPut, "/leetcode/api/problems/"+id+"/attempts/"+attempt, `{"version":1,"document":`+attemptsStored+`}`, cookie)
					}
			},
			wantStatuses: []int{200, 409},
			count:        "SELECT version FROM attempts",
			wantCount:    2,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool := database(t)
			s := newServer(t, pool)
			cookie := loginAs(t, s, "student")
			hold, args, send := tt.setup(t, pool, s, cookie)
			results := race(t, pool, hold, args, send, send)
			statuses := []int{results[0].Code, results[1].Code}
			slices.Sort(statuses)
			if !slices.Equal(statuses, tt.wantStatuses) {
				t.Errorf("statuses = %v, want %v; bodies %s and %s", statuses, tt.wantStatuses, results[0].Body.String(), results[1].Body.String())
			}
			if got := queryValue[int64](t, pool, tt.count); got != tt.wantCount {
				t.Errorf("%s = %d, want %d", tt.count, got, tt.wantCount)
			}
		})
	}
}

// A UUID of version 4 has the version digit 4 and a variant digit of 8, 9, a or b: https://www.rfc-editor.org/rfc/rfc9562#name-uuid-version-4
func TestNewID(t *testing.T) {
	first, second := newID(), newID()
	if !regexpV4.MatchString(first) || !regexpV4.MatchString(second) {
		t.Errorf("newID = %q and %q, want UUIDs of version 4", first, second)
	}
	if first == second {
		t.Errorf("two calls of newID gave %q", first)
	}
	if _, err := uuid(first); err != nil {
		t.Errorf("the identifier check rejects %q: %v", first, err)
	}
}

// The task of the second chapter is the problem of raceProblem.
var raceSets = []sets.LearningSet{{Slug: "race-set", Title: "Race set", Chapters: []sets.Chapter{
	{Title: "First chapter", Cards: []sets.Card{{ID: "race-card", Type: "choice", Prompt: "?", Options: []string{"a", "b"}, Answer: 0, Explain: "a"}}},
	{Title: "Second chapter", Tasks: []sets.Task{{URL: "https://leetcode.com/problems/two-sum/", Number: new(int64(1)), Title: "Two Sum", Difficulty: "easy"}}},
}}}

// raceActors are the data of one case of TestConcurrentRequestsOfQuizzesAndSlugs.
type raceActors struct {
	s         *Server
	student   string
	problemID string
}

// Each case sends two requests that are in progress at the same time. The rule of the case must hold for the two together.
func TestConcurrentRequestsOfQuizzesAndSlugs(t *testing.T) {
	send := func(a raceActors, method, path, body, cookie string) func() *httptest.ResponseRecorder {
		return func() *httptest.ResponseRecorder {
			return call(a.s, method, "/leetcode/api"+path, body, cookie)
		}
	}
	post := func(a raceActors, path, body, cookie string) func() *httptest.ResponseRecorder {
		return send(a, http.MethodPost, path, body, cookie)
	}
	tests := []struct {
		name string
		// setup prepares the data and returns the write that both requests wait for, and the two requests.
		setup         func(t *testing.T, a raceActors) (hold string, args []any, first, second func() *httptest.ResponseRecorder)
		wantConflicts int
		// wantPaused is the number of requests that get 429, the answer of a quiz deck in its pause.
		wantPaused int
		count      string
		wantCount  int64
	}{
		{
			name: "a quiz deck gets one attempt from two submits of the student",
			setup: func(_ *testing.T, a raceActors) (string, []any, func() *httptest.ResponseRecorder, func() *httptest.ResponseRecorder) {
				submit := post(a, "/quiz/race-set-1/answer", `{"cardId":"race-card","answer":0}`, a.student)
				return "SELECT pg_advisory_xact_lock(hashtextextended(current_schema() || ':quiz:race-set-1', 0))", nil, submit, submit
			},
			wantConflicts: 0,
			wantPaused:    1,
			count:         "SELECT count(*) FROM quiz_attempts",
			wantCount:     1,
		},
		{
			name: "the unique slug gives a new slug to one of two problems",
			setup: func(t *testing.T, a raceActors) (string, []any, func() *httptest.ResponseRecorder, func() *httptest.ResponseRecorder) {
				other := addProblem(t, a.s, a.student, `{"url":"https://leetcode.com/problems/three-sum/","number":15,"title":"3Sum","difficulty":"medium","topics":[],"summary":""}`)
				edit := func(id string) func() *httptest.ResponseRecorder {
					return send(a, http.MethodPatch, "/problems/"+id, `{"url":"https://leetcode.com/problems/move-zeroes/","number":283,"title":"Move Zeroes","difficulty":"easy","topics":[],"summary":"","version":1}`, a.student)
				}
				return "INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,created_at,updated_at) VALUES ('" + newID() + "','move-zeroes','Held','easy','{}','','','2026-10-07T00:00:00.000Z','2026-10-07T00:00:00.000Z')", nil, edit(a.problemID), edit(other)
			},
			wantConflicts: 1,
			count:         "SELECT count(*) FROM problems WHERE slug='move-zeroes'",
			wantCount:     1,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool := database(t)
			s := newServerWithSets(t, pool, raceSets)
			a := raceActors{s: s, student: loginAs(t, s, "student")}
			a.problemID = addProblem(t, s, a.student, raceProblem)
			hold, args, first, second := tt.setup(t, a)
			results := race(t, pool, hold, args, first, second)
			conflicts, paused := 0, 0
			for _, w := range results {
				switch w.Code {
				case http.StatusOK, http.StatusCreated, http.StatusNoContent:
				case http.StatusConflict:
					conflicts++
				case http.StatusTooManyRequests:
					paused++
				default:
					t.Errorf("status = %d, body %s; want a success, 409 or 429", w.Code, w.Body.String())
				}
			}
			if conflicts != tt.wantConflicts || paused != tt.wantPaused {
				t.Errorf("%d requests got 409 and %d got 429, want %d and %d; bodies %s and %s", conflicts, paused, tt.wantConflicts, tt.wantPaused, results[0].Body.String(), results[1].Body.String())
			}
			if got := queryValue[int64](t, pool, tt.count); got != tt.wantCount {
				t.Errorf("%s = %d, want %d", tt.count, got, tt.wantCount)
			}
		})
	}
}

func TestConcurrentContestSubmissionAndCode(t *testing.T) {
	pool, s := contestServer(t)
	seedContests(t, pool, contestSeed{
		start:    -30 * time.Minute,
		problems: []problemSeed{{slug: "cf-101-a", rating: 800, difficulty: "easy", points: 3}},
	})
	student := loginAs(t, s, "student")
	const acceptedCode = "print('accepted')"
	const draftCode = "print('stale draft')"

	submitReq := func() *httptest.ResponseRecorder {
		body := fmt.Sprintf(`{"code":%q,"outputs":[{"value":"hidden-answer-5519"},{"value":"4"}]}`, acceptedCode)
		return call(s, http.MethodPost, "/leetcode/api/contests/"+contestID(0)+"/problems/1/submissions", body, student)
	}
	saveCodeReq := func() *httptest.ResponseRecorder {
		body := fmt.Sprintf(`{"code":%q}`, draftCode)
		return call(s, http.MethodPut, "/leetcode/api/contests/"+contestID(0)+"/problems/1/code", body, student)
	}

	results := race(t, pool, "UPDATE contest_problems SET code=code WHERE contest_id=$1 AND position=1", []any{contestID(0)}, submitReq, saveCodeReq)
	submitRes, codeRes := results[0], results[1]

	if submitRes.Code != http.StatusCreated {
		t.Fatalf("submission status = %d, want 201; body %s", submitRes.Code, submitRes.Body.String())
	}
	switch codeRes.Code {
	case http.StatusNoContent:
		// PUT ran before POST; POST then overwrote code with acceptedCode.
	case http.StatusConflict:
		if errorCode(codeRes) != "solved" {
			t.Errorf("code conflict error code = %q, want solved; body %s", errorCode(codeRes), codeRes.Body.String())
		}
	default:
		t.Errorf("code save status = %d, want 204 or 409; body %s", codeRes.Code, codeRes.Body.String())
	}

	if got := queryValue[string](t, pool, "SELECT code FROM contest_problems WHERE contest_id=$1 AND position=1", contestID(0)); got != acceptedCode {
		t.Errorf("stored contest_problems.code = %q, want %q", got, acceptedCode)
	}
	if got := queryValue[int64](t, pool, "SELECT count(*) FROM contest_submissions WHERE contest_id=$1 AND position=1 AND verdict='accepted'", contestID(0)); got != 1 {
		t.Errorf("accepted submissions = %d, want 1", got)
	}
}
