// Package bank is the bank of problems for the contests.
package bank

import (
	"embed"
	"encoding/json"
	"fmt"
	"sync"
)

// Test is the input of a test and its official answer.
type Test struct {
	Input  string `json:"input"`
	Output string `json:"output"`
}

// Problem is a contest problem with a Russian statement. The examples are visible, the tests are hidden.
// Source names the problem origin when the problem does not come from the open-r1/codeforces dataset.
type Problem struct {
	Slug       string   `json:"slug"`
	Title      string   `json:"title"`
	Rating     int      `json:"rating"`
	Topics     []string `json:"topics"`
	Source     string   `json:"source,omitempty"`
	Statement  string   `json:"statement"`
	IgnoreCase bool     `json:"ignoreCase"`
	Examples   []Test   `json:"examples"`
	Tests      []Test   `json:"tests"`
}

//go:embed problems-*.json
var files embed.FS

// Load returns all embedded bank problems in file name order, decoding them once on first call.
var Load = sync.OnceValues(func() ([]Problem, error) {
	entries, err := files.ReadDir(".")
	if err != nil {
		return nil, err
	}
	var all []Problem
	for _, entry := range entries {
		data, err := files.ReadFile(entry.Name())
		if err != nil {
			return nil, err
		}
		var problems []Problem
		if err := json.Unmarshal(data, &problems); err != nil {
			return nil, fmt.Errorf("bank %s: %w", entry.Name(), err)
		}
		all = append(all, problems...)
	}
	return all, nil
})

// Difficulty returns "easy" for rating 800, "medium" for 900 to 1100, "hard" for 1200 to 2000 in steps of 100, and "" for other ratings.
func Difficulty(rating int) string {
	if rating%100 != 0 {
		return ""
	}
	switch {
	case rating == 800:
		return "easy"
	case rating >= 900 && rating <= 1100:
		return "medium"
	case rating >= 1200 && rating <= 2000:
		return "hard"
	}
	return ""
}

// Points returns the points of a solved problem: 3 for easy, 4 for medium, 6 for hard, and 0 for other values.
func Points(difficulty string) int {
	switch difficulty {
	case "easy":
		return 3
	case "medium":
		return 4
	case "hard":
		return 6
	}
	return 0
}
