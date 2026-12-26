package main

import (
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
)

const slugMarkerPrefix = "# === SLUG: "
const slugMarkerSuffix = " ==="

// loadValidators reads all *.py files under validatorsDir and parses "# === SLUG: <slug> ===" sections.
func loadValidators(validatorsDir string) (map[string]string, error) {
	return loadSlugPythonSections(validatorsDir, "def validate(raw_input: str) -> None:")
}

// loadGenerators reads all *.py files under generatorsDir and parses "# === SLUG: <slug> ===" sections.
func loadGenerators(generatorsDir string) (map[string]string, error) {
	return loadSlugPythonSections(generatorsDir, "def generate_hidden(seed: int) -> list[str]:")
}

func loadSlugPythonSections(dir, requiredSignature string) (map[string]string, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, fmt.Errorf("read dir %s: %w", dir, err)
	}
	var files []string
	for _, entry := range entries {
		if !entry.IsDir() && strings.HasSuffix(entry.Name(), ".py") {
			files = append(files, entry.Name())
		}
	}
	slices.Sort(files)

	sections := map[string]string{}
	for _, name := range files {
		raw, err := os.ReadFile(filepath.Join(dir, name))
		if err != nil {
			return nil, fmt.Errorf("read section file %s: %w", name, err)
		}
		if err := parseSectionFile(name, string(raw), requiredSignature, sections); err != nil {
			return nil, err
		}
	}
	return sections, nil
}

func parseSectionFile(name, src, requiredSignature string, dst map[string]string) error {
	var currentSlug string
	var buf []string
	flush := func() error {
		if currentSlug == "" {
			return nil
		}
		body := strings.TrimSpace(strings.Join(buf, "\n"))
		if body == "" {
			return fmt.Errorf("%s: empty section for slug %q", name, currentSlug)
		}
		if !strings.Contains(body, requiredSignature) {
			return fmt.Errorf("%s: section %q missing required signature", name, currentSlug)
		}
		if _, dup := dst[currentSlug]; dup {
			return fmt.Errorf("%s: duplicate section for slug %q", name, currentSlug)
		}
		dst[currentSlug] = body
		return nil
	}

	for line := range strings.SplitSeq(src, "\n") {
		trimmed := strings.TrimSpace(line)
		if rest, ok := strings.CutPrefix(trimmed, slugMarkerPrefix); ok {
			if slug, ok2 := strings.CutSuffix(rest, slugMarkerSuffix); ok2 {
				if err := flush(); err != nil {
					return err
				}
				currentSlug = strings.TrimSpace(slug)
				buf = nil
				continue
			}
		}
		if currentSlug != "" {
			buf = append(buf, line)
		}
	}
	return flush()
}

// buildReferencePy composes reference.py from the canonical editorial solution and optional set hooks.
func buildReferencePy(mode, solutionCode, validatorCode, generatorCode string) string {
	sol := strings.TrimSpace(solutionCode)
	val := strings.TrimSpace(validatorCode)
	gen := strings.TrimSpace(generatorCode)
	var hooks []string
	if val != "" {
		hooks = append(hooks, val)
	}
	if gen != "" {
		hooks = append(hooks, gen)
	}
	if len(hooks) == 0 {
		return sol + "\n"
	}
	hookBlock := strings.Join(hooks, "\n\n\n")
	if mode == "call" {
		return sol + "\n\n\n" + hookBlock + "\n"
	}
	// Wrap stdio solution body in __main__ so importing reference.py for validate()/generate_hidden() never reads stdin.
	var wrapped strings.Builder
	wrapped.WriteString(hookBlock)
	wrapped.WriteString("\n\n\nif __name__ == \"__main__\":\n")
	for line := range strings.SplitSeq(sol, "\n") {
		if strings.TrimSpace(line) == "" {
			wrapped.WriteByte('\n')
			continue
		}
		wrapped.WriteString("    ")
		wrapped.WriteString(line)
		wrapped.WriteByte('\n')
	}
	return wrapped.String()
}
