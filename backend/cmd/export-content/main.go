// Command export-content exports all learning sets, bank problems, Poleno Olympiad tours,
// editorials, topics, glossary, reference solutions, validators, and deterministic tests
// into the unified data-only content/ directory.
package main

import (
	"context"
	_ "embed"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"flag"
	"fmt"
	"html"
	"maps"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"time"
	"unicode/utf16"
	"unicode/utf8"

	"github.com/rustatian/redlamp.me/backend/internal/answers"
	"github.com/rustatian/redlamp.me/backend/internal/bank"
	"github.com/rustatian/redlamp.me/backend/internal/editorials"
	"github.com/rustatian/redlamp.me/backend/internal/poleno"
	"github.com/rustatian/redlamp.me/backend/internal/sets"
	"github.com/rustatian/redlamp.me/backend/internal/sets/content"
)

//go:embed checker_ro26_1a.py
var ro26CheckerPy string

const (
	defaultBankAttribution = "Codeforces, набор open-r1/codeforces (CC BY 4.0)"
	maxTeaserRunes         = 180
)

var (
	reEditorialCode     = regexp.MustCompile(`(?s)<pre class="no-run"><code class="language-python">(.*?)</code></pre>`)
	reExampleHeading    = regexp.MustCompile(`<h3>Пример \d+</h3>`)
	reFirstParagraph    = regexp.MustCompile(`(?s)<p>(.*?)</p>`)
	reNotePrefix        = regexp.MustCompile(`^(?:LeetCode\.|Codeforces(?:,\s*рейтинг\s*\d+)?\.)\s*`)
	reComplexitySummary = regexp.MustCompile(`(?s)<p>(<strong>Время:</strong>.*?)</p>`)
)

// chapterSlugs maps "<set-slug>/<1-based-chapter>" to its immutable chapter slug.
var chapterSlugs = map[string]string{
	"complexity/1":                    "big-o-time-and-memory",
	"complexity/2":                    "core-formulas",
	"permutations-and-combinations/1": "counting-options",
	"permutations-and-combinations/2": "backtracking-subsets-permutations-combinations",
	"permutations-and-combinations/3": "duplicates-and-pruning",
	"permutations-and-combinations/4": "order-and-rank",
	"bitmasks/1":                      "bits-shifts-and-flags",
	"bitmasks/2":                      "single-bits-and-xor",
	"bitmasks/3":                      "sets-and-mask-enumeration",
	"bitmasks/4":                      "meet-in-the-middle-and-xor-basis",
	"two-pointers/1":                  "converging-pointers",
	"two-pointers/2":                  "reader-and-writer",
	"two-pointers/3":                  "two-sequences",
	"two-pointers/4":                  "two-pointers-map",
	"prefix-sums/1":                   "prefix-sum-array",
	"prefix-sums/2":                   "prefix-sum-hash-table",
	"prefix-sums/3":                   "difference-array",
	"prefix-sums/4":                   "prefix-sum-matrix",
	"binary-search/1":                 "sorted-array-search",
	"binary-search/2":                 "lower-upper-bound-bisect",
	"binary-search/3":                 "binary-search-on-answer",
	"binary-search/4":                 "unusual-order-mountain-rotated-matrix",
	"binary-search/5":                 "l1-median-and-convex-functions",
	"sliding-window/1":                "fixed-window",
	"sliding-window/2":                "variable-window",
	"sliding-window/3":                "counting-windows",
	"heaps-and-queues/1":              "queue-and-deque",
	"heaps-and-queues/2":              "binary-heap-priority-and-cost",
	"heaps-and-queues/3":              "sliding-window-monotonic-queue",
	"heaps-and-queues/4":              "heap-and-greedy",
	"heaps-and-queues/5":              "monotonic-deque-prefix-sum-dp-circle",
	"modular-arithmetic/1":            "remainders-and-residue-classes",
	"modular-arithmetic/2":            "binary-exponentiation",
	"modular-arithmetic/3":            "modular-division",
	"modular-arithmetic/4":            "combinations-modulo",
	"greedy/1":                        "greedy-choice-and-exchange",
	"greedy/2":                        "intervals-bounds-and-no-worse-proof",
	"dynamic-programming/1":           "1d-dp-states-and-transitions",
	"dynamic-programming/2":           "dp-with-prefix-sum-and-two-pointers",
	"dynamic-programming/3":           "zero-one-knapsack-and-subset-sums",
	"trees/1":                         "vertices-edges-and-traversal",
	"trees/2":                         "subtrees-children-before-parent",
	"trees/3":                         "subtree-dp",
	"trees/4":                         "paths-diameter-and-center",
	"trees/5":                         "tree-knapsack",
	"range-queries/1":                 "sqrt-decomposition",
	"range-queries/2":                 "iterative-segment-tree",
	"range-queries/3":                 "lazy-propagation",
}

