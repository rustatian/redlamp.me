// Package site generates the static Windows 95 desktop HTML, 404 page, and content-hashed assets for redlamp.me.
package site

import (
	"bytes"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"fmt"
	"html/template"
	"io/fs"
	"os"
	"path/filepath"
	"time"
)

//go:embed templates/*.html assets/* assets/games/*
var embedded embed.FS

// InlineThemeScript resolves light/dark before first paint.
// ContentSecurityPolicy hashes this script at startup so responses stay aligned.
const InlineThemeScript = `try{var t=localStorage.getItem('leetcode:appearance');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t}catch(e){}`

// Options configures a static desktop build.
type Options struct {
	OutDir    string
	PublicDir string
	Version   string
	Now       time.Time
}

// AssetPaths lists the content-hashed asset URLs written into OutDir/assets.
type AssetPaths struct {
	CSS           string
	JS            string
	Favicon       string
	Minesweeper   string
	Solitaire     string
	SkiFree       string
	BreadRun      string
	BreadRunPhoto string
	Winamp        string
	Snow          string
}

type pageData struct {
	Title       string
	Description string
	Canonical   string
	ThemeScript template.JS
	Assets      AssetPaths
	Version     string
	Year        int
}

// Build copies opts.PublicDir into opts.OutDir and writes index.html, 404.html, and content-hashed assets.
func Build(opts Options) error {
	now := opts.Now
	if now.IsZero() {
		now = time.Now().UTC()
	}

	if err := os.RemoveAll(opts.OutDir); err != nil {
		return fmt.Errorf("clean output dir: %w", err)
	}
	if err := os.MkdirAll(opts.OutDir, 0o755); err != nil {
		return fmt.Errorf("create output dir: %w", err)
	}
	if opts.PublicDir != "" {
		if err := copyDir(opts.PublicDir, opts.OutDir); err != nil {
			return err
		}
	}

	assetsDir := filepath.Join(opts.OutDir, "assets")
	if err := os.MkdirAll(assetsDir, 0o755); err != nil {
		return fmt.Errorf("create assets dir: %w", err)
	}

	cssPath, err := writeHashedAsset("assets/win95.css", "win95", ".css", assetsDir)
	if err != nil {
		return err
	}
	jsPath, err := writeHashedAsset("assets/app.js", "app", ".js", assetsDir)
	if err != nil {
		return err
	}
	favPath, err := writeHashedAsset("assets/favicon.svg", "favicon", ".svg", assetsDir)
	if err != nil {
		return err
	}
	minePath, err := writeHashedAsset("assets/games/minesweeper.js", "minesweeper", ".js", assetsDir)
	if err != nil {
		return err
	}
	solPath, err := writeHashedAsset("assets/games/solitaire.js", "solitaire", ".js", assetsDir)
	if err != nil {
		return err
	}
	skiPath, err := writeHashedAsset("assets/games/skifree.js", "skifree", ".js", assetsDir)
	if err != nil {
		return err
	}
	breadRunPath, err := writeHashedAsset("assets/games/breadrun.js", "breadrun", ".js", assetsDir)
	if err != nil {
		return err
	}
	breadRunPhotoPath, err := writeHashedAsset("assets/games/breadrun-father.jpg", "breadrun-father", ".jpg", assetsDir)
	if err != nil {
		return err
	}
	winampPath, err := writeHashedAsset("assets/winamp.js", "winamp", ".js", assetsDir)
	if err != nil {
		return err
	}
	snowPath, err := writeHashedAsset("assets/snow.js", "snow", ".js", assetsDir)
	if err != nil {
		return err
	}

	base := pageData{
		ThemeScript: template.JS(InlineThemeScript),
		Assets: AssetPaths{
			CSS:           cssPath,
			JS:            jsPath,
			Favicon:       favPath,
			Minesweeper:   minePath,
			Solitaire:     solPath,
			SkiFree:       skiPath,
			BreadRun:      breadRunPath,
			BreadRunPhoto: breadRunPhotoPath,
			Winamp:        winampPath,
			Snow:          snowPath,
		},
		Version: opts.Version,
		Year:    now.Year(),
	}

	home := base
	home.Title = "redlamp.me - REDLAMP 95"
	home.Description = "Рабочий стол redlamp.me: Тетрадь LeetCode, визуализаторы алгоритмов и классические игры."
	home.Canonical = "https://redlamp.me/"
	if err := renderPage("templates/home.html", home, filepath.Join(opts.OutDir, "index.html")); err != nil {
		return err
	}

	notFound := base
	notFound.Title = "Ошибка 404 - REDLAMP 95"
	notFound.Description = "Страница на redlamp.me не найдена."
	if err := renderPage("templates/404.html", notFound, filepath.Join(opts.OutDir, "404.html")); err != nil {
		return err
	}

	return nil
}

func writeHashedAsset(embedPath, prefix, ext, assetsDir string) (string, error) {
	raw, err := embedded.ReadFile(embedPath)
	if err != nil {
		return "", fmt.Errorf("read embedded %s: %w", embedPath, err)
	}
	sum := sha256.Sum256(raw)
	name := fmt.Sprintf("%s-%s%s", prefix, hex.EncodeToString(sum[:6]), ext)
	if err := os.WriteFile(filepath.Join(assetsDir, name), raw, 0o644); err != nil {
		return "", fmt.Errorf("write %s: %w", name, err)
	}
	return "/assets/" + name, nil
}

func renderPage(tmplPath string, data pageData, outPath string) error {
	tmpl, err := template.New(filepath.Base(tmplPath)).ParseFS(embedded, tmplPath)
	if err != nil {
		return fmt.Errorf("parse %s: %w", tmplPath, err)
	}
	var buf bytes.Buffer
	if err := tmpl.Execute(&buf, data); err != nil {
		return fmt.Errorf("execute %s: %w", tmplPath, err)
	}
	if err := os.MkdirAll(filepath.Dir(outPath), 0o755); err != nil {
		return err
	}
	return os.WriteFile(outPath, buf.Bytes(), 0o644)
}

func copyDir(src, dst string) error {
	return filepath.WalkDir(src, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return err
		}
		return os.WriteFile(target, data, 0o644)
	})
}
