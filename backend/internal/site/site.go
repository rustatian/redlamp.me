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

// InlineThemeScript resolves light/dark and seasonal holiday state before first paint.
// ContentSecurityPolicy hashes this script at startup so responses stay aligned.
const InlineThemeScript = `try{var d=document.documentElement.dataset,t='';try{t=localStorage.getItem('leetcode:appearance')}catch(e){}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.theme=t;var h='';try{h=localStorage.getItem('redlamp:holiday')}catch(e){}if(h!=='on'&&h!=='off'){var n=new Date(),m=n.getMonth(),k=n.getDate();h=(m===11&&k>=15)||(m===0&&k<=15)?'on':'off'}d.holiday=h}catch(e){}`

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
	BreadRunArt   string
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

	var assets AssetPaths
	specs := []struct {
		dst       *string
		embedPath string
		prefix    string
		ext       string
	}{
		{&assets.CSS, "assets/win95.css", "win95", ".css"},
		{&assets.JS, "assets/app.js", "app", ".js"},
		{&assets.Favicon, "assets/favicon.svg", "favicon", ".svg"},
		{&assets.Minesweeper, "assets/games/minesweeper.js", "minesweeper", ".js"},
		{&assets.Solitaire, "assets/games/solitaire.js", "solitaire", ".js"},
		{&assets.SkiFree, "assets/games/skifree.js", "skifree", ".js"},
		{&assets.BreadRun, "assets/games/breadrun.js", "breadrun", ".js"},
		{&assets.BreadRunPhoto, "assets/games/breadrun-father.jpg", "breadrun-father", ".jpg"},
		{&assets.BreadRunArt, "assets/games/breadrun-winter.png", "breadrun-winter", ".png"},
		{&assets.Winamp, "assets/winamp.js", "winamp", ".js"},
		{&assets.Snow, "assets/snow.js", "snow", ".js"},
	}
	for _, spec := range specs {
		urlPath, err := writeHashedAsset(spec.embedPath, spec.prefix, spec.ext, assetsDir)
		if err != nil {
			return err
		}
		*spec.dst = urlPath
	}

	base := pageData{
		ThemeScript: template.JS(InlineThemeScript),
		Assets:      assets,
		Version:     opts.Version,
		Year:        now.Year(),
	}

	home := base
	home.Title = "redlamp.me - REDLAMP 95"
	home.Description = "Рабочий стол redlamp.me: Тетрадь LeetCode, визуализаторы алгоритмов и классические игры."
	home.Canonical = "https://redlamp.me/"
	if err := renderPage("templates/home.html", &home, filepath.Join(opts.OutDir, "index.html")); err != nil {
		return err
	}

	notFound := base
	notFound.Title = "Ошибка 404 - REDLAMP 95"
	notFound.Description = "Страница на redlamp.me не найдена."
	if err := renderPage("templates/404.html", &notFound, filepath.Join(opts.OutDir, "404.html")); err != nil {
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

func renderPage(tmplPath string, data *pageData, outPath string) error {
	tmpl, err := template.New(filepath.Base(tmplPath)).ParseFS(embedded, tmplPath, "templates/partials.html")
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