type exportCase struct {
	Input    string `json:"input"`
	Expected string `json:"expected"`
}

type exportTestsFile struct {
	Examples []exportCase `json:"examples"`
	Standard []exportCase `json:"standard"`
	Hidden   []exportCase `json:"hidden"`
}

type problemRecord struct {
	slug            string
	title           string
	sourceKind      string
	sourceURL       string
	sourceNumber    *int64
	sourceAttrib    string
	pools           []string
	difficulty      string
	rating          int
	ratingBand      string
	topics          []string
	teaser          string
	complexityNote  string
	spec            sets.TestSpec
	checker         string
	statementHTML   string
	editorial       editorials.Editorial
	canonicalCode   string
	starterCode     string
	validatorCode   string
	tests           exportTestsFile
	editorialCredit string
}

type exportStats struct {
	Problems int
	Sets     int
	Chapters int
	Cards    int
	Tours    int
}

func main() {
	repoRoot := flag.String("repo", "..", "path to repository root")
	outDir := flag.String("out", "", "path to output content directory (defaults to <repo>/content)")
	pythonBin := flag.String("python", "", "path to Python 3.14 executable")
	flag.Parse()

	absRepo, err := filepath.Abs(*repoRoot)
	if err != nil {
		fatalf("resolve repo root: %v", err)
	}
	targetOut := *outDir
	if targetOut == "" {
		targetOut = filepath.Join(absRepo, "content")
	}
	py, err := resolvePython(*pythonBin)
	if err != nil {
		fatalf("resolve python: %v", err)
	}
	stats, err := runExport(context.Background(), absRepo, targetOut, py)
	if err != nil {
		fatalf("export failed: %v", err)
	}
	fmt.Printf("exported %d problems, %d sets, %d chapters, %d cards, %d tours to %s\n",
		stats.Problems, stats.Sets, stats.Chapters, stats.Cards, stats.Tours, targetOut)
}

func fatalf(format string, args ...any) {
	fmt.Fprintf(os.Stderr, format+"\n", args...)
	os.Exit(1)
}

func resolvePython(explicit string) (string, error) {
	if explicit != "" {
		return explicit, nil
	}
	for _, candidate := range []string{"/opt/homebrew/bin/python3.14", "python3.14", "python3"} {
		if path, err := exec.LookPath(candidate); err == nil {
			return path, nil
		}
	}
	return "", fmt.Errorf("python3.14 or python3 not found in PATH")
}

func runExport(ctx context.Context, repoRoot, outDir, pythonBin string) (exportStats, error) {
	if err := os.MkdirAll(outDir, 0o755); err != nil {
		return exportStats{}, err
	}
	topicsData := buildTopicsData()
	normalizer := newTopicNormalizer(topicsData)
	if err := writeJSONFile(filepath.Join(outDir, "topics.json"), topicsData); err != nil {
		return exportStats{}, err
	}
	glossaryData, err := buildGlossaryData(repoRoot)
	if err != nil {
		return exportStats{}, err
	}
	if err := writeJSONFile(filepath.Join(outDir, "glossary.json"), glossaryData); err != nil {
		return exportStats{}, err
	}

	bankProblems, err := bank.Load()
	if err != nil {
		return exportStats{}, fmt.Errorf("load bank: %w", err)
	}
	tours, err := poleno.Load()
	if err != nil {
		return exportStats{}, fmt.Errorf("load poleno: %w", err)
	}
	allEditorials, err := editorials.Load()
	if err != nil {
		return exportStats{}, fmt.Errorf("load editorials: %w", err)
	}
	validatorsDir := filepath.Join(repoRoot, "backend", "cmd", "export-content", "validators")
	validators, err := loadValidators(validatorsDir)
	if err != nil {
		return exportStats{}, err
	}

	records, err := collectProblems(ctx, pythonBin, normalizer, bankProblems, tours, allEditorials, validators)
	if err != nil {
		return exportStats{}, err
	}
	if err := writeProblems(outDir, records); err != nil {
		return exportStats{}, err
	}
	chaptersCount, cardsCount, err := writeSets(outDir, normalizer)
	if err != nil {
		return exportStats{}, err
	}
	if err := writeTours(outDir, tours); err != nil {
		return exportStats{}, err
	}
	return exportStats{
		Problems: len(records),
		Sets:     len(content.Sets),
		Chapters: chaptersCount,
		Cards:    cardsCount,
		Tours:    len(tours),
	}, nil
}

