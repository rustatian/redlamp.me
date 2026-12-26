package main

import (
	"math"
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
			name:   "lead paragraph and headed section with figure",
			input:  `<p class="lead">Введение в <code>O(n)</code>.</p><h2 id="s1">1. Шаг</h2><figure data-figure="fig-1"></figure>`,
			wantMD: ":::lead\nВведение в `O(n)`.\n:::\n\n## 1. Шаг {#s1}\n\n:::figure fig-1\n",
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
			name:          "exercise div migrated to directive and structured exercise",
			input:         `<div class="rule" data-exercise="ex1" data-question="Q &lt; 1?" data-answer="7" data-hint="H" data-explanation="E"></div>`,
			wantMD:        ":::exercise ex1\n",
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

func TestMarshalYAML(t *testing.T) {
	var root yamlMap
	root.addStr("slug", "two-sum")
	root.addInt("rating", 800)
	root.addBool("ignoreCase", false)
	root.add("hints", yamlSeq{})
	root.addStr("quoted", "Время: O(n)")
	root.addBlockStr("starterCode", "class Solution:\n    def twoSum(self):\n        pass\n")

	raw, err := marshalYAML(root)
	if err != nil {
		t.Fatalf("marshalYAML() error = %v", err)
	}
	got := string(raw)
	for _, want := range []string{
		"slug: two-sum\n",
		"rating: 800\n",
		"ignoreCase: false\n",
		"hints: []\n",
		"quoted: \"Время: O(n)\"\n",
		"starterCode: |\n  class Solution:\n      def twoSum(self):\n          pass\n",
	} {
		if !strings.Contains(got, want) {
			t.Errorf("YAML output missing %q:\n%s", want, got)
		}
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

func TestMulberry32ParityWithPython(t *testing.T) {
	tests := []struct {
		name     string
		seed     uint32
		wantVals []string
		wantPerm []int
		wantDist []int
	}{
		{
			name:     "seed 1",
			seed:     1,
			wantVals: []string{"0.6270739405881613", "0.002735721180215478", "0.5274470399599522", "0.9810509674716741", "0.9683778982143849"},
			wantPerm: []int{8, 9, 4, 3, 2, 6, 10, 5, 1, 7},
			wantDist: []int{10, -1, 0, -8, -2},
		},
		{
			name:     "seed MaxUint32",
			seed:     math.MaxUint32,
			wantVals: []string{"0.8964226141106337", "0.189478256739676", "0.7156526781618595", "0.9440599093213677", "0.8452364315744489"},
			wantPerm: []int{4, 1, 10, 5, 3, 8, 7, 6, 2, 9},
			wantDist: []int{10, 8, -7, -3, 5},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			r := sets.Mulberry32(tt.seed)
			for i, want := range tt.wantVals {
				if got := strconv.FormatFloat(r(), 'g', -1, 64); got != want {
					t.Errorf("draw[%d] = %s, want %s", i, got, want)
				}
			}
			r2 := sets.Mulberry32(tt.seed)
			if got := sets.Permutation(r2, 10); !slices.Equal(got, tt.wantPerm) {
				t.Errorf("Permutation(10) = %v, want %v", got, tt.wantPerm)
			}
			if got := sets.Distinct(r2, 5, -10, 10); !slices.Equal(got, tt.wantDist) {
				t.Errorf("Distinct(5, -10, 10) = %v, want %v", got, tt.wantDist)
			}
		})
	}
}
