package site

import (
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestContentSecurityPolicy(t *testing.T) {
	sum := sha256.Sum256([]byte(InlineThemeScript))
	wantHash := "'sha256-" + base64.StdEncoding.EncodeToString(sum[:]) + "'"
	csp := ContentSecurityPolicy()

	tests := []struct {
		name      string
		substr    string
		wantMatch bool
	}{
		{name: "contains inline theme hash", substr: wantHash, wantMatch: true},
		{name: "restricts default-src to self", substr: "default-src 'self';", wantMatch: true},
		{name: "allows blob media for Winamp", substr: "media-src 'self' blob:", wantMatch: true},
		{name: "restricts fonts to self", substr: "font-src 'self';", wantMatch: true},
		{name: "restricts styles to self", substr: "style-src 'self'", wantMatch: true},
		{name: "excludes googleapis", substr: "fonts.googleapis.com", wantMatch: false},
		{name: "excludes gstatic", substr: "fonts.gstatic.com", wantMatch: false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := strings.Contains(csp, tt.substr); got != tt.wantMatch {
				t.Errorf("strings.Contains(%q, %q) = %v, want %v", csp, tt.substr, got, tt.wantMatch)
			}
		})
	}
}

func TestRedirectWWW(t *testing.T) {
	okNext := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("next"))
	})

	tests := []struct {
		name         string
		publicOrigin string
		target       string
		host         string
		wantStatus   int
		wantLocation string
		wantBody     string
	}{
		{
			name:         "redirects www root to apex",
			publicOrigin: "https://redlamp.me",
			target:       "/",
			host:         "www.redlamp.me",
			wantStatus:   http.StatusFound,
			wantLocation: "https://redlamp.me/",
		},
		{
			name:         "preserves path and query string",
			publicOrigin: "https://redlamp.me/",
			target:       "/leetcode/login?return=%2Fleetcode%2Fsets",
			host:         "www.redlamp.me",
			wantStatus:   http.StatusFound,
			wantLocation: "https://redlamp.me/leetcode/login?return=%2Fleetcode%2Fsets",
		},
		{
			name:         "strips port and matches host case-insensitively",
			publicOrigin: "https://redlamp.me",
			target:       "/word_ladder_visualizer?mode=short",
			host:         "WWW.REDLAMP.ME:443",
			wantStatus:   http.StatusFound,
			wantLocation: "https://redlamp.me/word_ladder_visualizer?mode=short",
		},
		{
			name:         "strips trailing DNS root dot before matching www",
			publicOrigin: "https://redlamp.me",
			target:       "/leetcode?set=arrays",
			host:         "www.redlamp.me.",
			wantStatus:   http.StatusFound,
			wantLocation: "https://redlamp.me/leetcode?set=arrays",
		},
		{
			name:         "passes canonical apex host to next handler",
			publicOrigin: "https://redlamp.me",
			target:       "/word_ladder_visualizer",
			host:         "redlamp.me",
			wantStatus:   http.StatusOK,
			wantBody:     "next",
		},
		{
			name:         "passes unrelated host to next handler",
			publicOrigin: "https://redlamp.me",
			target:       "/",
			host:         "preview.run.app",
			wantStatus:   http.StatusOK,
			wantBody:     "next",
		},
		{
			name:         "disables redirect when public origin is empty",
			publicOrigin: "",
			target:       "/",
			host:         "www.redlamp.me",
			wantStatus:   http.StatusOK,
			wantBody:     "next",
		},
		{
			name:         "disables redirect for localhost public origin",
			publicOrigin: "http://localhost:8787",
			target:       "/",
			host:         "www.localhost:8787",
			wantStatus:   http.StatusOK,
			wantBody:     "next",
		},
		{
			name:         "disables redirect for IP public origin",
			publicOrigin: "http://127.0.0.1:8787",
			target:       "/",
			host:         "www.127.0.0.1:8787",
			wantStatus:   http.StatusOK,
			wantBody:     "next",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			handler := RedirectWWW(tt.publicOrigin, okNext)
			req := httptest.NewRequest(http.MethodGet, tt.target, nil)
			req.Host = tt.host
			rec := httptest.NewRecorder()
			handler.ServeHTTP(rec, req)

			if rec.Code != tt.wantStatus {
				t.Fatalf("status = %d, want %d", rec.Code, tt.wantStatus)
			}
			if got := rec.Header().Get("Location"); got != tt.wantLocation {
				t.Errorf("Location = %q, want %q", got, tt.wantLocation)
			}
			if tt.wantBody != "" && rec.Body.String() != tt.wantBody {
				t.Errorf("body = %q, want %q", rec.Body.String(), tt.wantBody)
			}
		})
	}
}