func collectProblems(
	ctx context.Context,
	pythonBin string,
	normalizer topicNormalizer,
	bankProblems []bank.Problem,
	tours []poleno.Tour,
	allEditorials map[string]editorials.Editorial,
	validators map[string]string,
) ([]problemRecord, error) {
	records := make([]problemRecord, 0, len(allEditorials))
	seen := map[string]bool{}
	callReqs := map[string]callStarterReq{}

	for _, set := range content.Sets {
		for _, task := range set.Tasks() {
			slug := task.Slug()
			if seen[slug] {
				return nil, fmt.Errorf("duplicate problem slug %q", slug)
			}
			seen[slug] = true
			ed, ok := allEditorials[slug]
			if !ok {
				return nil, fmt.Errorf("missing editorial for set task %q", slug)
			}
			canonicalCode, err := extractFinalEditorialPython(slug, ed.HTML)
			if err != nil {
				return nil, err
			}
			valCode, ok := validators[slug]
			if !ok {
				return nil, fmt.Errorf("missing validator for set task %q", slug)
			}
			tests, err := materializeSetTests(slug, task)
			if err != nil {
				return nil, err
			}
			sourceKind := "leetcode"
			if strings.HasPrefix(slug, "cf-") {
				sourceKind = "codeforces"
			}
			rec := problemRecord{
				slug:           slug,
				title:          task.Title,
				sourceKind:     sourceKind,
				sourceURL:      task.URL,
				sourceNumber:   task.Number,
				pools:          []string{"set"},
				difficulty:     task.Difficulty,
				topics:         normalizer.normalizeList(task.Topics, slug),
				teaser:         teaserFromNote(task.Note),
				complexityNote: task.Note,
				spec:           task.Tests.TestSpec,
				statementHTML:  task.Statement,
				editorial:      ed,
				canonicalCode:  canonicalCode,
				validatorCode:  valCode,
				tests:          tests,
			}
			if rec.spec.Mode == "call" {
				callReqs[slug] = callStarterReq{Code: canonicalCode, Method: rec.spec.Method}
			} else {
				rec.starterCode = stdioStarterForStatement(task.Statement)
			}
			records = append(records, rec)
		}
	}

	for _, p := range bankProblems {
		if seen[p.Slug] {
			return nil, fmt.Errorf("duplicate problem slug %q", p.Slug)
		}
		seen[p.Slug] = true
		ed, ok := allEditorials[p.Slug]
		if !ok {
			return nil, fmt.Errorf("missing editorial for bank problem %q", p.Slug)
		}
		canonicalCode, err := extractFinalEditorialPython(p.Slug, ed.HTML)
		if err != nil {
			return nil, err
		}
		sourceKind, sourceURL, sourceAttrib := bankSource(p)
		records = append(records, problemRecord{
			slug:           p.Slug,
			title:          p.Title,
			sourceKind:     sourceKind,
			sourceURL:      sourceURL,
			sourceAttrib:   sourceAttrib,
			pools:          []string{"contest"},
			difficulty:     bank.Difficulty(p.Rating),
			rating:         p.Rating,
			ratingBand:     ratingBandFor(p.Rating),
			topics:         normalizer.normalizeList(p.Topics, p.Slug),
			teaser:         teaserFromStatement(p.Statement),
			complexityNote: complexityNoteFromEditorial(ed.HTML),
			spec:           sets.TestSpec{Mode: "stdio", IgnoreCase: p.IgnoreCase},
			statementHTML:  p.Statement,
			editorial:      ed,
			canonicalCode:  canonicalCode,
			starterCode:    stdioStarterForStatement(p.Statement),
			tests:          buildStdioTests(p.Examples, p.Tests),
		})
	}

	for _, tour := range tours {
		for _, p := range tour.Problems {
			if seen[p.Slug] {
				return nil, fmt.Errorf("duplicate problem slug %q", p.Slug)
			}
			seen[p.Slug] = true
			ed, ok := allEditorials[p.Slug]
			if !ok {
				return nil, fmt.Errorf("missing editorial for poleno problem %q", p.Slug)
			}
			canonicalCode, err := extractFinalEditorialPython(p.Slug, ed.HTML)
			if err != nil {
				return nil, err
			}
			records = append(records, problemRecord{
				slug:           p.Slug,
				title:          p.Title,
				sourceKind:     "olympiad",
				sourceAttrib:   p.Source,
				pools:          []string{"poleno"},
				difficulty:     bank.Difficulty(p.Rating),
				rating:         p.Rating,
				ratingBand:     ratingBandFor(p.Rating),
				topics:         normalizer.normalizeList(p.Topics, p.Slug),
				teaser:         teaserFromStatement(p.Statement),
				complexityNote: complexityNoteFromEditorial(ed.HTML),
				spec:           sets.TestSpec{Mode: "stdio", IgnoreCase: p.IgnoreCase},
				checker:        p.Checker,
				statementHTML:  p.Statement,
				editorial:      ed,
				canonicalCode:  canonicalCode,
				starterCode:    stdioStarterForStatement(p.Statement),
				tests:          buildStdioTests(p.Examples, p.Tests),
			})
		}
	}

	callStarters, err := extractCallStarters(ctx, pythonBin, callReqs)
	if err != nil {
		return nil, err
	}
	for i := range records {
		if records[i].spec.Mode == "call" {
			records[i].starterCode = callStarters[records[i].slug]
		}
	}
	slices.SortFunc(records, func(a, b problemRecord) int {
		return strings.Compare(a.slug, b.slug)
	})
	return records, nil
}

