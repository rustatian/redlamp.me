package notebook

import (
	"fmt"
	"regexp"
	"strings"
	"testing"

	"github.com/rustatian/redlamp.me/backend/internal/bank"
	"github.com/rustatian/redlamp.me/backend/internal/poleno"
	"github.com/rustatian/redlamp.me/backend/internal/sets/content"
)

var checkPolenoSlug = regexp.MustCompile(`^ro\d{2}-[12][a-d]$`)

func checkPolenoProblem(t *testing.T, problem poleno.Problem, used map[string]string) {
	t.Helper()
	if !checkPolenoSlug.MatchString(problem.Slug) {
		t.Errorf("slug %q has a wrong format", problem.Slug)
	}
	if owner, ok := used[problem.Slug]; ok {
		t.Errorf("slug %q is also used in %s", problem.Slug, owner)
	}
	if strings.TrimSpace(problem.Letter) == "" {
		t.Error("the problem has no letter")
	}
	if strings.TrimSpace(problem.Title) == "" {
		t.Error("the problem has no title")
	}
	if strings.TrimSpace(problem.Source) == "" {
		t.Error("the problem has no source")
	}
	if problem.Checker != "" && !poleno.HasChecker(problem.Checker) {
		t.Errorf("checker %q is not registered", problem.Checker)
	}
	if bank.Difficulty(problem.Rating) == "" {
		t.Errorf("rating %d is not 800 to 2500 in steps of 100", problem.Rating)
	}
	if len(problem.Topics) == 0 {
		t.Error("the problem has no topics")
	}
	checkNone(t, "repeated topics", checkRepeated(problem.Topics))
	var topics []string
	for _, topic := range problem.Topics {
		if topicNames[strings.ToLower(topic)] != topic {
			topics = append(topics, topic)
		}
	}
	checkNone(t, "topics that are not canonical names", topics)
	if checkBadStatement(problem.Statement) {
		t.Error("the statement has no example or constraints heading, or has a bad tag or an attribute")
	}
	headings := []string{"<h3>Входные данные</h3>", "<h3>Выходные данные</h3>"}
	for i := range problem.Examples {
		headings = append(headings, fmt.Sprintf("<h3>Пример %d</h3>", i+1))
	}
	var missing []string
	for _, heading := range headings {
		if !strings.Contains(problem.Statement, heading) {
			missing = append(missing, heading)
		}
	}
	checkNone(t, "statement headings that are missing", missing)
	if strings.Contains(problem.Statement, "$") {
		t.Error("the statement has a $ of LaTeX")
	}
	if len(problem.Examples) == 0 {
		t.Error("the problem has no examples")
	}
	var examples, tests []string
	for i, example := range problem.Examples {
		if !strings.HasSuffix(example.Input, "\n") || strings.TrimSpace(example.Output) == "" {
			examples = append(examples, fmt.Sprint(i+1))
		}
	}
	checkNone(t, "examples with a wrong input or answer", examples)
	if n := len(problem.Tests); n < 5 || n > 16 {
		t.Errorf("%d tests, want 5 to 16", n)
	}
	for i, test := range problem.Tests {
		if !strings.HasSuffix(test.Input, "\n") || len(test.Input) > 4096 || strings.TrimSpace(test.Output) == "" || len(test.Output) > 4096 {
			tests = append(tests, fmt.Sprint(i+1))
		}
	}
	checkNone(t, "tests with a wrong input or answer", tests)
}

func TestPolenoContent(t *testing.T) {
	tours, err := poleno.Load()
	if err != nil {
		t.Fatal(err)
	}
	bankProblems, err := bank.Load()
	if err != nil {
		t.Fatal(err)
	}
	used := map[string]string{}
	for _, set := range content.Sets {
		for _, task := range set.Tasks() {
			used[task.Slug()] = "learning set " + set.Slug
		}
	}
	for _, p := range bankProblems {
		used[p.Slug] = "problem bank"
	}
	var tourSlugs, slugs []string
	for _, tour := range tours {
		tourSlugs = append(tourSlugs, tour.Slug)
		if strings.TrimSpace(tour.Slug) == "" || strings.TrimSpace(tour.Title) == "" || strings.TrimSpace(tour.Source) == "" || len(tour.Problems) == 0 {
			t.Errorf("tour %q has empty metadata or no problems", tour.Slug)
		}
		for _, problem := range tour.Problems {
			slugs = append(slugs, problem.Slug)
			t.Run(problem.Slug, func(t *testing.T) { checkPolenoProblem(t, problem, used) })
		}
	}
	checkNone(t, "repeated tours", checkRepeated(tourSlugs))
	checkNone(t, "repeated problems", checkRepeated(slugs))
}