func TestStaticHandler(t *testing.T) {
	dir := t.TempDir()
	for name, content := range map[string]string{
		"index.html":                        "<html>home</html>",
		"404.html":                          "<html>custom-404</html>",
		"word_ladder_visualizer.html":       "<html>word-ladder</html>",
		"mathtools/primefactorization.html": "<html>prime</html>",
		"assets/favicon-abc123.svg":         `<svg xmlns="http://www.w3.org/2000/svg"></svg>`,
		"assets/win95.deadbeef.css":         "body{}",
		"leetcode/assets/main.js":           "console.log(1);",
		"leetcode/assets/pyodide/lock.json": "{}",
		"music/melody.mp3":                  "ID3audio",
		"music/melody-cover.svg":            `<svg xmlns="http://www.w3.org/2000/svg"></svg>`,
	} {
		full := filepath.Join(dir, name)
		if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(full, []byte(content), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	handler, err := StaticHandler(dir)
	if err != nil {
		t.Fatalf("StaticHandler(%q): %v", dir, err)
	}
	t.Cleanup(func() { _ = handler.Close() })

	wantCSP := ContentSecurityPolicy()

	tests := []struct {
		name              string
		method            string
		path              string
		rangeHeader       string
		wantStatus        int
		wantBody          string
		wantCache         string
		wantCSP           string
		wantHSTS          string
		wantAllow         string
		wantContentLength string
		wantContentRange  string
		wantSiteHeaders   bool
		wantAssetHeaders  bool
	}{
		{
			name:            "serves index page on root",
			method:          http.MethodGet,
			path:            "/",
			wantStatus:      http.StatusOK,
			wantBody:        "<html>home</html>",
			wantCache:       "public, max-age=0, must-revalidate",
			wantCSP:         wantCSP,
			wantSiteHeaders: true,
		},
		{
			name:            "serves page without html extension",
			method:          http.MethodGet,
			path:            "/word_ladder_visualizer",
			wantStatus:      http.StatusOK,
			wantBody:        "<html>word-ladder</html>",
			wantCache:       "public, max-age=0, must-revalidate",
			wantCSP:         wantCSP,
			wantSiteHeaders: true,
		},
		{
			name:            "serves page with html extension",
			method:          http.MethodGet,
			path:            "/word_ladder_visualizer.html",
			wantStatus:      http.StatusOK,
			wantBody:        "<html>word-ladder</html>",
			wantCache:       "public, max-age=0, must-revalidate",
			wantCSP:         wantCSP,
			wantSiteHeaders: true,
		},
		{
			name:            "serves subdirectory page without html extension",
			method:          http.MethodGet,
			path:            "/mathtools/primefactorization",
			wantStatus:      http.StatusOK,
			wantBody:        "<html>prime</html>",
			wantCache:       "public, max-age=0, must-revalidate",
			wantCSP:         wantCSP,
			wantSiteHeaders: true,
		},
		{
			name:             "serves hashed site asset with immutable cache",
			method:           http.MethodGet,
			path:             "/assets/win95.deadbeef.css",
			wantStatus:       http.StatusOK,
			wantBody:         "body{}",
			wantCache:        "public, max-age=31536000, immutable",
			wantAssetHeaders: true,
		},
		{
			name:             "serves hashed SVG asset with immutable cache and SVG security headers",
			method:           http.MethodGet,
			path:             "/assets/favicon-abc123.svg",
			wantStatus:       http.StatusOK,
			wantBody:         `<svg xmlns="http://www.w3.org/2000/svg"></svg>`,
			wantCache:        "public, max-age=31536000, immutable",
			wantCSP:          wantCSP,
			wantHSTS:         "max-age=31536000; includeSubDomains; preload",
			wantAssetHeaders: true,
		},
		{
			name:        "supports partial Range requests",
			method:      http.MethodGet,
			path:        "/",
			rangeHeader: "bytes=0-4",
			wantStatus:  http.StatusPartialContent,
			wantBody:    "<html",
			wantCache:   "public, max-age=0, must-revalidate",
			wantCSP:     wantCSP,
		},
		{
			name:             "strips immutable cache on invalid Range",
			method:           http.MethodGet,
			path:             "/assets/win95.deadbeef.css",
			rangeHeader:      "bytes=9999-",
			wantStatus:       http.StatusRequestedRangeNotSatisfiable,
			wantCache:        "",
			wantContentRange: "bytes */6",
		},
		{
			name:             "serves unhashed leetcode asset with revalidation",
			method:           http.MethodGet,
			path:             "/leetcode/assets/main.js",
			wantStatus:       http.StatusOK,
			wantBody:         "console.log(1);",
			wantCache:        "public, max-age=0, must-revalidate",
			wantAssetHeaders: true,
		},
		{
			name:             "serves nested asset with dot directory",
			method:           http.MethodGet,
			path:             "/leetcode/assets/pyodide/lock.json",
			wantStatus:       http.StatusOK,
			wantBody:         "{}",
			wantCache:        "public, max-age=0, must-revalidate",
			wantAssetHeaders: true,
		},
		{
			name:             "serves music mp3 with asset headers and no HTML headers",
			method:           http.MethodGet,
			path:             "/music/melody.mp3",
			wantStatus:       http.StatusOK,
			wantBody:         "ID3audio",
			wantCache:        "public, max-age=86400",
			wantAssetHeaders: true,
		},
		{
			name:             "serves music SVG with asset headers and SVG security headers",
			method:           http.MethodGet,
			path:             "/music/melody-cover.svg",
			wantStatus:       http.StatusOK,
			wantBody:         `<svg xmlns="http://www.w3.org/2000/svg"></svg>`,
			wantCache:        "public, max-age=86400",
			wantCSP:          wantCSP,
			wantHSTS:         "max-age=31536000; includeSubDomains; preload",
			wantAssetHeaders: true,
		},
		{
			name:             "supports partial Range requests on music mp3",
			method:           http.MethodGet,
			path:             "/music/melody.mp3",
			rangeHeader:      "bytes=0-2",
			wantStatus:       http.StatusPartialContent,
			wantBody:         "ID3",
			wantCache:        "public, max-age=86400",
			wantAssetHeaders: true,
		},
		{
			name:             "strips music cache on invalid Range",
			method:           http.MethodGet,
			path:             "/music/melody.mp3",
			rangeHeader:      "bytes=9999-",
			wantStatus:       http.StatusRequestedRangeNotSatisfiable,
			wantCache:        "",
			wantContentRange: "bytes */8",
		},
		{
			name:              "does not mark missing music asset cacheable",
			method:            http.MethodGet,
			path:              "/music/missing.mp3",
			wantStatus:        http.StatusNotFound,
			wantBody:          "<html>custom-404</html>",
			wantCache:         "public, max-age=0, must-revalidate",
			wantCSP:           wantCSP,
			wantContentLength: "23",
			wantSiteHeaders:   true,
		},
		{
			name:              "serves custom 404 page on missing path",
			method:            http.MethodGet,
			path:              "/missing",
			wantStatus:        http.StatusNotFound,
			wantBody:          "<html>custom-404</html>",
			wantCache:         "public, max-age=0, must-revalidate",
			wantCSP:           wantCSP,
			wantContentLength: "23",
			wantSiteHeaders:   true,
		},
		{
			name:              "does not mark missing hashed asset immutable",
			method:            http.MethodGet,
			path:              "/assets/missing.js",
			wantStatus:        http.StatusNotFound,
			wantBody:          "<html>custom-404</html>",
			wantCache:         "public, max-age=0, must-revalidate",
			wantCSP:           wantCSP,
			wantContentLength: "23",
		},
		{
			name:       "returns custom 404 on directory trailing slash without index",
			method:     http.MethodGet,
			path:       "/mathtools/",
			wantStatus: http.StatusNotFound,
			wantBody:   "<html>custom-404</html>",
			wantCache:  "public, max-age=0, must-revalidate",
			wantCSP:    wantCSP,
		},
		{
			name:       "rejects path traversal outside root",
			method:     http.MethodGet,
			path:       "/../../etc/passwd",
			wantStatus: http.StatusNotFound,
			wantBody:   "<html>custom-404</html>",
			wantCache:  "public, max-age=0, must-revalidate",
			wantCSP:    wantCSP,
		},
		{
			name:       "supports HEAD on pages",
			method:     http.MethodHead,
			path:       "/word_ladder_visualizer",
			wantStatus: http.StatusOK,
			wantBody:   "",
			wantCache:  "public, max-age=0, must-revalidate",
			wantCSP:    wantCSP,
		},
		{
			name:              "supports HEAD on custom 404",
			method:            http.MethodHead,
			path:              "/missing",
			wantStatus:        http.StatusNotFound,
			wantBody:          "",
			wantCache:         "public, max-age=0, must-revalidate",
			wantCSP:           wantCSP,
			wantContentLength: "23",
		},
		{
			name:       "rejects POST with method not allowed",
			method:     http.MethodPost,
			path:       "/",
			wantStatus: http.StatusMethodNotAllowed,
			wantAllow:  "GET, HEAD",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(tt.method, tt.path, nil)
			if tt.rangeHeader != "" {
				req.Header.Set("Range", tt.rangeHeader)
			}
			rec := httptest.NewRecorder()
			handler.ServeHTTP(rec, req)

			if rec.Code != tt.wantStatus {
				t.Fatalf("status = %d, want %d", rec.Code, tt.wantStatus)
			}
			if tt.wantStatus != http.StatusMethodNotAllowed && tt.wantStatus != http.StatusRequestedRangeNotSatisfiable && rec.Body.String() != tt.wantBody {
				t.Errorf("body = %q, want %q", rec.Body.String(), tt.wantBody)
			}
			if got := rec.Header().Get("Cache-Control"); got != tt.wantCache {
				t.Errorf("Cache-Control = %q, want %q", got, tt.wantCache)
			}
			if got := rec.Header().Get("Content-Security-Policy"); got != tt.wantCSP {
				t.Errorf("Content-Security-Policy = %q, want %q", got, tt.wantCSP)
			}
			if tt.wantHSTS != "" {
				if got := rec.Header().Get("Strict-Transport-Security"); got != tt.wantHSTS {
					t.Errorf("Strict-Transport-Security = %q, want %q", got, tt.wantHSTS)
				}
			}
			if tt.wantAllow != "" {
				if got := rec.Header().Get("Allow"); got != tt.wantAllow {
					t.Errorf("Allow = %q, want %q", got, tt.wantAllow)
				}
			}
			if tt.wantContentRange != "" {
				if got := rec.Header().Get("Content-Range"); got != tt.wantContentRange {
					t.Errorf("Content-Range = %q, want %q", got, tt.wantContentRange)
				}
			}
			if tt.wantContentLength != "" {
				if got := rec.Header().Get("Content-Length"); got != tt.wantContentLength {
					t.Errorf("Content-Length = %q, want %q", got, tt.wantContentLength)
				}
			}
			if tt.wantAssetHeaders {
				for header, want := range map[string]string{
					"X-Content-Type-Options":       "nosniff",
					"Cross-Origin-Resource-Policy": "same-origin",
					"Strict-Transport-Security":    tt.wantHSTS,
					"X-Frame-Options":              "",
					"Referrer-Policy":              "",
					"Permissions-Policy":           "",
					"Cross-Origin-Opener-Policy":   "",
				} {
					if got := rec.Header().Get(header); got != want {
						t.Errorf("%s = %q, want %q", header, got, want)
					}
				}
			}
			if tt.wantSiteHeaders {
				for header, want := range map[string]string{
					"Strict-Transport-Security":    "max-age=31536000; includeSubDomains; preload",
					"X-Content-Type-Options":       "nosniff",
					"X-Frame-Options":              "SAMEORIGIN",
					"Referrer-Policy":              "strict-origin-when-cross-origin",
					"Permissions-Policy":           "geolocation=(), microphone=(self), camera=()",
					"Cross-Origin-Opener-Policy":   "same-origin",
					"Cross-Origin-Resource-Policy": "same-origin",
				} {
					if got := rec.Header().Get(header); got != want {
						t.Errorf("%s = %q, want %q", header, got, want)
					}
				}
			}
		})
	}
}

func TestStaticHandlerErrorsAndFallback(t *testing.T) {
	if _, err := StaticHandler(filepath.Join(t.TempDir(), "does-not-exist")); err == nil {
		t.Fatal("StaticHandler returned nil error for missing directory")
	}

	outside := filepath.Join(t.TempDir(), "secret.txt")
	if err := os.WriteFile(outside, []byte("secret"), 0o644); err != nil {
		t.Fatal(err)
	}
	dir := t.TempDir()
	if err := os.Symlink(outside, filepath.Join(dir, "leak.txt")); err != nil {
		t.Fatal(err)
	}

	handler, err := StaticHandler(dir)
	if err != nil {
		t.Fatalf("StaticHandler(%q): %v", dir, err)
	}
	t.Cleanup(func() { _ = handler.Close() })

	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/missing", nil))
	if rec.Code != http.StatusNotFound || rec.Body.String() != "404 page not found\n" {
		t.Errorf("status %d body %q, want 404 fallback", rec.Code, rec.Body.String())
	}

	headRec := httptest.NewRecorder()
	handler.ServeHTTP(headRec, httptest.NewRequest(http.MethodHead, "/missing", nil))
	if headRec.Code != http.StatusNotFound || headRec.Body.Len() != 0 {
		t.Errorf("HEAD status %d body %q, want 404 empty body", headRec.Code, headRec.Body.String())
	}
	if got := headRec.Header().Get("Content-Type"); got != "text/plain; charset=utf-8" {
		t.Errorf("HEAD Content-Type = %q, want %q", got, "text/plain; charset=utf-8")
	}

	symRec := httptest.NewRecorder()
	handler.ServeHTTP(symRec, httptest.NewRequest(http.MethodGet, "/leak.txt", nil))
	if symRec.Code != http.StatusNotFound {
		t.Errorf("symlink outside root status = %d, want 404", symRec.Code)
	}
}

func TestStaticHandlerCachesNotFoundPage(t *testing.T) {
	dir := t.TempDir()
	for name, content := range map[string]string{
		"index.html": "<html>home</html>",
		"404.html":   "<html>cached-404</html>",
	} {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(content), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	handler, err := StaticHandler(dir)
	if err != nil {
		t.Fatalf("StaticHandler(%q): %v", dir, err)
	}
	t.Cleanup(func() { _ = handler.Close() })

	if err := os.Remove(filepath.Join(dir, "404.html")); err != nil {
		t.Fatalf("remove 404.html: %v", err)
	}

	for _, method := range []string{http.MethodGet, http.MethodHead} {
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, httptest.NewRequest(method, "/missing", nil))
		if rec.Code != http.StatusNotFound {
			t.Fatalf("%s /missing status = %d, want 404", method, rec.Code)
		}
		if got := rec.Header().Get("Content-Type"); got != "text/html; charset=utf-8" {
			t.Errorf("%s /missing Content-Type = %q, want text/html; charset=utf-8", method, got)
		}
		if got := rec.Header().Get("Content-Length"); got != "23" {
			t.Errorf("%s /missing Content-Length = %q, want 23", method, got)
		}
		if got := rec.Header().Get("Content-Security-Policy"); got != ContentSecurityPolicy() {
			t.Errorf("%s /missing CSP = %q, want %q", method, got, ContentSecurityPolicy())
		}
		if method == http.MethodGet && rec.Body.String() != "<html>cached-404</html>" {
			t.Errorf("GET /missing body = %q, want cached 404 HTML", rec.Body.String())
		}
		if method == http.MethodHead && rec.Body.Len() != 0 {
			t.Errorf("HEAD /missing body = %q, want empty", rec.Body.String())
		}
	}
}
