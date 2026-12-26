package notebook

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

const publicOrigin = "https://redlamp.me"

// serviceURL is the direct Cloud Run service origin tested against publicOrigin.
const serviceURL = "https://redlamp-api.europe-west4.run.app"

// wantNotebookHeaders lists the security headers sent on every /leetcode response.
var wantNotebookHeaders = map[string]string{
	"Cache-Control":                "private, no-store",
	"Strict-Transport-Security":    "max-age=31536000; includeSubDomains; preload",
	"X-Content-Type-Options":       "nosniff",
	"X-Frame-Options":              "SAMEORIGIN",
	"X-Robots-Tag":                 "noindex, nofollow",
	"Referrer-Policy":              "no-referrer",
	"Permissions-Policy":           "geolocation=(), microphone=(self), camera=()",
	"Cross-Origin-Opener-Policy":   "same-origin",
	"Cross-Origin-Resource-Policy": "same-origin",
}

func assertNotebookHeaders(t *testing.T, h http.Header) {
	t.Helper()
	for name, want := range wantNotebookHeaders {
		if got := h.Get(name); got != want {
			t.Errorf("%s = %q, want %q", name, got, want)
		}
	}
}

func TestNew(t *testing.T) {
	tests := []struct {
		name    string
		origin  string
		wantErr bool
	}{
		{name: "accepts the public origin", origin: "https://redlamp.me"},
		{name: "accepts a local origin with a port", origin: "http://localhost:8787"},
		{name: "rejects an empty origin", origin: "", wantErr: true},
		{name: "rejects a host without a scheme", origin: "redlamp.me", wantErr: true},
		{name: "rejects a slash after the host", origin: "https://redlamp.me/", wantErr: true},
		{name: "rejects a path", origin: "https://redlamp.me/leetcode", wantErr: true},
		{name: "rejects upper case", origin: "https://Redlamp.me", wantErr: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := New(Config{PublicOrigin: tt.origin, Accounts: testAccounts})
			if (err != nil) != tt.wantErr {
				t.Errorf("New(%q) error = %v, want an error: %v", tt.origin, err, tt.wantErr)
			}
		})
	}
}

