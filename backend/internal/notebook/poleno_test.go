package notebook

import (
	"encoding/json"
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
	if _, ok := rawList.Tours[0]["source"]; ok {
		t.Errorf("tour JSON unexpectedly contains source: %+v", rawList.Tours[0])
	}
	rawProblems := rawList.Tours[0]["problems"].([]any)
	if _, ok := rawProblems[0].(map[string]any)["rating"]; ok {
		t.Errorf("problem row JSON unexpectedly contains rating: %+v", rawProblems[0])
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
	wWrong := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "bad",
		"outputs": []any{map[string]string{"value": "YES\n2 2\n2 2\n"}, map[string]string{"value": "YES\n1 1\n1 1\n"}},
	}, student)
	if wWrong.Code != http.StatusCreated {
		t.Fatalf("wrong submission status = %d, body %s", wWrong.Code, wWrong.Body.String())
	}
	vWrong := decode[contestSubmission](t, wWrong)
	if vWrong.Verdict != "wrong" || vWrong.Test == nil || *vWrong.Test != 2 || vWrong.Error != nil || vWrong.CreatedAt != wantCreatedAt {
		t.Errorf("wrong verdict = %+v, want wrong at test 2 with createdAt=%q and nil error", vWrong, wantCreatedAt)
	}

	// Alternate valid swap on stable grid passes the custom checker.
	wPass1 := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "good1",
		"outputs": []any{map[string]string{"value": "YES\n2 2\n2 2\n"}, map[string]string{"value": "NO\n"}},
	}, student)
	if wPass1.Code != http.StatusCreated {
		t.Fatalf("pass1 status = %d, body %s", wPass1.Code, wPass1.Body.String())
	}
	vPass1 := decode[contestSubmission](t, wPass1)
	if vPass1.Verdict != "accepted" || vPass1.Test != nil || vPass1.Error != nil || vPass1.CreatedAt != wantCreatedAt {
		t.Errorf("pass1 verdict = %+v, want accepted with createdAt=%q", vPass1, wantCreatedAt)
	}

	// Second accepted submission is allowed for refining after reading the editorial.
	wPass2 := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
		"code":    "good2",
		"outputs": []any{map[string]string{"value": "YES\n1 2\n2 1\n"}, map[string]string{"value": "NO\n"}},
	}, student)
	if wPass2.Code != http.StatusCreated {
		t.Fatalf("pass2 status = %d, body %s", wPass2.Code, wPass2.Body.String())
	}
	vPass2 := decode[contestSubmission](t, wPass2)
	if vPass2.Verdict != "accepted" || vPass2.Test != nil || vPass2.Error != nil || vPass2.CreatedAt != wantCreatedAt {
		t.Errorf("pass2 verdict = %+v, want accepted with createdAt=%q", vPass2, wantCreatedAt)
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
	if wStdioBad.Code != http.StatusCreated {
		t.Fatalf("stdio bad status = %d, body %s", wStdioBad.Code, wStdioBad.Body.String())
	}
	vStdioBad := decode[contestSubmission](t, wStdioBad)
	if vStdioBad.Verdict != "wrong" || vStdioBad.Test == nil || *vStdioBad.Test != 1 || vStdioBad.Error != nil || vStdioBad.CreatedAt != wantCreatedAt {
		t.Errorf("stdio bad verdict = %+v, want wrong at test 1 with createdAt=%q", vStdioBad, wantCreatedAt)
	}
	wStdioOk := request(t, s, "/poleno/ro26-2a/submissions", http.MethodPost, map[string]any{
		"code":    "sok",
		"outputs": []any{map[string]string{"value": "2\n"}},
	}, student)
	if wStdioOk.Code != http.StatusCreated {
		t.Fatalf("stdio ok status = %d, body %s", wStdioOk.Code, wStdioOk.Body.String())
	}
	vStdioOk := decode[contestSubmission](t, wStdioOk)
	if vStdioOk.Verdict != "accepted" || vStdioOk.Test != nil || vStdioOk.Error != nil || vStdioOk.CreatedAt != wantCreatedAt {
		t.Errorf("stdio ok verdict = %+v, want accepted with createdAt=%q", vStdioOk, wantCreatedAt)
	}
}

func TestPolenoTimeoutAndErrorVerdicts(t *testing.T) {
	s := polenoTestServer(t)
	student := loginAs(t, s, "student")
	wantCreatedAt := formatTS(contestNow)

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
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			w := request(t, s, "/poleno/ro26-1a/submissions", http.MethodPost, map[string]any{
				"code":    "x",
				"outputs": tt.outputs,
			}, student)
			if w.Code != http.StatusCreated {
				t.Fatalf("status = %d, body %s", w.Code, w.Body.String())
			}
			got := decode[contestSubmission](t, w)
			if got.Verdict != tt.verdict || got.Test == nil || *got.Test != tt.wantTest || got.CreatedAt != wantCreatedAt {
				t.Errorf("verdict = %+v, want verdict=%q test=%d createdAt=%q", got, tt.verdict, tt.wantTest, wantCreatedAt)
			}
			if tt.wantError == "" {
				if got.Error != nil {
					t.Errorf("error = %q, want nil", *got.Error)
				}
			} else if got.Error == nil || *got.Error != tt.wantError {
				t.Errorf("error = %v, want %q", got.Error, tt.wantError)
			}
		})
	}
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
