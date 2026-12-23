package notebook

import (
	"net/http"
	"testing"
	"time"

	"github.com/rustatian/redlamp.me/backend/internal/bank"
	"github.com/rustatian/redlamp.me/backend/internal/editorials"
	"github.com/rustatian/redlamp.me/backend/internal/poleno"
)

var polenoTestTours = []poleno.Tour{
	{
		Slug:   "ro26-day1",
		Title:  "Tour 1",
		Source: "Olympiad 2026 Day 1",
		Problems: []poleno.Problem{
			{
				Slug:      "ro26-1a",
				Letter:    "A",
				Title:     "Садовник с Марса",
				Rating:    1500,
				Topics:    []string{"Matrix", "Math"},
				Source:    "Olympiad 2026 Day 1",
				Checker:   "ro26-1a",
				Statement: "<p>Сделайте таблицу стабильной.</p>",
				Examples:  []bank.Test{{Input: "1\n2 2\n1 2\n2 1\n", Output: "YES\n1 1\n1 1\n"}},
				Tests: []bank.Test{
					{Input: "1\n2 2\n1 2\n2 1\n", Output: "YES\n1 1\n1 1\n"},
					{Input: "1\n2 2\n1 2\n2 2\n", Output: "NO\n"},
				},
			},
			{
				Slug:      "ro26-2a",
				Letter:    "B",
				Title:     "Начало конца",
				Rating:    1200,
				Topics:    []string{"Greedy"},
				Source:    "Olympiad 2026 Day 2",
				Statement: "<p>Выведите число.</p>",
				Examples:  []bank.Test{{Input: "1\n", Output: "2\n"}},
				Tests:     []bank.Test{{Input: "1\n", Output: "2\n"}},
			},
		},
	},
}

func polenoTestServer(t *testing.T) *Server {
	t.Helper()
	pool := database(t)
	s := newServerWithPoleno(t, pool, polenoTestTours)
	s.editorials = map[string]editorials.Editorial{
		"ro26-1a": contestEditorial,
	}
	s.now = func() time.Time { return contestNow }
	return s
}

func TestPolenoListAndEditorialVisibility(t *testing.T) {
	s := polenoTestServer(t)
	student := loginAs(t, s, "student")
	parent := loginAs(t, s, "parent")

	w := request(t, s, "/poleno", http.MethodGet, nil, student)
	if w.Code != http.StatusOK {
		t.Fatalf("GET /poleno status %d, body %s", w.Code, w.Body.String())
	}
	list := decode[polenoList](t, w)
	if len(list.Tours) != 1 || len(list.Tours[0].Problems) != 2 {
		t.Fatalf("tours = %+v, want 1 tour with 2 problems", list.Tours)
	}
	if list.Tours[0].Problems[0].Difficulty != "hard" || list.Tours[0].Problems[0].Solved {
		t.Errorf("problem 0 = %+v, want hard and unsolved", list.Tours[0].Problems[0])
	}

	// Both student and parent see the editorial before solving.
	for _, role := range []struct {
		name, cookie string
	}{{"student", student}, {"parent", parent}} {
		w := request(t, s, "/poleno/ro26-1a", http.MethodGet, nil, role.cookie)
		if w.Code != http.StatusOK {
			t.Fatalf("%s GET /poleno/ro26-1a status %d, body %s", role.name, w.Code, w.Body.String())
		}
		view := decode[polenoProblemView](t, w)
		if view.Editorial == nil || view.Editorial.HTML != contestEditorial.HTML {
			t.Errorf("%s editorial = %+v, want %q", role.name, view.Editorial, contestEditorial.HTML)
		}
		if view.TourSlug != "ro26-day1" || view.TourTitle != "Tour 1" {
			t.Errorf("%s tour = (%q, %q), want (ro26-day1, Tour 1)", role.name, view.TourSlug, view.TourTitle)
		}
	}

	if w := request(t, s, "/poleno/missing", http.MethodGet, nil, student); w.Code != http.StatusNotFound {
		t.Errorf("GET /poleno/missing status = %d, want 404", w.Code)
	}
}

