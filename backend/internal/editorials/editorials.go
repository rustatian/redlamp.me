// Package editorials has the Editorial of each learning set task and each bank problem, by problem slug.
package editorials

import (
	"bytes"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

// Editorial is the solutions of one problem: HTML in the lesson format and its figures in the order of the placeholders.
type Editorial struct {
	HTML    string        `json:"html"`
	Figures []sets.Figure `json:"figures"`
}

//go:embed *.html *.json
var files embed.FS

// Load reads and decodes every embedded Editorial by problem slug.
func Load() (map[string]Editorial, error) {
	return load(files)
}

// Get decodes one embedded Editorial on demand by problem slug.
func Get(slug string) (Editorial, bool, error) {
	return get(files, slug)
}

// Lookup returns one embedded Editorial on demand and logs any unexpected decode failure.
func Lookup(slug string) (Editorial, bool) {
	editorial, ok, err := Get(slug)
	if err != nil {
		slog.Error("editorial load failed", "slug", slug, "err", err)
		return Editorial{}, false
	}
	return editorial, ok
}

func get(fsys fs.FS, slug string) (Editorial, bool, error) {
	if slug == "" || strings.ContainsAny(slug, `/\`) {
		return Editorial{}, false, nil
	}
	htmlPath, jsonPath := slug+".html", slug+".json"
	if !fs.ValidPath(htmlPath) || !fs.ValidPath(jsonPath) {
		return Editorial{}, false, nil
	}
	html, err := fs.ReadFile(fsys, htmlPath)
	if errors.Is(err, fs.ErrNotExist) {
		return Editorial{}, false, nil
	}
	if err != nil {
		return Editorial{}, false, fmt.Errorf("editorial %s: %w", htmlPath, err)
	}
	data, err := fs.ReadFile(fsys, jsonPath)
	if err != nil {
		return Editorial{}, false, fmt.Errorf("editorial %s: %w", htmlPath, err)
	}
	// A typo in a figure field, such as mark for marked, fails decoding.
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	var figures []sets.Figure
	if err := decoder.Decode(&figures); err != nil {
		return Editorial{}, false, fmt.Errorf("editorial %s: %w", jsonPath, err)
	}
	var extra any
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		return Editorial{}, false, fmt.Errorf("editorial %s: trailing data after JSON value", jsonPath)
	}
	return Editorial{HTML: string(html), Figures: figures}, true, nil
}

// load reads each <slug>.html with its figures in <slug>.json.
func load(fsys fs.FS) (map[string]Editorial, error) {
	jsons, err := fs.Glob(fsys, "*.json")
	if err != nil {
		return nil, err
	}
	for _, name := range jsons {
		if _, err := fs.Stat(fsys, strings.TrimSuffix(name, ".json")+".html"); err != nil {
			return nil, fmt.Errorf("editorial %s: %w", name, err)
		}
	}
	htmls, err := fs.Glob(fsys, "*.html")
	if err != nil {
		return nil, err
	}
	all := make(map[string]Editorial, len(htmls))
	for _, name := range htmls {
		slug := strings.TrimSuffix(name, ".html")
		editorial, _, err := get(fsys, slug)
		if err != nil {
			return nil, err
		}
		all[slug] = editorial
	}
	return all, nil
}
