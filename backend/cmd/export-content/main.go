// Command export-content exports all learning sets, bank problems, Poleno Olympiad tours,
// editorials, topics, reference solutions, starters, validators, and deterministic tests
// into the unified data-only content/ directory as standard JSON, Markdown, and Python files.
package main

import (
	"context"
	_ "embed"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"flag"
	"fmt"
	"maps"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"
	"unicode/utf8"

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

type exportSource struct {
	Kind        string `json:"kind"`
	URL         string `json:"url,omitempty"`
	Number      *int64 `json:"number,omitzero"`
	Attribution string `json:"attribution,omitempty"`
}

type exportComplexity struct {
	Time   string `json:"time"`
	Memory string `json:"memory"`
}

type exportSpec struct {
	Mode       string `json:"mode"`
	Method     string `json:"method,omitempty"`
	Check      string `json:"check,omitempty"`
	Order      string `json:"order,omitempty"`
	IgnoreCase bool   `json:"ignoreCase,omitzero"`
	Checker    string `json:"checker,omitempty"`
}

type exportProblem struct {
	Slug            string            `json:"slug"`
	Title           string            `json:"title"`
	Source          exportSource      `json:"source"`
	Pools           []string          `json:"pools"`
	Difficulty      string            `json:"difficulty"`
	Rating          int               `json:"rating,omitzero"`
	RatingBand      string            `json:"ratingBand,omitempty"`
	Topics          []string          `json:"topics"`
	Teaser          string            `json:"teaser"`
	Hints           []string          `json:"hints"`
	Complexity      *exportComplexity `json:"complexity,omitzero"`
	ComplexityNote  string            `json:"complexityNote,omitempty"`
	Spec            exportSpec        `json:"spec"`
	EditorialCredit string            `json:"editorialCredit,omitempty"`
}

type exportPrerequisite struct {
	Set     string `json:"set"`
	Chapter int64  `json:"chapter"`
}

type exportLink struct {
	Title  string `json:"title"`
	URL    string `json:"url"`
	Source string `json:"source"`
}

type exportChapter struct {
	Number        int                  `json:"number"`
	Slug          string               `json:"slug"`
	Title         string               `json:"title"`
	Summary       string               `json:"summary"`
	File          string               `json:"file"`
	Figures       string               `json:"figures"`
	Quiz          string               `json:"quiz"`
	Prerequisites []exportPrerequisite `json:"prerequisites"`
	Tasks         []string             `json:"tasks"`
	Links         []exportLink         `json:"links"`
}

type exportSet struct {
	Slug     string          `json:"slug"`
	Order    int             `json:"order"`
	Group    string          `json:"group"`
	Title    string          `json:"title"`
	Summary  string          `json:"summary"`
	Topics   []string        `json:"topics"`
	Chapters []exportChapter `json:"chapters"`
}

type exportQuizCard struct {
	ID             string            `json:"id"`
	Type           string            `json:"type"`
	Prompt         string            `json:"prompt"`
	Language       string            `json:"language,omitempty"`
	Code           string            `json:"code,omitempty"`
	Options        []string          `json:"options,omitempty"`
	Answer         any               `json:"answer"`
	Explain        string            `json:"explain"`
	OptionExplains []string          `json:"optionExplains,omitempty"`
	CommonMistakes map[string]string `json:"commonMistakes,omitempty"`
	WrongHint      string            `json:"wrongHint,omitempty"`
}

type exportQuizFile struct {
	Cards     []exportQuizCard `json:"cards"`
	Exercises []inlineExercise `json:"exercises,omitempty"`
}

type exportTourProblem struct {
	Letter string `json:"letter"`
	Slug   string `json:"slug"`
}

type exportTour struct {
	Slug     string              `json:"slug"`
	Order    int                 `json:"order"`
	Title    string              `json:"title"`
	Source   string              `json:"source"`
	Problems []exportTourProblem `json:"problems"`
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
	complexity      *exportComplexity
	complexityNote  string
	spec            sets.TestSpec
	checker         string
	statementHTML   string
	editorial       editorials.Editorial
	canonicalCode   string
	starterCode     string
	validatorCode   string
	generatorCode   string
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
	generatorsDir := filepath.Join(repoRoot, "backend", "cmd", "export-content", "generators")
	generators, err := loadGenerators(generatorsDir)
	if err != nil {
		return exportStats{}, err
	}

	records, err := collectProblems(ctx, pythonBin, normalizer, bankProblems, tours, allEditorials, validators, generators)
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
	generators map[string]string,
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
			genCode, ok := generators[slug]
			if !ok {
				return nil, fmt.Errorf("missing generator for set task %q", slug)
			}
			tests, err := buildSetTests(slug, task)
			if err != nil {
				return nil, err
			}
			sourceKind := "leetcode"
			if strings.HasPrefix(slug, "cf-") {
				sourceKind = "codeforces"
			}
			_, structuredComplexity := complexityFromEditorial(ed.HTML)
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
				complexity:     structuredComplexity,
				complexityNote: task.Note,
				spec:           task.Tests.TestSpec,
				statementHTML:  task.Statement,
				editorial:      ed,
				canonicalCode:  canonicalCode,
				validatorCode:  valCode,
				generatorCode:  genCode,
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
		compNote, structuredComplexity := complexityFromEditorial(ed.HTML)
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
			complexity:     structuredComplexity,
			complexityNote: compNote,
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
			compNote, structuredComplexity := complexityFromEditorial(ed.HTML)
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
				complexity:     structuredComplexity,
				complexityNote: compNote,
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

func buildSetTests(slug string, task sets.Task) (exportTestsFile, error) {
	if task.Tests == nil {
		return exportTestsFile{}, fmt.Errorf("set task %q has nil Tests", slug)
	}
	standard := make([]exportCase, len(task.Tests.Cases))
	for i, tc := range task.Tests.Cases {
		if tc.Expected == nil {
			return exportTestsFile{}, fmt.Errorf("set task %q case %d has nil Expected", slug, i+1)
		}
		standard[i] = exportCase{Input: tc.Input, Expected: *tc.Expected}
	}
	exampleCount := countExampleHeadings(task.Statement)
	if exampleCount < 1 || exampleCount > len(standard) {
		return exportTestsFile{}, fmt.Errorf("set task %q has %d examples, standard count %d", slug, exampleCount, len(standard))
	}
	examples := slices.Clone(standard[:exampleCount])
	// Set hidden stress tests are generated dynamically by reference.py generate_hidden(seed)
	// to preserve full max-constraint coverage without committing 260+ MB of random arrays.
	return exportTestsFile{
		Examples: examples,
		Standard: standard,
		Hidden:   []exportCase{},
	}, nil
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

func stripNoteSourcePrefix(note string) string {
	s := strings.TrimSpace(note)
	if rest, ok := strings.CutPrefix(s, "LeetCode."); ok {
		return strings.TrimSpace(rest)
	}
	if rest, ok := strings.CutPrefix(s, "Codeforces."); ok {
		return strings.TrimSpace(rest)
	}
	if rest, ok := strings.CutPrefix(s, "Codeforces,"); ok {
		rest = strings.TrimSpace(rest)
		if afterLabel, okLabel := strings.CutPrefix(rest, "рейтинг"); okLabel {
			afterLabel = strings.TrimSpace(afterLabel)
			if digits, afterDot, okDot := strings.Cut(afterLabel, "."); okDot && isAllASCIIDigits(digits) {
				return strings.TrimSpace(afterDot)
			}
		}
	}
	return s
}

func teaserFromNote(note string) string {
	return firstSentenceWithin(stripNoteSourcePrefix(note), maxTeaserRunes)
}

func teaserFromStatement(statementHTML string) string {
	return firstSentenceWithin(firstParagraphPlainText(statementHTML), maxTeaserRunes)
}

func firstSentenceWithin(text string, limit int) string {
	s := strings.Join(strings.Fields(text), " ")
	if s == "" {
		return ""
	}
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

		if err := writeJSONFile(filepath.Join(dir, "problem.json"), buildExportProblem(rec)); err != nil {
			return fmt.Errorf("write problem.json %q: %w", rec.slug, err)
		}
		if err := os.WriteFile(filepath.Join(dir, "starter.py"), []byte(rec.starterCode), 0o644); err != nil {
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
		refPy := buildReferencePy(rec.spec.Mode, rec.canonicalCode, rec.validatorCode, rec.generatorCode)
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

func buildExportProblem(rec problemRecord) exportProblem {
	spec := exportSpec{Mode: rec.spec.Mode}
	if rec.spec.Mode == "call" {
		spec.Method = rec.spec.Method
		spec.Check = rec.spec.Check
		spec.Order = rec.spec.Order
	} else {
		spec.IgnoreCase = rec.spec.IgnoreCase
		spec.Checker = rec.checker
	}
	return exportProblem{
		Slug:  rec.slug,
		Title: rec.title,
		Source: exportSource{
			Kind:        rec.sourceKind,
			URL:         rec.sourceURL,
			Number:      rec.sourceNumber,
			Attribution: rec.sourceAttrib,
		},
		Pools:           rec.pools,
		Difficulty:      rec.difficulty,
		Rating:          rec.rating,
		RatingBand:      rec.ratingBand,
		Topics:          rec.topics,
		Teaser:          rec.teaser,
		Hints:           []string{},
		Complexity:      rec.complexity,
		ComplexityNote:  rec.complexityNote,
		Spec:            spec,
		EditorialCredit: rec.editorialCredit,
	}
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
		chapters := make([]exportChapter, 0, len(set.Chapters))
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
			quizRel := fmt.Sprintf("chapters/%s-quiz.json", prefix)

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
			if err := writeJSONFile(filepath.Join(setDir, quizRel), buildQuizFile(ch.Cards, lessonDoc.Exercises)); err != nil {
				return 0, 0, fmt.Errorf("write quiz %s: %w", key, err)
			}

			prereqs := make([]exportPrerequisite, len(ch.Prerequisites))
			for i, pr := range ch.Prerequisites {
				prereqs[i] = exportPrerequisite{Set: pr.Set, Chapter: pr.Chapter}
			}
			taskSlugs := make([]string, len(ch.Tasks))
			for i, t := range ch.Tasks {
				taskSlugs[i] = t.Slug()
			}
			links := make([]exportLink, len(ch.Links))
			for i, link := range ch.Links {
				links[i] = exportLink{Title: link.Title, URL: link.URL, Source: link.Source}
			}

			chapters = append(chapters, exportChapter{
				Number:        num,
				Slug:          chapSlug,
				Title:         ch.Title,
				Summary:       ch.Summary,
				File:          lessonRel,
				Figures:       figuresRel,
				Quiz:          quizRel,
				Prerequisites: prereqs,
				Tasks:         taskSlugs,
				Links:         links,
			})
			chaptersTotal++
			cardsTotal += len(ch.Cards)
		}

		setObj := exportSet{
			Slug:     set.Slug,
			Order:    setIdx + 1,
			Group:    set.Group,
			Title:    set.Title,
			Summary:  set.Summary,
			Topics:   normalizer.normalizeList(set.Topics, ""),
			Chapters: chapters,
		}
		if err := writeJSONFile(filepath.Join(setDir, "set.json"), setObj); err != nil {
			return 0, 0, fmt.Errorf("write set.json %s: %w", set.Slug, err)
		}
	}
	return chaptersTotal, cardsTotal, nil
}

func buildQuizFile(cards []sets.Card, exercises []inlineExercise) exportQuizFile {
	outCards := make([]exportQuizCard, len(cards))
	for i, card := range cards {
		var cm map[string]string
		if len(card.CommonMistakes) > 0 {
			cm = make(map[string]string, len(card.CommonMistakes))
			for _, k := range slices.Sorted(maps.Keys(card.CommonMistakes)) {
				cm[k] = card.CommonMistakes[k]
			}
		}
		outCards[i] = exportQuizCard{
			ID:             card.ID,
			Type:           card.Type,
			Prompt:         card.Prompt,
			Language:       card.Language,
			Code:           card.Code,
			Options:        card.Options,
			Answer:         card.Answer,
			Explain:        card.Explain,
			OptionExplains: card.OptionExplains,
			CommonMistakes: cm,
			WrongHint:      card.WrongHint,
		}
	}
	return exportQuizFile{
		Cards:     outCards,
		Exercises: exercises,
	}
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
		probs := make([]exportTourProblem, len(tour.Problems))
		for i, p := range tour.Problems {
			probs[i] = exportTourProblem{Letter: p.Letter, Slug: p.Slug}
		}
		item := exportTour{
			Slug:     tour.Slug,
			Order:    idx + 1,
			Title:    tour.Title,
			Source:   tour.Source,
			Problems: probs,
		}
		if err := writeJSONFile(filepath.Join(toursRoot, tour.Slug+".json"), item); err != nil {
			return fmt.Errorf("write tour %s: %w", tour.Slug, err)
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
