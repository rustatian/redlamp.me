// Package content has the learning sets of the notebook, in the order of the Лекции page.
package content

import (
	"maps"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
	"github.com/rustatian/redlamp.me/backend/internal/sets/binarysearch"
	"github.com/rustatian/redlamp.me/backend/internal/sets/bitmasks"
	"github.com/rustatian/redlamp.me/backend/internal/sets/complexity"
	"github.com/rustatian/redlamp.me/backend/internal/sets/dp"
	"github.com/rustatian/redlamp.me/backend/internal/sets/greedy"
	"github.com/rustatian/redlamp.me/backend/internal/sets/heaps"
	"github.com/rustatian/redlamp.me/backend/internal/sets/modular"
	"github.com/rustatian/redlamp.me/backend/internal/sets/permutations"
	"github.com/rustatian/redlamp.me/backend/internal/sets/prefixsums"
	"github.com/rustatian/redlamp.me/backend/internal/sets/rangequeries"
	"github.com/rustatian/redlamp.me/backend/internal/sets/slidingwindow"
	"github.com/rustatian/redlamp.me/backend/internal/sets/trees"
	"github.com/rustatian/redlamp.me/backend/internal/sets/twopointers"
)

// Sets are the learning sets.
var Sets = []sets.LearningSet{complexity.Set, permutations.Set, bitmasks.Set, twopointers.Set, prefixsums.Set, binarysearch.Set, slidingwindow.Set, heaps.Set, modular.Set, greedy.Set, dp.Set, trees.Set, rangequeries.Set}

// References are the reference solutions of the tasks of all learning sets, by problem slug.
var References = merge(permutations.References, bitmasks.References, twopointers.References, heaps.References, prefixsums.References, binarysearch.References, slidingwindow.References, modular.References, greedy.References, dp.References, trees.References, rangequeries.References)

// Generators make the hidden tests of the tasks of all learning sets, by problem slug.
var Generators = merge(permutations.Generators, bitmasks.Generators, twopointers.Generators, heaps.Generators, prefixsums.Generators, binarysearch.Generators, slidingwindow.Generators, modular.Generators, greedy.Generators, dp.Generators, trees.Generators, rangequeries.Generators)

// merge joins the maps of the learning sets. A problem is in one learning set only.
func merge[V any](parts ...map[string]V) map[string]V {
	total := 0
	for _, part := range parts {
		total += len(part)
	}
	all := make(map[string]V, total)
	for _, part := range parts {
		maps.Copy(all, part)
	}
	return all
}