func bankSource(p bank.Problem) (kind, url, attribution string) {
	if strings.HasPrefix(p.Slug, "cf-") {
		attrib := p.Source
		if attrib == "" {
			attrib = defaultBankAttribution
		}
		return "codeforces", sets.URL(p.Slug), attrib
	}
	return "olympiad", "", p.Source
}

func ratingBandFor(rating int) string {
	switch {
	case rating == 800:
		return "easy"
	case rating >= 900 && rating <= 1100:
		return "medium"
	case rating >= 1200 && rating <= 1500:
		return "hard"
	case rating >= 1600 && rating <= 2500:
		return "olympiad"
	default:
		return ""
	}
}

func extractFinalEditorialPython(slug, editorialHTML string) (string, error) {
	matches := reEditorialCode.FindAllStringSubmatch(editorialHTML, -1)
	if len(matches) == 0 {
		return "", fmt.Errorf("editorial %q has no Python solution block", slug)
	}
	return html.UnescapeString(matches[len(matches)-1][1]), nil
}

func materializeSetTests(slug string, task sets.Task) (exportTestsFile, error) {
	if task.Tests == nil {
		return exportTestsFile{}, fmt.Errorf("set task %q has nil Tests", slug)
	}
	ref, ok := content.References[slug]
	if !ok {
		return exportTestsFile{}, fmt.Errorf("missing Go reference for %q", slug)
	}
	gen, ok := content.Generators[slug]
	if !ok {
		return exportTestsFile{}, fmt.Errorf("missing Go generator for %q", slug)
	}

	standard := make([]exportCase, len(task.Tests.Cases))
	for i, tc := range task.Tests.Cases {
		if tc.Expected == nil {
			return exportTestsFile{}, fmt.Errorf("set task %q case %d has nil Expected", slug, i+1)
		}
		standard[i] = exportCase{Input: tc.Input, Expected: *tc.Expected}
	}
	exampleCount := len(reExampleHeading.FindAllString(task.Statement, -1))
	if exampleCount < 1 || exampleCount > len(standard) {
		return exportTestsFile{}, fmt.Errorf("set task %q has %d examples, standard count %d", slug, exampleCount, len(standard))
	}
	examples := slices.Clone(standard[:exampleCount])

	seenInputs := map[string]bool{}
	var hiddenInputs []string
	addUnique := func(inputs []string) {
		for _, in := range inputs {
			if len(hiddenInputs) >= 16 {
				return
			}
			if !seenInputs[in] {
				seenInputs[in] = true
				hiddenInputs = append(hiddenInputs, in)
			}
		}
	}
	addUnique(gen(sets.Mulberry32(1)))
	if len(hiddenInputs) < 10 {
		addUnique(gen(sets.Mulberry32(math.MaxUint32)))
	}
	if len(hiddenInputs) < 10 {
		// Small finite domains such as generate-parentheses (n in 1..8) and n-queens (n in 1..9)
		// have fewer than 10 distinct inputs in the entire constraint domain.
		for seed := uint32(2); seed <= 8 && len(hiddenInputs) < 10; seed++ {
			addUnique(gen(sets.Mulberry32(seed)))
		}
	}
	if len(hiddenInputs) < 8 || len(hiddenInputs) > 16 {
		return exportTestsFile{}, fmt.Errorf("set task %q generated %d unique hidden cases, want 8..16", slug, len(hiddenInputs))
	}

	hidden := make([]exportCase, len(hiddenInputs))
	for i, input := range hiddenInputs {
		ans, err := evaluateReferenceFast(ref, input)
		if err != nil {
			return exportTestsFile{}, fmt.Errorf("set task %q hidden[%d]: %w", slug, i, err)
		}
		hidden[i] = exportCase{Input: input, Expected: ans}
	}
	return exportTestsFile{
		Examples: examples,
		Standard: standard,
		Hidden:   hidden,
	}, nil
}