// The expected values are the cases of test/routes.test.ts and test/auth.test.ts that need no session,
// and the origin rule of the design: a write must come from PUBLIC_ORIGIN.
func TestRoutesWithoutSession(t *testing.T) {
	const forbidden = `{"error":{"code":"forbidden","message":"Отправляйте изменения со страницы тетради."}}`
	const unauthorized = `{"error":{"code":"unauthorized","message":"Войдите, чтобы продолжить."}}`
	const notAllowed = `{"error":{"code":"method_not_allowed","message":"Этот метод недоступен."}}`
	tests := []struct {
		name         string
		method       string
		path         string
		origin       string
		wantStatus   int
		wantType     string
		wantLocation string
		wantAllow    string
		wantBody     string
		outside      bool
	}{
		{name: "private root", method: "GET", path: "/leetcode", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode"},
		{name: "private slash", method: "GET", path: "/leetcode/", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode"},
		{name: "private HTML alias", method: "GET", path: "/leetcode/index.html", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode"},
		{name: "root HTML alias", method: "GET", path: "/leetcode.html", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode"},
		{name: "private page with query", method: "GET", path: "/leetcode/problems?due=2026-10-07", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode%2Fproblems%3Fdue%3D2026-10-07"},
		{name: "private page slash alias", method: "GET", path: "/leetcode/problems/", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode%2Fproblems"},
		{name: "private unknown page", method: "GET", path: "/leetcode/missing", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode%2Fmissing"},
		{name: "private catalog problem page", method: "GET", path: "/leetcode/sets/two-pointers/problems/merge-sorted-array", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode%2Fsets%2Ftwo-pointers%2Fproblems%2Fmerge-sorted-array"},
		{name: "private poleno page", method: "GET", path: "/leetcode/poleno", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode%2Fpoleno"},
		{name: "anonymous tutor page", method: "GET", path: "/leetcode/tutor", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode%2Ftutor"},
		{name: "private root with HEAD", method: "HEAD", path: "/leetcode", wantStatus: 302, wantLocation: "/leetcode/login?return=%2Fleetcode"},
		{name: "anonymous API", method: "GET", path: "/leetcode/api/problems", wantStatus: 401, wantType: "application/json", wantBody: unauthorized},
		{name: "anonymous API with HEAD", method: "HEAD", path: "/leetcode/api/problems", wantStatus: 401, wantType: "application/json"},
		{name: "login shell", method: "GET", path: "/leetcode/login", wantStatus: 200, wantType: "text/html; charset=utf-8"},
		{name: "login shell with HEAD", method: "HEAD", path: "/leetcode/login", wantStatus: 200, wantType: "text/html; charset=utf-8"},
		{name: "cross-origin write", method: "POST", path: "/leetcode/api/session", origin: "https://other.example", wantStatus: 403, wantType: "application/json", wantBody: forbidden},
		{name: "write with the null origin", method: "POST", path: "/leetcode/api/session", origin: "null", wantStatus: 403, wantType: "application/json", wantBody: forbidden},
		{name: "write without an origin", method: "POST", path: "/leetcode/api/session", wantStatus: 403, wantType: "application/json", wantBody: forbidden},
		{name: "write with the direct Cloud Run service origin", method: "POST", path: "/leetcode/api/session", origin: serviceURL, wantStatus: 403, wantType: "application/json", wantBody: forbidden},
		{name: "cross-origin write to the login page", method: "POST", path: "/leetcode/login", origin: "https://other.example", wantStatus: 403, wantType: "application/json", wantBody: forbidden},
		{name: "write from the public origin passes the origin check", method: "POST", path: "/leetcode/api/problems", origin: publicOrigin, wantStatus: 401, wantType: "application/json", wantBody: unauthorized},
		{name: "write to the login page", method: "POST", path: "/leetcode/login", origin: publicOrigin, wantStatus: 405, wantType: "application/json", wantAllow: "GET, HEAD", wantBody: notAllowed},
		{name: "write to a page", method: "DELETE", path: "/leetcode/problems", origin: publicOrigin, wantStatus: 405, wantType: "application/json", wantAllow: "GET, HEAD", wantBody: notAllowed},
		{name: "asset path", method: "GET", path: "/leetcode/assets/main.js", wantStatus: 404, outside: true},
		{name: "public site path", method: "GET", path: "/", wantStatus: 404, outside: true},
		{name: "path with the notebook name as a prefix", method: "GET", path: "/leetcodex", wantStatus: 404, outside: true},
	}
	s := newServer(t, nil)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			r := httptest.NewRequest(tt.method, serviceURL+tt.path, nil)
			if tt.origin != "" {
				r.Header.Set("Origin", tt.origin)
			}
			w := httptest.NewRecorder()
			s.ServeHTTP(w, r)
			if w.Code != tt.wantStatus {
				t.Errorf("status = %d, want %d", w.Code, tt.wantStatus)
			}
			h := w.Header()
			if got := h.Get("Location"); got != tt.wantLocation {
				t.Errorf("Location = %q, want %q", got, tt.wantLocation)
			}
			if got := h.Get("Allow"); got != tt.wantAllow {
				t.Errorf("Allow = %q, want %q", got, tt.wantAllow)
			}
			if tt.outside {
				for _, name := range []string{
					"X-Robots-Tag",
					"Strict-Transport-Security",
					"X-Frame-Options",
					"Permissions-Policy",
					"Cross-Origin-Opener-Policy",
					"Cross-Origin-Resource-Policy",
				} {
					if got := h.Get(name); got != "" {
						t.Errorf("%s = %q, want no notebook header", name, got)
					}
				}
				return
			}
			if got := h.Get("Content-Type"); got != tt.wantType {
				t.Errorf("Content-Type = %q, want %q", got, tt.wantType)
			}
			assertNotebookHeaders(t, h)
			body := w.Body.String()
			if tt.method == "HEAD" && body != "" {
				t.Errorf("HEAD body = %q, want none", body)
			}
			if tt.wantBody != "" && body != tt.wantBody {
				t.Errorf("body = %s, want %s", body, tt.wantBody)
			}
			if tt.name == "login shell" && (!strings.Contains(body, `<div id="root">`) || strings.Contains(body, `id="session"`)) {
				t.Errorf("login shell body = %s, want the shell without a session", body)
			}
		})
	}
}

// The expected values are the signed-in cases of test/routes.test.ts and the paths of NOTEBOOK_PAGE in shared/leetcode.ts.
func TestRoutesWithSession(t *testing.T) {
	const noPage = `{"error":{"code":"not_found","message":"Такой страницы тетради нет."}}`
	const noRequest = `{"error":{"code":"not_found","message":"Такого запроса к тетради нет."}}`
	const session = `<script id="session" type="application/json">{"role":"student","username":"student-test"}</script>`
	tests := []struct {
		name         string
		path         string
		wantStatus   int
		wantLocation string
		wantBody     string
	}{
		{name: "signed-in HTML alias with query", path: "/leetcode/problems.html?q=x", wantStatus: 302, wantLocation: "/leetcode/problems?q=x"},
		{name: "signed-in slash alias", path: "/leetcode/", wantStatus: 302, wantLocation: "/leetcode"},
		{name: "signed-in index alias of a page", path: "/leetcode/sets/index.html", wantStatus: 302, wantLocation: "/leetcode/sets"},
		{name: "signed-in unknown page", path: "/leetcode/missing", wantStatus: 404, wantBody: noPage},
		{name: "signed-in task page", path: "/leetcode/tasks/11111111-1111-4111-8111-111111111111", wantStatus: 404, wantBody: noPage},
		{name: "signed-in chapter page with number zero", path: "/leetcode/sets/permutations-and-combinations/0", wantStatus: 404, wantBody: noPage},
		{name: "signed-in chapter page with three digits", path: "/leetcode/sets/permutations-and-combinations/100", wantStatus: 404, wantBody: noPage},
		{name: "signed-in lessons page", path: "/leetcode/lessons", wantStatus: 404, wantBody: noPage},
		{name: "signed-in login page with a slash", path: "/leetcode/login/", wantStatus: 404, wantBody: noPage},
		{name: "signed-in root", path: "/leetcode", wantStatus: 200},
		{name: "signed-in shell", path: "/leetcode/problems", wantStatus: 200},
		{name: "signed-in problem page", path: "/leetcode/problems/11111111-1111-4111-8111-111111111111", wantStatus: 200},
		{name: "signed-in homework page", path: "/leetcode/homework", wantStatus: 404, wantBody: noPage},
		{name: "signed-in homework review page", path: "/leetcode/homework/11111111-1111-4111-8111-111111111111/review", wantStatus: 404, wantBody: noPage},
		{name: "signed-in sets page", path: "/leetcode/sets", wantStatus: 200},
		{name: "signed-in set page", path: "/leetcode/sets/permutations-and-combinations", wantStatus: 200},
		{name: "signed-in chapter page", path: "/leetcode/sets/permutations-and-combinations/2", wantStatus: 200},
		{name: "signed-in catalog problem page", path: "/leetcode/sets/permutations-and-combinations/problems/subsets", wantStatus: 200},
		{name: "signed-in tutor page", path: "/leetcode/tutor", wantStatus: 404, wantBody: noPage},
		{name: "signed-in quiz page", path: "/leetcode/quiz", wantStatus: 200},
		{name: "signed-in deck page", path: "/leetcode/quiz/permutations-and-combinations", wantStatus: 200},
		{name: "signed-in contests page", path: "/leetcode/contests", wantStatus: 200},
		{name: "signed-in contest page", path: "/leetcode/contests/11111111-1111-4111-8111-111111111111", wantStatus: 200},
		{name: "signed-in contest problem page", path: "/leetcode/contests/11111111-1111-4111-8111-111111111111/4", wantStatus: 200},
		{name: "contest problem five", path: "/leetcode/contests/11111111-1111-4111-8111-111111111111/5", wantStatus: 404, wantBody: noPage},
		{name: "contest problem zero", path: "/leetcode/contests/11111111-1111-4111-8111-111111111111/0", wantStatus: 404, wantBody: noPage},
		{name: "signed-in poleno page", path: "/leetcode/poleno", wantStatus: 200},
		{name: "signed-in poleno problem page", path: "/leetcode/poleno/ro26-1a", wantStatus: 200},
		{name: "poleno problem extra segment", path: "/leetcode/poleno/ro26-1a/extra", wantStatus: 404, wantBody: noPage},
		{name: "signed-in session API", path: "/leetcode/api/session", wantStatus: 200, wantBody: `{"role":"student","username":"student-test"}`},
		{name: "signed-in unknown API", path: "/leetcode/api/missing", wantStatus: 404, wantBody: noRequest},
		{name: "signed-in lessons API", path: "/leetcode/api/lessons", wantStatus: 404, wantBody: noRequest},
	}
	s := newServer(t, database(t))
	cookie := login(t, s, "student-test", studentPassword)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			w := call(s, http.MethodGet, tt.path, "", cookie)
			if w.Code != tt.wantStatus {
				t.Errorf("status = %d, want %d", w.Code, tt.wantStatus)
			}
			if got := w.Header().Get("Location"); got != tt.wantLocation {
				t.Errorf("Location = %q, want %q", got, tt.wantLocation)
			}
			assertNotebookHeaders(t, w.Header())
			body := w.Body.String()
			if tt.wantBody != "" {
				if body != tt.wantBody {
					t.Errorf("body = %s, want %s", body, tt.wantBody)
				}
			} else if tt.wantStatus == 200 && !strings.Contains(body, session) {
				t.Errorf("body = %s, want the session %s", body, session)
			}
		})
	}
}

// StaticHandler answers asset paths and the public site when Assets is configured.
func TestAssets(t *testing.T) {
	assets := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { _, _ = w.Write([]byte("file " + r.URL.Path)) })
	tests := []struct {
		name string
		path string
		// assets is true for a server with an assets handler.
		assets     bool
		wantStatus int
		wantBody   string
	}{
		{name: "notebook asset with an assets handler", path: "/leetcode/assets/app.js", assets: true, wantStatus: 200, wantBody: "file /leetcode/assets/app.js"},
		{name: "public page with an assets handler", path: "/word_ladder_visualizer.html", assets: true, wantStatus: 200, wantBody: "file /word_ladder_visualizer.html"},
		{name: "notebook asset without an assets handler", path: "/leetcode/assets/app.js", wantStatus: 404, wantBody: "404 page not found\n"},
		{name: "public page without an assets handler", path: "/word_ladder_visualizer.html", wantStatus: 404, wantBody: "404 page not found\n"},
		{name: "notebook path with an assets handler", path: "/leetcode", assets: true, wantStatus: 302, wantBody: ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			cfg := Config{PublicOrigin: publicOrigin, Accounts: testAccounts, LeetCode: &fakeLeetCode{}}
			if tt.assets {
				cfg.Assets = assets
			}
			s, err := New(cfg)
			if err != nil {
				t.Fatal(err)
			}
			w := call(s, http.MethodGet, tt.path, "", "")
			if w.Code != tt.wantStatus || w.Body.String() != tt.wantBody {
				t.Errorf("status %d with the body %q, want %d with %q", w.Code, w.Body.String(), tt.wantStatus, tt.wantBody)
			}
		})
	}
}
