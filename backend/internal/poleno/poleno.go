// Package poleno holds the untimed Olympiad tours for Полено.
package poleno

import (
	"embed"
	"encoding/json/v2"
	"fmt"
	"sync"

	"github.com/rustatian/redlamp.me/backend/internal/bank"
)

// Problem is one Olympiad problem in Полено with a Russian statement, visible examples, and hidden tests.
// Checker names a registered custom checker when the problem permits more than one valid output.
type Problem struct {
	Slug       string      `json:"slug"`
	Letter     string      `json:"letter"`
	Title      string      `json:"title"`
	Rating     int         `json:"rating"`
	Topics     []string    `json:"topics"`
	Source     string      `json:"source"`
	Checker    string      `json:"checker,omitempty"`
	Statement  string      `json:"statement"`
	IgnoreCase bool        `json:"ignoreCase"`
	Examples   []bank.Test `json:"examples"`
	Tests      []bank.Test `json:"tests"`
}

// Tour groups Olympiad problems from one contest round.
type Tour struct {
	Slug     string    `json:"slug"`
	Title    string    `json:"title"`
	Source   string    `json:"source"`
	Problems []Problem `json:"problems"`
}

//go:embed tours-*.json
var files embed.FS

// Load returns all embedded Olympiad tours in file name order, decoding them once on first call.
var Load = sync.OnceValues(func() ([]Tour, error) {
	entries, err := files.ReadDir(".")
	if err != nil {
		return nil, err
	}
	var all []Tour
	for _, entry := range entries {
		data, err := files.ReadFile(entry.Name())
		if err != nil {
			return nil, err
		}
		var tours []Tour
		if err := json.Unmarshal(data, &tours); err != nil {
			return nil, fmt.Errorf("poleno %s: %w", entry.Name(), err)
		}
		all = append(all, tours...)
	}
	return all, nil
})