func evaluateReferenceFast(ref sets.Reference, input string) (answer string, err error) {
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("reference panicked: %v", r)
		}
	}()
	fastest := time.Duration(math.MaxInt64)
	for range 3 {
		if ref.Stdio != nil {
			start := time.Now()
			answer = ref.Stdio(input)
			fastest = min(fastest, time.Since(start))
			continue
		}
		parsed, parseErr := answers.Parse(input)
		if parseErr != nil {
			return "", parseErr
		}
		args, ok := parsed.([]any)
		if !ok || len(args) != ref.Arity {
			return "", fmt.Errorf("call input has %d args, want %d", len(args), ref.Arity)
		}
		start := time.Now()
		repr, reprErr := answers.Repr(ref.Call(args))
		if reprErr != nil {
			return "", reprErr
		}
		answer = repr
		fastest = min(fastest, time.Since(start))
	}
	if fastest >= 100*time.Millisecond {
		return "", fmt.Errorf("fastest run took %v, limit 100ms", fastest)
	}
	if units := len(utf16.Encode([]rune(answer))); units > 1_000_000 {
		return "", fmt.Errorf("answer length %d UTF-16 units exceeds 1,000,000", units)
	}
	return answer, nil
}

func buildStdioTests(examples, hidden []bank.Test) exportTestsFile {
	ex := make([]exportCase, len(examples))
	for i, tc := range examples {
		ex[i] = exportCase{Input: tc.Input, Expected: tc.Output}
	}
	hid := make([]exportCase, len(hidden))
	for i, tc := range hidden {
		hid[i] = exportCase{Input: tc.Input, Expected: tc.Output}
	}
	return exportTestsFile{
		Examples: ex,
		Standard: slices.Clone(ex),
		Hidden:   hid,
	}
}

func teaserFromNote(note string) string {
	clean := reNotePrefix.ReplaceAllString(strings.TrimSpace(note), "")
	return firstSentenceWithin(clean, maxTeaserRunes)
}

func teaserFromStatement(statementHTML string) string {
	raw := statementHTML
	if m := reFirstParagraph.FindStringSubmatch(statementHTML); m != nil {
		raw = m[1]
	}
	return firstSentenceWithin(plainTextFromHTML(raw), maxTeaserRunes)
}

