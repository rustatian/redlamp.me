package notebook

import (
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
	if problem.Checker != "" {
		if !poleno.HasChecker(problem.Checker) {
			t.Errorf("checker %q is not registered", problem.Checker)
		} else {
			for i, tc := range problem.Examples {
				if !poleno.Check(problem, tc.Input, tc.Output, tc.Output) {
					t.Errorf("example %d does not pass checker %q", i+1, problem.Checker)
				}
			}
			for i, tc := range problem.Tests {
				if !poleno.Check(problem, tc.Input, tc.Output, tc.Output) {
					t.Errorf("test %d does not pass checker %q", i+1, problem.Checker)
				}
			}
		}
	}
	checkProblemFields(t, problem.Rating, problem.Topics, problem.Statement, problem.Examples, problem.Tests)
}

func TestPolenoContent(t *testing.T) {
	tours, err := poleno.Load()
	if err != nil {
		t.Fatal(err)
	}
	if len(tours) == 0 {
		t.Fatal("poleno tours are empty")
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
