package site

import (
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
	"time"
)

func TestBuild(t *testing.T) {
	cases := []struct {
		name    string
		version string
		wantVer string
	}{
		{name: "builds desktop with explicit version", version: "1.41.0", wantVer: "1.41.0"},
		{name: "builds desktop with empty version", version: "", wantVer: "REDLAMP 95"},
	}

	inlineScriptRe := regexp.MustCompile(`<script>(.*?)</script>`)
	inlineStyleRe := regexp.MustCompile(`\sstyle="`)

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			out := t.TempDir()
			pub := t.TempDir()
			if err := os.WriteFile(filepath.Join(pub, "sample.txt"), []byte("ok"), 0o644); err != nil {
				t.Fatalf("seed public dir: %v", err)
			}
			err := Build(Options{
				OutDir:    out,
				PublicDir: pub,
				Version:   tc.version,
				Now:       time.Date(2026, 12, 1, 12, 0, 0, 0, time.UTC),
			})
			if err != nil {
				t.Fatalf("Build() err = %v", err)
			}

			homeHTML := mustRead(t, filepath.Join(out, "index.html"))
			notFoundHTML := mustRead(t, filepath.Join(out, "404.html"))
			copied := mustRead(t, filepath.Join(out, "sample.txt"))
			if copied != "ok" {
				t.Errorf("copied public file = %q, want ok", copied)
			}

			for name, doc := range map[string]string{"index.html": homeHTML, "404.html": notFoundHTML} {
				m := inlineScriptRe.FindStringSubmatch(doc)
				if len(m) != 2 || m[1] != InlineThemeScript {
					t.Errorf("%s inline theme script mismatch", name)
				}
				if inlineStyleRe.MatchString(doc) {
					t.Errorf("%s contains an inline style attribute forbidden by CSP", name)
				}
			}

			if !strings.Contains(homeHTML, `<html lang="ru" data-theme="light">`) {
				t.Error("index.html missing Russian html tag")
			}
			if !strings.Contains(homeHTML, tc.wantVer) {
				t.Errorf("index.html missing %q", tc.wantVer)
			}
			if !strings.Contains(notFoundHTML, `<meta name="robots" content="noindex, nofollow" />`) {
				t.Error("404.html missing noindex meta tag")
			}
			if extractGarlandSVG(t, homeHTML) != extractGarlandSVG(t, notFoundHTML) {
				t.Error("index.html and 404.html .ny-garland-svg markup diverged")
			}
			for _, iconID := range []string{"icon-minesweeper", "icon-solitaire", "icon-skifree", "icon-breadrun"} {
				symbolDecl := `<symbol id="` + iconID + `"`
				if got := strings.Count(homeHTML, symbolDecl); got != 1 {
					t.Errorf("index.html %s symbol count = %d, want 1", iconID, got)
				}
				useRef := `<use href="#` + iconID + `"`
				if got := strings.Count(homeHTML, useRef); got != 2 {
					t.Errorf("index.html %s <use> count = %d, want 2", iconID, got)
				}
			}
			if !strings.Contains(homeHTML, `<text x="15" y="11" font-size="6" font-weight="700" fill="#D40000">A</text>`) {
				t.Error("index.html icon-solitaire symbol missing A glyph")
			}

			wantShells := []string{
				`REDLAMP 95`,
				`id="win-leetcode"`,
				`data-iframe-src="/leetcode"`,
				`allow="microphone"`,
				`id="win-wordladder"`,
				`data-iframe-src="/word_ladder_visualizer"`,
				`id="win-prime"`,
				`data-iframe-src="/mathtools/primefactorization"`,
				`id="win-games"`,
				`C:\REDLAMP\ИГРЫ`,
				`id="win-minesweeper"`,
				`data-game="minesweeper"`,
				`id="win-solitaire"`,
				`data-game="solitaire"`,
				`id="win-skifree"`,
				`data-game="skifree"`,
				`id="win-breadrun"`,
				`data-game="breadrun"`,
				`data-father-photo="/assets/breadrun-father-`,
				`data-winter-art="/assets/breadrun-winter-`,
				`Поход за хлебом`,
				`id="win-winamp"`,
				`data-game="winamp"`,
				`id="win-about"`,
				`id="ny-scene"`,
				`id="ny-tree"`,
				`id="ny-snowman"`,
				`id="snow-canvas"`,
				`id="tray-holiday-btn"`,
			}
			for _, snippet := range wantShells {
				if !strings.Contains(homeHTML, snippet) {
					t.Errorf("index.html missing expected Win95 shell marker %q", snippet)
				}
			}
			for _, forbidden := range []string{`id="win-penalties"`, `id="taskbar-penalties"`, `/leetcode/api/penalties`} {
				if strings.Contains(homeHTML, forbidden) {
					t.Errorf("index.html unexpectedly contains %q", forbidden)
				}
			}

			assets, err := os.ReadDir(filepath.Join(out, "assets"))
			if err != nil {
				t.Fatalf("read assets dir: %v", err)
			}
			for _, prefix := range []string{"win95-", "app-", "favicon-", "minesweeper-", "solitaire-", "skifree-", "breadrun-", "breadrun-father-", "breadrun-winter-", "winamp-", "snow-"} {
				if !slices.ContainsFunc(assets, func(entry os.DirEntry) bool { return strings.HasPrefix(entry.Name(), prefix) }) {
					t.Errorf("dist/assets missing hashed asset with prefix %q", prefix)
				}
			}
		})
	}
}

func extractGarlandSVG(t *testing.T, doc string) string {
	t.Helper()
	_, after, ok := strings.Cut(doc, `<svg class="ny-garland-svg"`)
	if !ok {
		t.Fatal("document missing .ny-garland-svg")
	}
	body, _, ok := strings.Cut(after, `</svg>`)
	if !ok {
		t.Fatal("document missing closing </svg> for .ny-garland-svg")
	}
	return `<svg class="ny-garland-svg"` + body + `</svg>`
}

func mustRead(t *testing.T, path string) string {
	t.Helper()
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read %s: %v", path, err)
	}
	return string(b)
}
