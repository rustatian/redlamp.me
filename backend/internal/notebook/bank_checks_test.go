package notebook

import (
	"fmt"
	"regexp"
	"strings"
	"testing"

	"github.com/rustatian/redlamp.me/backend/internal/bank"
	"github.com/rustatian/redlamp.me/backend/internal/sets/content"
)

// The content checks of the problem bank.

var (
	checkBankCFSlug  = regexp.MustCompile(`^cf-\d+-[a-z]\d?$`)
	checkBankDusSlug = regexp.MustCompile(`^dus\d+-[a-z]$`)
)

// checkProblemFields validates fields shared by problem bank and poleno problems.
func checkProblemFields(t *testing.T, rating int, topics []string, statement string, examples, tests []bank.Test) {
	t.Helper()
	if bank.Difficulty(rating) == "" {
		t.Errorf("rating %d is not 800 to 2500 in steps of 100", rating)
	}
	if len(topics) == 0 {
		t.Error("the problem has no topics")
	}
	checkNone(t, "repeated topics", checkRepeated(topics))
	var badTopics []string
	for _, topic := range topics {
		if topicNames[strings.ToLower(topic)] != topic {
			badTopics = append(badTopics, topic)
		}
	}
	checkNone(t, "topics that are not canonical names", badTopics)
	if checkBadStatement(statement) {
		t.Error("the statement has no example or constraints heading, or has a bad tag or an attribute")
	}
	headings := []string{"<h3>Входные данные</h3>", "<h3>Выходные данные</h3>"}
	for i := range examples {
		headings = append(headings, fmt.Sprintf("<h3>Пример %d</h3>", i+1))
	}
	var missing []string
	for _, heading := range headings {
		if !strings.Contains(statement, heading) {
			missing = append(missing, heading)
		}
	}
	checkNone(t, "statement headings that are missing", missing)
	if strings.Contains(statement, "$") {
		t.Error("the statement has a $ of LaTeX")
	}
	if len(examples) == 0 {
		t.Error("the problem has no examples")
	}
	var badExamples, badTests []string
	for i, example := range examples {
		if !strings.HasSuffix(example.Input, "\n") || strings.TrimSpace(example.Output) == "" {
			badExamples = append(badExamples, fmt.Sprint(i+1))
		}
	}
	checkNone(t, "examples with a wrong input or answer", badExamples)
	if n := len(tests); n < 5 || n > 16 {
		t.Errorf("%d tests, want 5 to 16", n)
	}
	for i, test := range tests {
		if !strings.HasSuffix(test.Input, "\n") || len(test.Input) > 4096 || strings.TrimSpace(test.Output) == "" || len(test.Output) > 4096 {
			badTests = append(badTests, fmt.Sprint(i+1))
		}
	}
	checkNone(t, "tests with a wrong input or answer", badTests)
}

// checkBankProblem is the check of one bank problem. taskSlugs is the slugs of the learning set tasks.
func checkBankProblem(t *testing.T, problem bank.Problem, taskSlugs map[string]bool) {
	t.Helper()
	isCF := checkBankCFSlug.MatchString(problem.Slug)
	if !isCF && !checkBankDusSlug.MatchString(problem.Slug) {
		t.Errorf("slug %q has a wrong format", problem.Slug)
	}
	if !isCF && strings.TrimSpace(problem.Source) == "" {
		t.Error("non-Codeforces bank problem has no source")
	}
	if strings.TrimSpace(problem.Title) == "" {
		t.Error("the problem has no title")
	}
	if taskSlugs[problem.Slug] {
		t.Errorf("a learning set has the task %q", problem.Slug)
	}
	checkProblemFields(t, problem.Rating, problem.Topics, problem.Statement, problem.Examples, problem.Tests)
}

func TestBankContent(t *testing.T) {
	problems, err := bank.Load()
	if err != nil {
		t.Fatal(err)
	}
	taskSlugs := map[string]bool{}
	for _, set := range content.Sets {
		for _, task := range set.Tasks() {
			taskSlugs[task.Slug()] = true
		}
	}
	var slugs []string
	for _, problem := range problems {
		slugs = append(slugs, problem.Slug)
	}
	checkNone(t, "repeated problems", checkRepeated(slugs))
	for _, problem := range problems {
		t.Run(problem.Slug, func(t *testing.T) { checkBankProblem(t, problem, taskSlugs) })
	}
}

func TestBankDifficulty(t *testing.T) {
	tests := []struct {
		name   string
		rating int
		want   string
	}{
		{name: "800 is easy", rating: 800, want: "easy"},
		{name: "900 is medium", rating: 900, want: "medium"},
		{name: "1100 is medium", rating: 1100, want: "medium"},
		{name: "1200 is hard", rating: 1200, want: "hard"},
		{name: "1600 is hard", rating: 1600, want: "hard"},
		{name: "2000 is hard", rating: 2000, want: "hard"},
		{name: "2100 is hard", rating: 2100, want: "hard"},
		{name: "2500 is hard", rating: 2500, want: "hard"},
		{name: "700 is below the bank", rating: 700, want: ""},
		{name: "2600 is above the bank", rating: 2600, want: ""},
		{name: "1150 is not a step of 100", rating: 1150, want: ""},
		{name: "1250 is not a step of 100", rating: 1250, want: ""},
		{name: "2150 is not a step of 100", rating: 2150, want: ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := bank.Difficulty(tt.rating); got != tt.want {
				t.Errorf("Difficulty(%d) = %q, want %q", tt.rating, got, tt.want)
			}
		})
	}
}
