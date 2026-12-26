package main

import (
	"bytes"
	"encoding/json/v2"
	"math"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

func TestHTMLToMarkdown(t *testing.T) {
	tests := []struct {
		name          string
		input         string
		extractCredit bool
		wantMD        string
		wantCredit    string
		wantExercises int
	}{
		{
			name:   "lead paragraph and headed section with remark-directive figure",
			input:  `<p class="lead">Введение в <code>O(n)</code>.</p><h2 id="s1">1. Шаг</h2><figure data-figure="fig-1"></figure>`,
			wantMD: ":::lead\nВведение в `O(n)`.\n:::\n\n## 1. Шаг {#s1}\n\n::figure{id=\"fig-1\"}\n",
		},
		{
			name:   "code with nested sup stays inline HTML while simple code uses backticks",
			input:  `<p>Дано <code>n</code> и <code>1 ≤ n ≤ 10<sup>9</sup></code>.</p>`,
			wantMD: "Дано `n` и <code>1 ≤ n ≤ 10<sup>9</sup></code>.\n",
		},
		{
			name:          "editorial credit extracted from trailing small paragraph",
			input:         `<h3>Решение</h3><pre class="no-run"><code class="language-python">print(1 &lt; 2)</code></pre><p class="small">Разбор основан на разборе задачи с Codeforces из набора open-r1/codeforces (CC BY 4.0).</p>`,
			extractCredit: true,
			wantMD:        "### Решение\n\n```python no-run\nprint(1 < 2)\n```\n",
			wantCredit:    "Разбор основан на разборе задачи с Codeforces из набора open-r1/codeforces (CC BY 4.0).",
		},
		{
			name:          "exercise div migrated to leaf directive and structured exercise",
			input:         `<div class="rule" data-exercise="ex1" data-question="Q &lt; 1?" data-answer="7" data-hint="H" data-explanation="E"></div>`,
			wantMD:        "::exercise{id=\"ex1\"}\n",
			wantExercises: 1,
		},
		{
			name:   "nested list inside list item",
			input:  `<ul><li><strong>Случай:</strong><ul><li>подпункт <code>x</code></li></ul></li></ul>`,
			wantMD: "- **Случай:**\n  - подпункт `x`\n",
		},
		{
			name:   "ordered list with start attribute",
			input:  `<ol start="2"><li>второй</li><li>третий</li></ol>`,
			wantMD: "2. второй\n3. третий\n",
		},
		{
			name:   "rule div with direct inline content",
			input:  `<div class="rule"><strong>Правило:</strong> берём <code>s[p]</code>.</div>`,
			wantMD: ":::rule\n**Правило:** берём `s[p]`.\n:::\n",
		},
		{
			name:   "math angle entities convert to latex commands without creating HTML tags",
			input:  `<p>Сумма \(\sum_{h_i &lt; H} (H - h_i) + \sum_{h_i &gt; H} (h_i - H)\).</p>`,
			wantMD: "Сумма \\(\\sum_{h_i \\lt H} (H - h_i) + \\sum_{h_i \\gt H} (h_i - H)\\).\n",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := htmlToMarkdown(tt.input, tt.extractCredit)
			if err != nil {
				t.Fatalf("htmlToMarkdown() error = %v", err)
			}
			if got.Markdown != tt.wantMD {
				t.Errorf("Markdown =\n%q\nwant:\n%q", got.Markdown, tt.wantMD)
			}
			if got.EditorialCredit != tt.wantCredit {
				t.Errorf("EditorialCredit = %q, want %q", got.EditorialCredit, tt.wantCredit)
			}
			if len(got.Exercises) != tt.wantExercises {
				t.Errorf("len(Exercises) = %d, want %d", len(got.Exercises), tt.wantExercises)
			}
		})
	}
}

func TestHTMLToMarkdownErrors(t *testing.T) {
	tests := []struct {
		name    string
		input   string
		wantErr string
	}{
		{
			name:    "figure without data-figure attribute",
			input:   `<figure></figure>`,
			wantErr: "data-figure",
		},
		{
			name:    "unexpected div class",
			input:   `<div class="banner"><p>hi</p></div>`,
			wantErr: "unexpected div",
		},
		{
			name:    "invalid ol start attribute",
			input:   `<ol start="abc"><li>one</li></ol>`,
			wantErr: "invalid ol start",
		},
		{
			name:    "details missing summary",
			input:   `<details><p>body only</p></details>`,
			wantErr: "summary",
		},
		{
			name:    "non-li child inside ul",
			input:   `<ul><p>bad</p></ul>`,
			wantErr: "expected <li>",
		},
		{
			name:    "unexpected top-level section tag",
			input:   `<section><p>hello</p></section>`,
			wantErr: "unexpected top-level tag",
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := htmlToMarkdown(tt.input, false)
			if err == nil {
				t.Fatalf("htmlToMarkdown(%q) expected error containing %q, got nil", tt.input, tt.wantErr)
			}
			if !strings.Contains(err.Error(), tt.wantErr) {
				t.Errorf("error = %q, want substring %q", err.Error(), tt.wantErr)
			}
		})
	}
}

