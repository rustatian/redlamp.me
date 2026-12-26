package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

type glossaryEntry struct {
	ID      string `json:"id"`
	Pattern string `json:"pattern"`
	Flags   string `json:"flags"`
	Tip     string `json:"tip"`
}

type glossaryFile struct {
	Entries       []glossaryEntry `json:"entries"`
	AuditPatterns []string        `json:"auditPatterns"`
}

// buildGlossaryData extracts ordered glossary entries from shared/glossary.ts
// and the hardWord audit pattern from web/glossary.test.ts.
func buildGlossaryData(repoRoot string) (glossaryFile, error) {
	glossaryBytes, err := os.ReadFile(filepath.Join(repoRoot, "shared", "glossary.ts"))
	if err != nil {
		return glossaryFile{}, fmt.Errorf("read shared/glossary.ts: %w", err)
	}
	entries, err := parseGlossaryTS(string(glossaryBytes))
	if err != nil {
		return glossaryFile{}, err
	}
	testBytes, err := os.ReadFile(filepath.Join(repoRoot, "web", "glossary.test.ts"))
	if err != nil {
		return glossaryFile{}, fmt.Errorf("read web/glossary.test.ts: %w", err)
	}
	auditPattern, err := parseAuditPattern(string(testBytes))
	if err != nil {
		return glossaryFile{}, err
	}
	return glossaryFile{
		Entries:       entries,
		AuditPatterns: []string{auditPattern},
	}, nil
}

func parseGlossaryTS(src string) ([]glossaryEntry, error) {
	_, body, found := strings.Cut(src, "export const glossary:")
	if !found {
		return nil, fmt.Errorf("shared/glossary.ts: missing export const glossary")
	}
	_, body, found = strings.Cut(body, "= [")
	if !found {
		return nil, fmt.Errorf("shared/glossary.ts: missing array opening")
	}
	body, _, found = strings.Cut(body, "\n];")
	if !found {
		return nil, fmt.Errorf("shared/glossary.ts: missing array closing")
	}

	var entries []glossaryEntry
	usedIDs := map[string]int{}
	for line := range strings.SplitSeq(body, "\n") {
		trimmed := strings.TrimSpace(line)
		if !strings.HasPrefix(trimmed, "{ pattern: /") {
			continue
		}
		rest, _ := strings.CutPrefix(trimmed, "{ pattern: /")
		pattern, afterRegex, err := scanJSRegexLiteral(rest)
		if err != nil {
			return nil, fmt.Errorf("glossary line %q: %w", trimmed, err)
		}
		flagsEnd := 0
		for flagsEnd < len(afterRegex) && afterRegex[flagsEnd] >= 'a' && afterRegex[flagsEnd] <= 'z' {
			flagsEnd++
		}
		flags := afterRegex[:flagsEnd]
		afterFlags := strings.TrimSpace(afterRegex[flagsEnd:])
		tipPart, ok := strings.CutPrefix(afterFlags, ", tip:")
		if !ok {
			return nil, fmt.Errorf("glossary line missing tip: %q", trimmed)
		}
		tip, err := scanJSStringLiteral(strings.TrimSpace(tipPart))
		if err != nil {
			return nil, fmt.Errorf("glossary line tip %q: %w", trimmed, err)
		}
		id := makeGlossaryID(pattern, usedIDs)
		entries = append(entries, glossaryEntry{
			ID:      id,
			Pattern: pattern,
			Flags:   flags,
			Tip:     tip,
		})
	}
	if len(entries) == 0 {
		return nil, fmt.Errorf("shared/glossary.ts: parsed 0 glossary entries")
	}
	return entries, nil
}

func parseAuditPattern(src string) (string, error) {
	_, rest, found := strings.Cut(src, "const hardWord = /")
	if !found {
		return "", fmt.Errorf("web/glossary.test.ts: missing const hardWord")
	}
	pattern, _, err := scanJSRegexLiteral(rest)
	if err != nil {
		return "", fmt.Errorf("web/glossary.test.ts: %w", err)
	}
	return pattern, nil
}

