package greedy

import (
	"cmp"
	"math"
	"regexp"
	"slices"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

var lowerText = regexp.MustCompile(`^[a-z]{1,500}$`)

func pairs(value any, minLen, maxLen, lo, hi int) [][2]int {
	raw, ok := value.([]any)
	sets.Need(ok && len(raw) >= minLen && len(raw) <= maxLen)
	out := make([][2]int, len(raw))
	for i, item := range raw {
		pair := sets.Ints(item, 2, 2, lo, hi)
		out[i] = [2]int{pair[0], pair[1]}
	}
	return out
}

// References check the problem constraints before computing each answer.
var References = map[string]sets.Reference{
	"assign-cookies": {Arity: 2, Call: func(args []any) any {
		g := sets.Ints(args[0], 1, 30_000, 1, math.MaxInt32)
		s := sets.Ints(args[1], 0, 30_000, 1, math.MaxInt32)
		slices.Sort(g)
		slices.Sort(s)
		i := 0
		for _, cookie := range s {
			if i == len(g) {
				break
			}
			if cookie >= g[i] {
				i++
			}
		}
		return sets.Py(i)
	}},
	"maximum-units-on-a-truck": {Arity: 2, Call: func(args []any) any {
		boxes := pairs(args[0], 1, 1000, 1, 1000)
		left := sets.Int(args[1], 1, 1_000_000)
		slices.SortFunc(boxes, func(a, b [2]int) int { return cmp.Compare(b[1], a[1]) })
		total := 0
		for _, box := range boxes {
			take := min(box[0], left)
			total += take * box[1]
			left -= take
			if left == 0 {
				break
			}
		}
		return sets.Py(total)
	}},
	"best-time-to-buy-and-sell-stock-ii": {Arity: 1, Call: func(args []any) any {
		prices := sets.Ints(args[0], 1, 30_000, 0, 10_000)
		profit := 0
		for i := 1; i < len(prices); i++ {
			if prices[i] > prices[i-1] {
				profit += prices[i] - prices[i-1]
			}
		}
		return sets.Py(profit)
	}},
	"two-city-scheduling": {Arity: 1, Call: func(args []any) any {
		costs := pairs(args[0], 2, 100, 1, 1000)
		sets.Need(len(costs)%2 == 0)
		slices.SortFunc(costs, func(a, b [2]int) int { return cmp.Compare(a[0]-a[1], b[0]-b[1]) })
		half := len(costs) / 2
		total := 0
		for i, cost := range costs {
			if i < half {
				total += cost[0]
			} else {
				total += cost[1]
			}
		}
		return sets.Py(total)
	}},
	"non-overlapping-intervals": {Arity: 1, Call: func(args []any) any {
		segs := pairs(args[0], 1, 100_000, -50_000, 50_000)
		for _, seg := range segs {
			sets.Need(seg[0] < seg[1])
		}
		slices.SortFunc(segs, func(a, b [2]int) int { return cmp.Compare(a[1], b[1]) })
		kept, lastEnd := 1, segs[0][1]
		for _, seg := range segs[1:] {
			if seg[0] >= lastEnd {
				kept++
				lastEnd = seg[1]
			}
		}
		return sets.Py(len(segs) - kept)
	}},
	"jump-game": {Arity: 1, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 10_000, 0, 100_000)
		reach := 0
		for i, step := range nums {
			if i > reach {
				return false
			}
			reach = max(reach, i+step)
		}
		return true
	}},
	"partition-labels": {Arity: 1, Call: func(args []any) any {
		s := sets.Str(args[0], lowerText)
		var last [26]int
		for i := range len(s) {
			last[s[i]-'a'] = i
		}
		var parts []int
		start, end := 0, 0
		for i := range len(s) {
			end = max(end, last[s[i]-'a'])
			if i == end {
				parts = append(parts, end-start+1)
				start = i + 1
			}
		}
		return sets.Py(parts)
	}},
	"gas-station": {Arity: 2, Call: func(args []any) any {
		gas := sets.Ints(args[0], 1, 100_000, 0, 10_000)
		cost := sets.Ints(args[1], 1, 100_000, 0, 10_000)
		sets.Need(len(gas) == len(cost))
		n := len(gas)
		prefix := make([]int, n+1)
		for i := range n {
			prefix[i+1] = prefix[i] + gas[i] - cost[i]
		}
		total := prefix[n]
		if total < 0 {
			return sets.Py(-1)
		}
		// Enforce the LeetCode 134 uniqueness guarantee: exactly one station can complete the circuit.
		prefMin := make([]int, n+1)
		prefMin[0] = prefix[0]
		for i := 1; i <= n; i++ {
			prefMin[i] = min(prefMin[i-1], prefix[i])
		}
		sufMin := make([]int, n+1)
		sufMin[n] = prefix[n]
		for i := n - 1; i >= 0; i-- {
			sufMin[i] = min(sufMin[i+1], prefix[i])
		}
		answer, found := -1, false
		for s := range n {
			if sufMin[s+1] < prefix[s] {
				continue
			}
			if s > 0 && prefMin[s]+total < prefix[s] {
				continue
			}
			sets.Need(!found)
			answer, found = s, true
		}
		sets.Need(found)
		return sets.Py(answer)
	}},
}