func complexityNoteFromEditorial(editorialHTML string) string {
	matches := reComplexitySummary.FindAllStringSubmatch(editorialHTML, -1)
	if len(matches) == 0 {
		return ""
	}
	return plainTextFromHTML(matches[len(matches)-1][1])
}

func firstSentenceWithin(text string, limit int) string {
	s := strings.Join(strings.Fields(text), " ")
	if s == "" {
		return ""
	}
	// Take the first sentence ending with '.', '!' or '?' followed by space or end.
	runes := []rune(s)
	for i := range len(runes) {
		ch := runes[i]
		if ch == '.' || ch == '!' || ch == '?' {
			if i+1 == len(runes) || runes[i+1] == ' ' {
				cand := string(runes[:i+1])
				if utf8.RuneCountInString(cand) <= limit {
					return cand
				}
				break
			}
		}
	}
	if len(runes) <= limit {
		return s
	}
	cut := limit - 1
	for cut > 40 && runes[cut] != ' ' {
		cut--
	}
	return strings.TrimRight(string(runes[:cut]), " ,;:-") + "…"
}

func writeProblems(outDir string, records []problemRecord) error {
	problemsRoot := filepath.Join(outDir, "problems")
	if err := os.RemoveAll(problemsRoot); err != nil {
		return err
	}
	for _, rec := range records {
		dir := filepath.Join(problemsRoot, rec.slug)
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
		stmtDoc, err := htmlToMarkdown(rec.statementHTML, false)
		if err != nil {
			return fmt.Errorf("convert statement %q: %w", rec.slug, err)
		}
		edDoc, err := htmlToMarkdown(rec.editorial.HTML, true)
		if err != nil {
			return fmt.Errorf("convert editorial %q: %w", rec.slug, err)
		}
		rec.editorialCredit = edDoc.EditorialCredit

		yamlData, err := marshalYAML(buildProblemYAML(rec))
		if err != nil {
			return fmt.Errorf("marshal problem.yaml %q: %w", rec.slug, err)
		}
		if err := os.WriteFile(filepath.Join(dir, "problem.yaml"), yamlData, 0o644); err != nil {
			return err
		}
		if err := os.WriteFile(filepath.Join(dir, "statement.md"), []byte(stmtDoc.Markdown), 0o644); err != nil {
			return err
		}
		if err := os.WriteFile(filepath.Join(dir, "editorial.md"), []byte(edDoc.Markdown), 0o644); err != nil {
			return err
		}
		if err := writeJSONFile(filepath.Join(dir, "figures.json"), convertFigures(rec.editorial.Figures)); err != nil {
			return fmt.Errorf("write figures %q: %w", rec.slug, err)
		}
		refPy := buildReferencePy(rec.spec.Mode, rec.canonicalCode, rec.validatorCode)
		if err := os.WriteFile(filepath.Join(dir, "reference.py"), []byte(refPy), 0o644); err != nil {
			return err
		}
		if err := writeJSONFile(filepath.Join(dir, "tests.json"), rec.tests); err != nil {
			return fmt.Errorf("write tests %q: %w", rec.slug, err)
		}
		if rec.checker == "ro26-1a" {
			if err := os.WriteFile(filepath.Join(dir, "checker.py"), []byte(ro26CheckerPy), 0o644); err != nil {
				return err
			}
		}
	}
	return nil
}

func buildProblemYAML(rec problemRecord) yamlMap {
	var m yamlMap
	m.addStr("slug", rec.slug)
	m.addStr("title", rec.title)

	var src yamlMap
	src.addStr("kind", rec.sourceKind)
	src.addStrNonEmpty("url", rec.sourceURL)
	if rec.sourceNumber != nil {
		src.addInt("number", *rec.sourceNumber)
	}
	src.addStrNonEmpty("attribution", rec.sourceAttrib)
	m.add("source", src)

	m.add("pools", yamlStrSeq(rec.pools))
	m.addStr("difficulty", rec.difficulty)
	if rec.rating != 0 {
		m.addInt("rating", int64(rec.rating))
	}
	m.addStrNonEmpty("ratingBand", rec.ratingBand)
	m.add("topics", yamlStrSeq(rec.topics))
	m.addStr("teaser", rec.teaser)
	m.add("hints", yamlSeq{})
	m.addStrNonEmpty("complexityNote", rec.complexityNote)

	var spec yamlMap
	spec.addStr("mode", rec.spec.Mode)
	if rec.spec.Mode == "call" {
		spec.addStr("method", rec.spec.Method)
		spec.addStrNonEmpty("check", rec.spec.Check)
		spec.addStrNonEmpty("order", rec.spec.Order)
	} else {
		if rec.spec.IgnoreCase {
			spec.addBool("ignoreCase", true)
		}
		spec.addStrNonEmpty("checker", rec.checker)
	}
	m.add("spec", spec)

	m.addBlockStr("starterCode", rec.starterCode)
	m.addStrNonEmpty("editorialCredit", rec.editorialCredit)
	return m
}