func TestDOMExtractionHelpers(t *testing.T) {
	edHTML := `<h3>Идея</h3><p>Текст</p><pre class="no-run"><code class="language-python">print(1 &lt; 2)</code></pre><p><strong>Время:</strong> O(n<sup>2</sup>) при \(n \le 10^3\). <strong>Дополнительная память:</strong> O(1).</p>`
	code, err := extractFinalEditorialPython("demo", edHTML)
	if err != nil {
		t.Fatalf("extractFinalEditorialPython() error = %v", err)
	}
	if code != "print(1 < 2)" {
		t.Errorf("code = %q, want %q", code, "print(1 < 2)")
	}
	note, comp := complexityFromEditorial(edHTML)
	wantNote := `Время: O(n^2) при \(n \le 10^3\). Дополнительная память: O(1).`
	if note != wantNote {
		t.Errorf("complexityNote = %q, want %q", note, wantNote)
	}
	if comp == nil || comp.Time != `O(n^2) при \(n \le 10^3\)` || comp.Memory != "O(1)" {
		t.Errorf("complexity = %+v", comp)
	}

	complexityCases := []struct {
		name     string
		html     string
		wantTime string
		wantMem  string
	}{
		{
			name:     "separate paragraphs",
			html:     `<p><strong>Время:</strong> <code>O(m + k log<sub>2</sub> M)</code>.</p><p><strong>Дополнительная память:</strong> <code>O(k)</code>.</p>`,
			wantTime: "O(m + k log_2 M)",
			wantMem:  "O(k)",
		},
		{
			name:     "mid paragraph labels",
			html:     `<p>Итог для \(n \le 10^5\). <strong>Время:</strong> O(n) при <code>10<sup>5</sup></code>. <strong>Дополнительная память:</strong> O(1) сверх входа.</p>`,
			wantTime: "O(n) при 10^5",
			wantMem:  "O(1) сверх входа",
		},
		{
			name:     "list items",
			html:     `<ul><li><strong>Время:</strong> <code>O(2<sup>n - 1</sup>)</code>.</li><li><strong>Дополнительная память:</strong> <code>O(n)</code>.</li></ul>`,
			wantTime: "O(2^(n - 1))",
			wantMem:  "O(n)",
		},
	}
	for _, tc := range complexityCases {
		t.Run(tc.name, func(t *testing.T) {
			gotNote, gotComp := complexityFromEditorial(tc.html)
			if gotComp == nil {
				t.Fatalf("complexityFromEditorial(%s) returned nil structured complexity (note=%q)", tc.name, gotNote)
			}
			if gotComp.Time != tc.wantTime || gotComp.Memory != tc.wantMem {
				t.Errorf("got (%q, %q), want (%q, %q)", gotComp.Time, gotComp.Memory, tc.wantTime, tc.wantMem)
			}
			if !strings.Contains(gotNote, tc.wantTime) || !strings.Contains(gotNote, tc.wantMem) {
				t.Errorf("complexityNote %q missing time or memory", gotNote)
			}
		})
	}

	// Verify sup/sub formatting in <pre> and first-paragraph teasers.
	preDoc, err := htmlToMarkdown(`<pre>(2<sup>3</sup> % 10)<sup>3</sup> = 2 и Представитель<sub>1</sub></pre>`, false)
	if err != nil {
		t.Fatalf("htmlToMarkdown(<pre>) error = %v", err)
	}
	wantPre := "```text\n(2^3 % 10)^3 = 2 и Представитель_1\n```\n"
	if preDoc.Markdown != wantPre {
		t.Errorf("pre Markdown = %q, want %q", preDoc.Markdown, wantPre)
	}
	if got := teaserFromStatement(`<p>Даны числа 2<sup>1</sup>, 2<sup>2</sup>, …, 2<sup>n</sup> и 10<sup>5</sup> и p<sub>1</sub><sup>e<sub>1</sub></sup>.</p>`); got != "Даны числа 2^1, 2^2, …, 2^n и 10^5 и p_1^(e_1)." {
		t.Errorf("teaserFromStatement = %q", got)
	}

	if got := teaserFromNote("Codeforces, рейтинг 1100. Найди максимум. Второе предложение."); got != "Найди максимум." {
		t.Errorf("teaserFromNote = %q", got)
	}
	stmtHTML := `<p>Условие.</p><h3>Входные данные</h3><p>Дано количество наборов входных данных.</p><h3>Пример 1</h3><pre>1</pre><h3>Пример 2</h3><pre>2</pre>`
	if got := countExampleHeadings(stmtHTML); got != 2 {
		t.Errorf("countExampleHeadings = %d, want 2", got)
	}
	if got := stdioStarterForStatement(stmtHTML); got != multiTestStdioStarter {
		t.Errorf("stdioStarterForStatement did not detect multi-test statement")
	}
}

