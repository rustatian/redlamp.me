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
	entries, err := os.ReadDir(validatorsDir)
	if err != nil {
		return nil, fmt.Errorf("read validators dir %s: %w", validatorsDir, err)
	}
	var files []string
	for _, entry := range entries {
		if !entry.IsDir() && strings.HasSuffix(entry.Name(), ".py") {
			files = append(files, entry.Name())
		}
	}
	slices.Sort(files)

	validators := map[string]string{}
	for _, name := range files {
		raw, err := os.ReadFile(filepath.Join(validatorsDir, name))
		if err != nil {
			return nil, fmt.Errorf("read validator file %s: %w", name, err)
		}
		if err := parseValidatorFile(name, string(raw), validators); err != nil {
			return nil, err
		}
	}
	return validators, nil
}

func parseValidatorFile(name, src string, dst map[string]string) error {
	var currentSlug string
	var buf []string
	flush := func() error {
		if currentSlug == "" {
			return nil
		}
		body := strings.TrimSpace(strings.Join(buf, "\n"))
		if body == "" {
			return fmt.Errorf("%s: empty validator for slug %q", name, currentSlug)
		}
		if !strings.Contains(body, "def validate(raw_input: str) -> None:") {
			return fmt.Errorf("%s: validator %q missing validate function signature", name, currentSlug)
		}
		if _, dup := dst[currentSlug]; dup {
			return fmt.Errorf("%s: duplicate validator for slug %q", name, currentSlug)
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

// buildReferencePy composes reference.py from the canonical editorial solution and optional set validator.
func buildReferencePy(mode, solutionCode, validatorCode string) string {
	sol := strings.TrimSpace(solutionCode)
	val := strings.TrimSpace(validatorCode)
	if val == "" {
		return sol + "\n"
	}
	if mode == "call" {
		return sol + "\n\n\n" + val + "\n"
	}
	// Wrap stdio solution body in __main__ so importing reference.py to call validate() never reads stdin.
	var wrapped strings.Builder
	wrapped.WriteString(val)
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