func writeSets(outDir string, normalizer topicNormalizer) (chaptersTotal, cardsTotal int, err error) {
	setsRoot := filepath.Join(outDir, "sets")
	if err := os.RemoveAll(setsRoot); err != nil {
		return 0, 0, err
	}
	for setIdx, set := range content.Sets {
		setDir := filepath.Join(setsRoot, set.Slug)
		chapDir := filepath.Join(setDir, "chapters")
		if err := os.MkdirAll(chapDir, 0o755); err != nil {
			return 0, 0, err
		}
		var chaptersSeq yamlSeq
		for chapIdx, ch := range set.Chapters {
			num := chapIdx + 1
			key := fmt.Sprintf("%s/%d", set.Slug, num)
			chapSlug, ok := chapterSlugs[key]
			if !ok {
				return 0, 0, fmt.Errorf("missing immutable chapter slug for %q", key)
			}
			prefix := fmt.Sprintf("%02d", num)
			lessonRel := fmt.Sprintf("chapters/%s-%s.md", prefix, chapSlug)
			figuresRel := fmt.Sprintf("chapters/%s-figures.json", prefix)
			quizRel := fmt.Sprintf("chapters/%s-quiz.yaml", prefix)

			lessonDoc, err := htmlToMarkdown(ch.Lesson, false)
			if err != nil {
				return 0, 0, fmt.Errorf("convert lesson %s: %w", key, err)
			}
			if err := os.WriteFile(filepath.Join(setDir, lessonRel), []byte(lessonDoc.Markdown), 0o644); err != nil {
				return 0, 0, err
			}
			figs := convertFigures(ch.Figures)
			if figs == nil {
				figs = []exportFigure{}
			}
			if err := writeJSONFile(filepath.Join(setDir, figuresRel), figs); err != nil {
				return 0, 0, err
			}
			quizData, err := marshalYAML(buildQuizYAML(ch.Cards, lessonDoc.Exercises))
			if err != nil {
				return 0, 0, fmt.Errorf("marshal quiz %s: %w", key, err)
			}
			if err := os.WriteFile(filepath.Join(setDir, quizRel), quizData, 0o644); err != nil {
				return 0, 0, err
			}

			var chNode yamlMap
			chNode.addInt("number", int64(num))
			chNode.addStr("slug", chapSlug)
			chNode.addStr("title", ch.Title)
			chNode.addStr("summary", ch.Summary)
			chNode.addStr("file", lessonRel)
			chNode.addStr("figures", figuresRel)
			chNode.addStr("quiz", quizRel)

			var prereqs yamlSeq
			for _, pr := range ch.Prerequisites {
				var pNode yamlMap
				pNode.addStr("set", pr.Set)
				pNode.addInt("chapter", pr.Chapter)
				prereqs.items = append(prereqs.items, pNode)
			}
			chNode.add("prerequisites", prereqs)

			taskSlugs := make([]string, len(ch.Tasks))
			for i, t := range ch.Tasks {
				taskSlugs[i] = t.Slug()
			}
			chNode.add("tasks", yamlStrSeq(taskSlugs))

			var links yamlSeq
			for _, link := range ch.Links {
				var lNode yamlMap
				lNode.addStr("title", link.Title)
				lNode.addStr("url", link.URL)
				lNode.addStr("source", link.Source)
				links.items = append(links.items, lNode)
			}
			chNode.add("links", links)

			chaptersSeq.items = append(chaptersSeq.items, chNode)
			chaptersTotal++
			cardsTotal += len(ch.Cards)
		}

		var setNode yamlMap
		setNode.addStr("slug", set.Slug)
		setNode.addInt("order", int64(setIdx+1))
		setNode.addStr("group", set.Group)
		setNode.addStr("title", set.Title)
		setNode.addStr("summary", set.Summary)
		setNode.add("topics", yamlStrSeq(normalizer.normalizeList(set.Topics, "")))
		setNode.add("chapters", chaptersSeq)

		setData, err := marshalYAML(setNode)
		if err != nil {
			return 0, 0, fmt.Errorf("marshal set.yaml %s: %w", set.Slug, err)
		}
		if err := os.WriteFile(filepath.Join(setDir, "set.yaml"), setData, 0o644); err != nil {
			return 0, 0, err
		}
	}
	return chaptersTotal, cardsTotal, nil
}