func TestPolenoCodeCheckAndSubmissions(t *testing.T) {
	s := polenoTestServer(t)
	student := loginAs(t, s, "student")
	parent := loginAs(t, s, "parent")

	// Parent cannot save code, start checks, or submit.
	if w := request(t, s, "/poleno/ro26-1a/code", http.MethodPut, map[string]any{"code": "x"}, parent); w.Code != http.StatusForbidden {
		t.Errorf("parent PUT code = %d, want 403", w.Code)
	}
	if w := request(t, s, "/poleno/ro26-1a/check", http.MethodPost, nil, parent); w.Code != http.StatusForbidden {
		t.Errorf("parent POST check = %d, want 403", w.Code)
	}
	if w := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{"code": "x", "outputs": []any{}}, parent); w.Code != http.StatusForbidden {
		t.Errorf("parent POST submissions = %d, want 403", w.Code)
	}

	// Code save upserts and persists.
	if w := request(t, s, "/poleno/ro26-1a/code", http.MethodPut, map[string]any{"code": "print(1)"}, student); w.Code != http.StatusNoContent {
		t.Fatalf("PUT code = %d, body %s", w.Code, w.Body.String())
	}
	if w := request(t, s, "/poleno/ro26-1a/code", http.MethodPut, map[string]any{"code": "print(2)"}, student); w.Code != http.StatusNoContent {
		t.Fatalf("PUT code upsert = %d, body %s", w.Code, w.Body.String())
	}
	view := decode[polenoProblemView](t, request(t, s, "/poleno/ro26-1a", http.MethodGet, nil, student))
	if view.Code != "print(2)" {
		t.Errorf("saved code = %q, want print(2)", view.Code)
	}

	// Check returns hidden test inputs.
	checkResp := request(t, s, "/poleno/ro26-1a/check", http.MethodPost, nil, student)
	if checkResp.Code != http.StatusOK {
		t.Fatalf("POST check = %d, body %s", checkResp.Code, checkResp.Body.String())
	}
	inputs := decode[polenoCheckInputs](t, checkResp)
	if len(inputs.Inputs) != 2 {
		t.Fatalf("check inputs = %d, want 2", len(inputs.Inputs))
	}

	// Wrong submission fails on test 2 (false YES).
	wWrong := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "bad",
		"outputs": []any{map[string]string{"value": "YES\n2 2\n2 2\n"}, map[string]string{"value": "YES\n1 1\n1 1\n"}},
	}, student)
	if wWrong.Code != http.StatusCreated {
		t.Fatalf("wrong submission status = %d, body %s", wWrong.Code, wWrong.Body.String())
	}
	vWrong := decode[submissionVerdict](t, wWrong)
	if vWrong.Verdict != "wrong" || vWrong.Test == nil || *vWrong.Test != 2 {
		t.Errorf("wrong verdict = %+v, want wrong at test 2", vWrong)
	}

	// Alternate valid swap on stable grid passes the custom checker.
	wPass1 := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "good1",
		"outputs": []any{map[string]string{"value": "YES\n2 2\n2 2\n"}, map[string]string{"value": "NO\n"}},
	}, student)
	if wPass1.Code != http.StatusCreated {
		t.Fatalf("pass1 status = %d, body %s", wPass1.Code, wPass1.Body.String())
	}
	if got := decode[submissionVerdict](t, wPass1).Verdict; got != "accepted" {
		t.Errorf("pass1 verdict = %q, want accepted", got)
	}

	// Second accepted submission is allowed for refining after reading the editorial.
	wPass2 := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "good2",
		"outputs": []any{map[string]string{"value": "YES\n1 2\n2 1\n"}, map[string]string{"value": "NO\n"}},
	}, student)
	if wPass2.Code != http.StatusCreated {
		t.Fatalf("pass2 status = %d, body %s", wPass2.Code, wPass2.Body.String())
	}
	if got := decode[submissionVerdict](t, wPass2).Verdict; got != "accepted" {
		t.Errorf("pass2 verdict = %q, want accepted", got)
	}

	// List reflects solved = true and wrong = 1; detail has all 3 submissions and latest code.
	list := decode[polenoList](t, request(t, s, "/poleno", http.MethodGet, nil, student))
	row := list.Tours[0].Problems[0]
	if !row.Solved || row.Wrong != 1 {
		t.Errorf("row = %+v, want solved=true wrong=1", row)
	}
	viewAfter := decode[polenoProblemView](t, request(t, s, "/poleno/ro26-1a", http.MethodGet, nil, student))
	if !viewAfter.Solved || viewAfter.Code != "good2" || len(viewAfter.Submissions) != 3 {
		t.Errorf("viewAfter = (solved=%v, code=%q, subs=%d), want (true, good2, 3)", viewAfter.Solved, viewAfter.Code, len(viewAfter.Submissions))
	}

	// Exact stdio problem rejects wrong token and accepts right token.
	wStdioBad := request(t, s, "/poleno/ro26-2a/submissions", http.MethodPost, map[string]any{
		"code":    "sbad",
		"outputs": []any{map[string]string{"value": "3\n"}},
	}, student)
	if got := decode[submissionVerdict](t, wStdioBad).Verdict; got != "wrong" {
		t.Errorf("stdio bad verdict = %q, want wrong", got)
	}
	wStdioOk := request(t, s, "/poleno/ro26-2a/submissions", http.MethodPost, map[string]any{
		"code":    "sok",
		"outputs": []any{map[string]string{"value": "2\n"}},
	}, student)
	if got := decode[submissionVerdict](t, wStdioOk).Verdict; got != "accepted" {
		t.Errorf("stdio ok verdict = %q, want accepted", got)
	}
}
