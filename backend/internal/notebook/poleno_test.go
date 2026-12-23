package notebook

import (
	"encoding/json/v2"
	"net/http"
	"slices"
	"strings"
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
		"ro26-2a": contestEditorial,
	}
	s.now = func() time.Time { return contestNow }
	return s
}

func assertSubmissions(t *testing.T, label string, got, want []contestSubmission) {
	t.Helper()
	gotJSON, err := json.Marshal(got)
	if err != nil {
		t.Fatalf("%s marshal got submissions: %v", label, err)
	}
	wantJSON, err := json.Marshal(want)
	if err != nil {
		t.Fatalf("%s marshal want submissions: %v", label, err)
	}
	if string(gotJSON) != string(wantJSON) {
		t.Errorf("%s submissions = %s, want %s", label, gotJSON, wantJSON)
	}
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
	var rawList struct {
		Tours []map[string]any `json:"tours"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &rawList); err != nil {
		t.Fatalf("unmarshal raw list: %v", err)
	}
	if len(rawList.Tours) == 0 {
		t.Fatalf("tour JSON = %+v, want non-empty tours", rawList.Tours)
	}
	if _, ok := rawList.Tours[0]["source"]; ok {
		t.Errorf("tour JSON unexpectedly contains source: %+v", rawList.Tours[0])
	}
	rawProblems, ok := rawList.Tours[0]["problems"].([]any)
	if !ok || len(rawProblems) == 0 {
		t.Fatalf("tour JSON problems = %#v, want non-empty array", rawList.Tours[0]["problems"])
	}
	rawProblem0, ok := rawProblems[0].(map[string]any)
	if !ok {
		t.Fatalf("problem row JSON = %#v, want object", rawProblems[0])
	}
	if _, ok := rawProblem0["rating"]; ok {
		t.Errorf("problem row JSON unexpectedly contains rating: %+v", rawProblem0)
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
		if view.Checker != "ro26-1a" {
			t.Errorf("%s checker = %q, want ro26-1a", role.name, view.Checker)
		}
		var rawView map[string]any
		if err := json.Unmarshal(w.Body.Bytes(), &rawView); err != nil {
			t.Fatalf("%s unmarshal raw view: %v", role.name, err)
		}
		for _, removed := range []string{"tourSlug", "tourTitle", "rating"} {
			if _, ok := rawView[removed]; ok {
				t.Errorf("%s problem view JSON unexpectedly contains %q", role.name, removed)
			}
		}
	}

	wStdio := request(t, s, "/poleno/ro26-2a", http.MethodGet, nil, student)
	if wStdio.Code != http.StatusOK {
		t.Fatalf("GET /poleno/ro26-2a status %d, body %s", wStdio.Code, wStdio.Body.String())
	}
	stdioView := decode[polenoProblemView](t, wStdio)
	if stdioView.Checker != "" {
		t.Errorf("ro26-2a checker = %q, want empty", stdioView.Checker)
	}
	if stdioView.Editorial == nil || stdioView.Editorial.HTML != contestEditorial.HTML {
		t.Errorf("ro26-2a editorial = %+v, want %q", stdioView.Editorial, contestEditorial.HTML)
	}
	var rawStdio map[string]any
	if err := json.Unmarshal(wStdio.Body.Bytes(), &rawStdio); err != nil {
		t.Fatalf("unmarshal raw ro26-2a view: %v", err)
	}
	if _, ok := rawStdio["checker"]; ok {
		t.Errorf("ro26-2a JSON unexpectedly contains checker: %+v", rawStdio["checker"])
	}

	if w := request(t, s, "/poleno/missing", http.MethodGet, nil, student); w.Code != http.StatusNotFound {
		t.Errorf("GET /poleno/missing status = %d, want 404", w.Code)
	}

	delete(s.editorials, "ro26-2a")
	wNoEditorial := request(t, s, "/poleno/ro26-2a", http.MethodGet, nil, student)
	if wNoEditorial.Code != http.StatusOK {
		t.Fatalf("GET /poleno/ro26-2a without editorial status %d, body %s", wNoEditorial.Code, wNoEditorial.Body.String())
	}
	if got := decode[polenoProblemView](t, wNoEditorial); got.Editorial != nil {
		t.Errorf("ro26-2a editorial = %+v, want nil when missing", got.Editorial)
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

	wantCreatedAt := formatTS(contestNow)

	// Check returns exact hidden test inputs.
	checkResp := request(t, s, "/poleno/ro26-1a/check", http.MethodPost, nil, student)
	if checkResp.Code != http.StatusOK {
		t.Fatalf("POST check = %d, body %s", checkResp.Code, checkResp.Body.String())
	}
	inputs := decode[checkInputsView](t, checkResp)
	wantInputs := []string{
		polenoTestTours[0].Problems[0].Tests[0].Input,
		polenoTestTours[0].Problems[0].Tests[1].Input,
	}
	if !slices.Equal(inputs.Inputs, wantInputs) {
		t.Fatalf("check inputs = %q, want %q", inputs.Inputs, wantInputs)
	}

	// Wrong submission fails on test 2 (false YES).
	s.now = func() time.Time { return contestNow }
	wantWrong := contestSubmission{Verdict: "wrong", Test: new(2), CreatedAt: wantCreatedAt}
	wWrong := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "bad",
		"outputs": []any{map[string]string{"value": "YES\n2 2\n2 2\n"}, map[string]string{"value": "YES\n1 1\n1 1\n"}},
	}, student)
	if wWrong.Code != http.StatusCreated {
		t.Fatalf("wrong submission status = %d, body %s", wWrong.Code, wWrong.Body.String())
	}
	assertSubmissions(t, "wrong POST", []contestSubmission{decode[contestSubmission](t, wWrong)}, []contestSubmission{wantWrong})

	// Alternate valid swap on stable grid passes the custom checker.
	pass1At := contestNow.Add(time.Minute)
	s.now = func() time.Time { return pass1At }
	wantPass1 := contestSubmission{Verdict: "accepted", CreatedAt: formatTS(pass1At)}
	wPass1 := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "good1",
		"outputs": []any{map[string]string{"value": "YES\n2 2\n2 2\n"}, map[string]string{"value": "NO\n"}},
	}, student)
	if wPass1.Code != http.StatusCreated {
		t.Fatalf("pass1 status = %d, body %s", wPass1.Code, wPass1.Body.String())
	}
	assertSubmissions(t, "pass1 POST", []contestSubmission{decode[contestSubmission](t, wPass1)}, []contestSubmission{wantPass1})

	// Second accepted submission is allowed for refining after reading the editorial.
	pass2At := contestNow.Add(2 * time.Minute)
	s.now = func() time.Time { return pass2At }
	wantPass2 := contestSubmission{Verdict: "accepted", CreatedAt: formatTS(pass2At)}
	wPass2 := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "good2",
		"outputs": []any{map[string]string{"value": "YES\n1 2\n2 1\n"}, map[string]string{"value": "NO\n"}},
	}, student)
	if wPass2.Code != http.StatusCreated {
		t.Fatalf("pass2 status = %d, body %s", wPass2.Code, wPass2.Body.String())
	}
	assertSubmissions(t, "pass2 POST", []contestSubmission{decode[contestSubmission](t, wPass2)}, []contestSubmission{wantPass2})

	// List reflects solved = true and wrong = 1; detail has all 3 persisted submissions and latest code.
	wList := request(t, s, "/poleno", http.MethodGet, nil, student)
	if wList.Code != http.StatusOK {
		t.Fatalf("GET /poleno status = %d, body %s", wList.Code, wList.Body.String())
	}
	list := decode[polenoList](t, wList)
	row := list.Tours[0].Problems[0]
	if !row.Solved || row.Wrong != 1 {
		t.Errorf("row = %+v, want solved=true wrong=1", row)
	}
	wViewAfter := request(t, s, "/poleno/ro26-1a", http.MethodGet, nil, student)
	if wViewAfter.Code != http.StatusOK {
		t.Fatalf("GET /poleno/ro26-1a status = %d, body %s", wViewAfter.Code, wViewAfter.Body.String())
	}
	viewAfter := decode[polenoProblemView](t, wViewAfter)
	if !viewAfter.Solved || viewAfter.Code != "good2" {
		t.Errorf("viewAfter = (solved=%v, code=%q), want (true, good2)", viewAfter.Solved, viewAfter.Code)
	}
	assertSubmissions(t, "GET /poleno/ro26-1a", viewAfter.Submissions, []contestSubmission{wantWrong, wantPass1, wantPass2})

	// Exact stdio problem rejects wrong token and accepts right token.
	stdioBadAt := contestNow.Add(3 * time.Minute)
	s.now = func() time.Time { return stdioBadAt }
	wantStdioBad := contestSubmission{Verdict: "wrong", Test: new(1), CreatedAt: formatTS(stdioBadAt)}
	wStdioBad := request(t, s, "/poleno/ro26-2a/submissions", http.MethodPost, map[string]any{
		"code":    "sbad",
		"outputs": []any{map[string]string{"value": "3\n"}},
	}, student)
	if wStdioBad.Code != http.StatusCreated {
		t.Fatalf("stdio bad status = %d, body %s", wStdioBad.Code, wStdioBad.Body.String())
	}
	assertSubmissions(t, "stdio bad POST", []contestSubmission{decode[contestSubmission](t, wStdioBad)}, []contestSubmission{wantStdioBad})

	stdioOkAt := contestNow.Add(4 * time.Minute)
	s.now = func() time.Time { return stdioOkAt }
	wantStdioOk := contestSubmission{Verdict: "accepted", CreatedAt: formatTS(stdioOkAt)}
	wStdioOk := request(t, s, "/poleno/ro26-2a/submissions", http.MethodPost, map[string]any{
		"code":    "sok",
		"outputs": []any{map[string]string{"value": "2\n"}},
	}, student)
	if wStdioOk.Code != http.StatusCreated {
		t.Fatalf("stdio ok status = %d, body %s", wStdioOk.Code, wStdioOk.Body.String())
	}
	assertSubmissions(t, "stdio ok POST", []contestSubmission{decode[contestSubmission](t, wStdioOk)}, []contestSubmission{wantStdioOk})

	wListAfter := request(t, s, "/poleno", http.MethodGet, nil, student)
	if wListAfter.Code != http.StatusOK {
		t.Fatalf("GET /poleno after stdio status = %d, body %s", wListAfter.Code, wListAfter.Body.String())
	}
	stdioRow := decode[polenoList](t, wListAfter).Tours[0].Problems[1]
	if !stdioRow.Solved || stdioRow.Wrong != 1 {
		t.Errorf("ro26-2a row = %+v, want solved=true wrong=1", stdioRow)
	}
	wStdioAfter := request(t, s, "/poleno/ro26-2a", http.MethodGet, nil, student)
	if wStdioAfter.Code != http.StatusOK {
		t.Fatalf("GET /poleno/ro26-2a after stdio status = %d, body %s", wStdioAfter.Code, wStdioAfter.Body.String())
	}
	stdioViewAfter := decode[polenoProblemView](t, wStdioAfter)
	if !stdioViewAfter.Solved || stdioViewAfter.Code != "sok" {
		t.Errorf("ro26-2a viewAfter = (solved=%v, code=%q), want (true, sok)", stdioViewAfter.Solved, stdioViewAfter.Code)
	}
	assertSubmissions(t, "GET /poleno/ro26-2a", stdioViewAfter.Submissions, []contestSubmission{wantStdioBad, wantStdioOk})
}

func TestPolenoTimeoutAndErrorVerdicts(t *testing.T) {
	s := polenoTestServer(t)
	student := loginAs(t, s, "student")

	tests := []struct {
		name      string
		outputs   []any
		verdict   string
		wantTest  int
		wantError string
	}{
		{
			name:     "timeout on test 1",
			outputs:  []any{map[string]any{"timeout": true}, map[string]string{"value": "NO\n"}},
			verdict:  "timeout",
			wantTest: 1,
		},
		{
			name:      "error on test 2",
			outputs:   []any{map[string]string{"value": "YES\n1 1\n1 1\n"}, map[string]string{"error": "boom"}},
			verdict:   "error",
			wantTest:  2,
			wantError: "boom",
		},
	}
	wantSubs := make([]contestSubmission, 0, len(tests))
	for i, tt := range tests {
		at := contestNow.Add(time.Duration(i) * time.Minute)
		want := contestSubmission{
			Verdict:   tt.verdict,
			Test:      new(tt.wantTest),
			CreatedAt: formatTS(at),
		}
		if tt.wantError != "" {
			want.Error = new(tt.wantError)
		}
		wantSubs = append(wantSubs, want)
		t.Run(tt.name, func(t *testing.T) {
			s.now = func() time.Time { return at }
			w := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
				"code":    "x",
				"outputs": tt.outputs,
			}, student)
			if w.Code != http.StatusCreated {
				t.Fatalf("status = %d, body %s", w.Code, w.Body.String())
			}
			assertSubmissions(t, tt.name, []contestSubmission{decode[contestSubmission](t, w)}, []contestSubmission{want})
		})
	}

	wList := request(t, s, "/poleno", http.MethodGet, nil, student)
	if wList.Code != http.StatusOK {
		t.Fatalf("GET /poleno status = %d, body %s", wList.Code, wList.Body.String())
	}
	row := decode[polenoList](t, wList).Tours[0].Problems[0]
	if row.Solved || row.Wrong != len(tests) {
		t.Errorf("row = %+v, want solved=false wrong=%d", row, len(tests))
	}
	wView := request(t, s, "/poleno/ro26-1a", http.MethodGet, nil, student)
	if wView.Code != http.StatusOK {
		t.Fatalf("GET /poleno/ro26-1a status = %d, body %s", wView.Code, wView.Body.String())
	}
	view := decode[polenoProblemView](t, wView)
	if view.Solved {
		t.Errorf("view.Solved = true, want false")
	}
	assertSubmissions(t, "GET /poleno/ro26-1a", view.Submissions, wantSubs)
}

func TestPolenoRouteErrors(t *testing.T) {
	s := polenoTestServer(t)
	student := loginAs(t, s, "student")
	oversized := strings.Repeat("a", 100_001)

	tests := []struct {
		name       string
		path       string
		method     string
		body       any
		wantStatus int
		wantCode   string
	}{
		{name: "POST list rejected", path: "/poleno", method: http.MethodPost, wantStatus: http.StatusMethodNotAllowed, wantCode: "method_not_allowed"},
		{name: "POST problem rejected", path: "/poleno/ro26-1a", method: http.MethodPost, wantStatus: http.StatusMethodNotAllowed, wantCode: "method_not_allowed"},
		{name: "POST code rejected", path: "/poleno/ro26-1a/code", method: http.MethodPost, wantStatus: http.StatusMethodNotAllowed, wantCode: "method_not_allowed"},
		{name: "GET check rejected", path: "/poleno/ro26-1a/check", method: http.MethodGet, wantStatus: http.StatusMethodNotAllowed, wantCode: "method_not_allowed"},
		{name: "GET submissions rejected", path: "/poleno/ro26-1a/submissions", method: http.MethodGet, wantStatus: http.StatusMethodNotAllowed, wantCode: "method_not_allowed"},
		{name: "unknown action GET", path: "/poleno/ro26-1a/unknown", method: http.MethodGet, wantStatus: http.StatusNotFound, wantCode: "not_found"},
		{name: "unknown action POST", path: "/poleno/ro26-1a/unknown", method: http.MethodPost, wantStatus: http.StatusNotFound, wantCode: "not_found"},
		{name: "unknown slug PUT code", path: "/poleno/ro99-1a/code", method: http.MethodPut, body: map[string]any{"code": "x"}, wantStatus: http.StatusNotFound, wantCode: "not_found"},
		{name: "unknown slug POST check", path: "/poleno/ro99-1a/check", method: http.MethodPost, wantStatus: http.StatusNotFound, wantCode: "not_found"},
		{name: "unknown slug POST submissions", path: "/poleno/ro99-1a/submissions", method: http.MethodPost, body: map[string]any{"code": "x", "outputs": []any{}}, wantStatus: http.StatusNotFound, wantCode: "not_found"},
		{name: "code invalid JSON", path: "/poleno/ro26-1a/code", method: http.MethodPut, body: "{", wantStatus: http.StatusBadRequest, wantCode: "invalid_input"},
		{name: "code oversized", path: "/poleno/ro26-1a/code", method: http.MethodPut, body: map[string]any{"code": oversized}, wantStatus: http.StatusBadRequest, wantCode: "invalid_input"},
		{name: "submissions invalid JSON", path: "/poleno/ro26-1a/submissions", method: http.MethodPost, body: "{", wantStatus: http.StatusBadRequest, wantCode: "invalid_input"},
		{name: "submissions wrong output count", path: "/poleno/ro26-1a/submissions", method: http.MethodPost, body: map[string]any{"code": "x", "outputs": []any{map[string]string{"value": "NO\n"}}}, wantStatus: http.StatusBadRequest, wantCode: "invalid_input"},
		{name: "submissions oversized code", path: "/poleno/ro26-1a/submissions", method: http.MethodPost, body: map[string]any{"code": oversized, "outputs": []any{map[string]string{"value": "NO\n"}, map[string]string{"value": "NO\n"}}}, wantStatus: http.StatusBadRequest, wantCode: "invalid_input"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			w := request(t, s, tt.path, tt.method, tt.body, student)
			if w.Code != tt.wantStatus || errorCode(w) != tt.wantCode {
				t.Errorf("%s %s = (%d, %q), want (%d, %q), body %s", tt.method, tt.path, w.Code, errorCode(w), tt.wantStatus, tt.wantCode, w.Body.String())
			}
		})
	}
}