func buildQuizYAML(cards []sets.Card, exercises []inlineExercise) yamlMap {
	var root yamlMap
	var cardsSeq yamlSeq
	for _, card := range cards {
		var c yamlMap
		c.addStr("id", card.ID)
		c.addStr("type", card.Type)
		c.addStr("prompt", card.Prompt)
		c.addStrNonEmpty("language", card.Language)
		if card.Code != "" {
			c.addBlockStr("code", card.Code)
		}
		if len(card.Options) > 0 {
			c.add("options", yamlStrSeq(card.Options))
		}
		switch ans := card.Answer.(type) {
		case int:
			c.addInt("answer", int64(ans))
		case int64:
			c.addInt("answer", ans)
		case string:
			c.addStr("answer", ans)
		}
		c.addStr("explain", card.Explain)
		if len(card.OptionExplains) > 0 {
			c.add("optionExplains", yamlStrSeq(card.OptionExplains))
		}
		if len(card.CommonMistakes) > 0 {
			var cm yamlMap
			for _, k := range slices.Sorted(maps.Keys(card.CommonMistakes)) {
				cm.addStr(k, card.CommonMistakes[k])
			}
			c.add("commonMistakes", cm)
		}
		c.addStrNonEmpty("wrongHint", card.WrongHint)
		cardsSeq.items = append(cardsSeq.items, c)
	}
	root.add("cards", cardsSeq)

	if len(exercises) > 0 {
		var exSeq yamlSeq
		for _, ex := range exercises {
			var e yamlMap
			e.addStr("id", ex.ID)
			e.addStr("question", ex.Question)
			e.addStr("answer", ex.Answer)
			e.addStr("hint", ex.Hint)
			e.addStr("explanation", ex.Explanation)
			exSeq.items = append(exSeq.items, e)
		}
		root.add("exercises", exSeq)
	}
	return root
}

func writeTours(outDir string, tours []poleno.Tour) error {
	toursRoot := filepath.Join(outDir, "tours")
	if err := os.RemoveAll(toursRoot); err != nil {
		return err
	}
	if err := os.MkdirAll(toursRoot, 0o755); err != nil {
		return err
	}
	for idx, tour := range tours {
		var node yamlMap
		node.addStr("slug", tour.Slug)
		node.addInt("order", int64(idx+1))
		node.addStr("title", tour.Title)
		node.addStr("source", tour.Source)
		var probs yamlSeq
		for _, p := range tour.Problems {
			var item yamlMap
			item.addStr("letter", p.Letter)
			item.addStr("slug", p.Slug)
			probs.items = append(probs.items, item)
		}
		node.add("problems", probs)
		data, err := marshalYAML(node)
		if err != nil {
			return fmt.Errorf("marshal tour %s: %w", tour.Slug, err)
		}
		if err := os.WriteFile(filepath.Join(toursRoot, tour.Slug+".yaml"), data, 0o644); err != nil {
			return err
		}
	}
	return nil
}

func writeJSONFile(path string, value any) error {
	data, err := json.Marshal(
		value,
		json.Deterministic(true),
		jsontext.WithIndent("  "),
		jsontext.EscapeForHTML(false),
	)
	if err != nil {
		return err
	}
	data = append(data, '\n')
	return os.WriteFile(path, data, 0o644)
}