// scanJSRegexLiteral scans characters until an unescaped '/' outside a character class [...].
func scanJSRegexLiteral(s string) (string, string, error) {
	inClass := false
	escaped := false
	for i := range len(s) {
		ch := s[i]
		if escaped {
			escaped = false
			continue
		}
		if ch == '\\' {
			escaped = true
			continue
		}
		if ch == '[' {
			inClass = true
			continue
		}
		if ch == ']' {
			inClass = false
			continue
		}
		if ch == '/' && !inClass {
			return s[:i], s[i+1:], nil
		}
	}
	return "", "", fmt.Errorf("unterminated regex literal")
}

func scanJSStringLiteral(s string) (string, error) {
	if len(s) < 2 || (s[0] != '\'' && s[0] != '"') {
		return "", fmt.Errorf("expected quoted string literal")
	}
	quote := s[0]
	var out strings.Builder
	escaped := false
	for i := 1; i < len(s); i++ {
		ch := s[i]
		if escaped {
			switch ch {
			case 'n':
				out.WriteByte('\n')
			case 'r':
				out.WriteByte('\r')
			case 't':
				out.WriteByte('\t')
			case '\\', '\'', '"':
				out.WriteByte(ch)
			default:
				out.WriteByte('\\')
				out.WriteByte(ch)
			}
			escaped = false
			continue
		}
		if ch == '\\' {
			escaped = true
			continue
		}
		if ch == quote {
			return out.String(), nil
		}
		out.WriteByte(ch)
	}
	return "", fmt.Errorf("unterminated string literal")
}

var cyrillicTranslit = map[rune]string{
	'а': "a", 'б': "b", 'в': "v", 'г': "g", 'д': "d", 'е': "e", 'ё': "e",
	'ж': "zh", 'з': "z", 'и': "i", 'й': "y", 'к': "k", 'л': "l", 'м': "m",
	'н': "n", 'о': "o", 'п': "p", 'р': "r", 'с': "s", 'т': "t", 'у': "u",
	'ф': "f", 'х': "h", 'ц': "ts", 'ч': "ch", 'ш': "sh", 'щ': "sch", 'ъ': "",
	'ы': "y", 'ь': "", 'э': "e", 'ю': "yu", 'я': "ya",
}

func makeGlossaryID(pattern string, used map[string]int) string {
	// Strip regex lookarounds, escapes, character classes, and quantifiers to form a clean slug.
	cleaned := pattern
	for _, drop := range []string{
		`(?<!\p{L})`, `(?!\p{L})`, `(?<![\p{L}\p{N}_.])`, `(?![\p{L}\p{N}_(]|\.\p{L})`,
		`(?![\p{L}\p{N}_]|\.\p{L})`, `(?<!\d)`, `(?!\d)`, `\p{L}*`, `\p{L}+`, `\s+`, `(?:`,
	} {
		cleaned = strings.ReplaceAll(cleaned, drop, " ")
	}
	if strings.HasPrefix(strings.TrimSpace(cleaned), `O\(`) {
		cleaned = "big-o"
	}
	var out strings.Builder
	prevDash := true
	for _, r := range strings.ToLower(cleaned) {
		switch {
		case r >= 'a' && r <= 'z' || r >= '0' && r <= '9':
			out.WriteRune(r)
			prevDash = false
		case cyrillicTranslit[r] != "":
			out.WriteString(cyrillicTranslit[r])
			prevDash = false
		case !prevDash:
			out.WriteByte('-')
			prevDash = true
		}
		if out.Len() >= 40 {
			break
		}
	}
	base := strings.Trim(out.String(), "-")
	if base == "" {
		base = "term"
	}
	count := used[base] + 1
	used[base] = count
	if count == 1 {
		return base
	}
	return base + "-" + strconv.Itoa(count)
}