func TestConvertFiguresPreservesPointerOrder(t *testing.T) {
	ptrs := sets.Pointers{{Name: "r", Cell: 3}, {Name: "l", Cell: 0}, {Name: "mid", Cell: 1}}
	in := []sets.Figure{{
		ID:    "fig",
		Title: "Title",
		Frames: []sets.FigureFrame{{
			Caption: "Step 1",
			Rows: []sets.FigureRow{{
				Cells:    []any{1, 2, 3, 4},
				Pointers: &ptrs,
				Window:   &[2]int{0, 3},
			}},
		}},
	}}
	got := convertFigures(in)
	want := []pointerTuple{{"r", 3}, {"l", 0}, {"mid", 1}}
	if !slices.Equal(got[0].Frames[0].Rows[0].Pointers, want) {
		t.Errorf("pointers = %v, want %v", got[0].Frames[0].Rows[0].Pointers, want)
	}
}

func TestBuildTopicsDataHas56CanonicalTopics(t *testing.T) {
	data := buildTopicsData()
	if len(data.Topics) != 56 {
		t.Fatalf("len(Topics) = %d, want 56", len(data.Topics))
	}
	if len(data.ContextualAliases) != 3 {
		t.Fatalf("len(ContextualAliases) = %d, want 3", len(data.ContextualAliases))
	}
	norm := newTopicNormalizer(data)
	if got := norm.normalizeOne("BFS", ""); got != "Breadth-First Search" {
		t.Errorf("normalizeOne(BFS) = %q, want Breadth-First Search", got)
	}
	if got := norm.normalizeOne("перебор", "subsets"); got != "Backtracking" {
		t.Errorf("normalizeOne(перебор, subsets) = %q, want Backtracking", got)
	}
}

func TestMulberry32LiveParityWithPython(t *testing.T) {
	pyBin, err := resolvePython("")
	if err != nil {
		if os.Getenv("CI") != "" {
			t.Fatalf("python3 not available in CI: %v", err)
		}
		t.Skipf("python3 not available: %v", err)
	}
	libDir, err := filepath.Abs(filepath.Join("..", "..", "..", "content", "_lib"))
	if err != nil {
		t.Fatalf("resolve content/_lib: %v", err)
	}
	seeds := []uint32{1, 42, math.MaxUint32}
	pyScript := `import json, sys
sys.path.insert(0, sys.argv[1])
from gen import Distinct, List, Mulberry32, Permutation
seeds = json.loads(sys.argv[2])
out = {}
for seed in seeds:
    r1 = Mulberry32(seed)
    vals = [repr(r1()) for _ in range(5)]
    r2 = Mulberry32(seed)
    perm = Permutation(r2, 10)
    dist = Distinct(r2, 5, -10, 10)
    nums = List(r2, 6, -50, 50)
    out[str(seed)] = {"vals": vals, "perm": perm, "dist": dist, "nums": nums}
json.dump(out, sys.stdout)
`
	seedsJSON, err := json.Marshal(seeds)
	if err != nil {
		t.Fatalf("marshal seeds: %v", err)
	}
	cmd := exec.CommandContext(t.Context(), pyBin, "-I", "-B", "-c", pyScript, libDir, string(seedsJSON))
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	outBytes, err := cmd.Output()
	if err != nil {
		t.Fatalf("python gen.py parity command failed: %v: %s", err, stderr.String())
	}
	type pyParity struct {
		Vals []string `json:"vals"`
		Perm []int    `json:"perm"`
		Dist []int    `json:"dist"`
		Nums []int    `json:"nums"`
	}
	var pyOut map[string]pyParity
	if err := json.Unmarshal(outBytes, &pyOut); err != nil {
		t.Fatalf("decode python output: %v", err)
	}

	for _, seed := range seeds {
		t.Run("seed-"+strconv.FormatUint(uint64(seed), 10), func(t *testing.T) {
			gotPy := pyOut[strconv.FormatUint(uint64(seed), 10)]
			r1 := sets.Mulberry32(seed)
			for i, wantVal := range gotPy.Vals {
				if got := strconv.FormatFloat(r1(), 'g', -1, 64); got != wantVal {
					t.Errorf("draw[%d] Go=%s Python=%s", i, got, wantVal)
				}
			}
			r2 := sets.Mulberry32(seed)
			if gotPerm := sets.Permutation(r2, 10); !slices.Equal(gotPerm, gotPy.Perm) {
				t.Errorf("Permutation(10) Go=%v Python=%v", gotPerm, gotPy.Perm)
			}
			if gotDist := sets.Distinct(r2, 5, -10, 10); !slices.Equal(gotDist, gotPy.Dist) {
				t.Errorf("Distinct Go=%v Python=%v", gotDist, gotPy.Dist)
			}
			if gotNums := sets.List(r2, 6, -50, 50); !slices.Equal(gotNums, gotPy.Nums) {
				t.Errorf("List Go=%v Python=%v", gotNums, gotPy.Nums)
			}
		})
	}
}
