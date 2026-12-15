package greedy

import (
	"math"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

func gasUniqueCase(random func() float64, n int) ([]int, []int) {
	if n == 1 {
		return []int{sets.Between(random, 0, 10)}, []int{0}
	}
	// Build prefix sums p[0]=p[n]=0 with a unique strict minimum at start so the valid start is unique.
	start := sets.Between(random, 0, n-1)
	p := make([]int, n+1)
	if start == 0 {
		for i := 1; i < n; i++ {
			p[i] = sets.Between(random, 1, 200)
		}
	} else {
		low := -sets.Between(random, 2, min(500, n+5))
		for i := 1; i < n; i++ {
			if i == start {
				p[i] = low
			} else {
				p[i] = sets.Between(random, low+1, low+200)
			}
		}
	}
	gas, cost := make([]int, n), make([]int, n)
	for i := range n {
		d := p[i+1] - p[i]
		if d >= 0 {
			base := sets.Between(random, 0, 10_000-d)
			cost[i], gas[i] = base, base+d
		} else {
			base := sets.Between(random, 0, 10_000+d)
			gas[i], cost[i] = base, base-d
		}
	}
	return gas, cost
}

// Generators make boundary cases and seeded inputs for the acceptance checks.
var Generators = map[string]sets.Generator{
	"assign-cookies": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{1}, []int{}},
			{[]int{5}, []int{5}},
			{[]int{5}, []int{4}},
			{[]int{1, 3}, []int{1, 3}},
			{[]int{2, 3, 5}, []int{1, 2, 4}},
			{[]int{math.MaxInt32, 1}, []int{1, math.MaxInt32 - 1, math.MaxInt32}},
		})
		for _, spec := range [][2]int{{3, 0}, {5, 5}, {12, 8}, {50, 80}, {500, 400}, {5_000, 5_000}} {
			hi := 20
			if spec[0] >= 500 {
				hi = 10_000
			}
			inputs = append(inputs, sets.Call(sets.List(random, spec[0], 1, hi), sets.List(random, spec[1], 1, hi)))
		}
		return inputs
	},
	"maximum-units-on-a-truck": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[][]int{{1, 1}}, 1},
			{[][]int{{5, 10}}, 3},
			{[][]int{{2, 3}, {4, 1}}, 10},
			{[][]int{{1, 5}, {2, 3}, {3, 3}}, 4},
			{[][]int{{1000, 1000}, {1000, 999}}, 1_000_000},
		})
		for _, n := range []int{2, 5, 10, 40, 200, 1000} {
			boxes := sets.From(n, func(int) []int {
				return []int{sets.Between(random, 1, 1000), sets.Between(random, 1, 1000)}
			})
			truck := sets.Between(random, 1, n*600)
			inputs = append(inputs, sets.Call(boxes, min(truck, 1_000_000)))
		}
		return inputs
	},
	"best-time-to-buy-and-sell-stock-ii": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{0}},
			{[]int{5, 5, 5, 5}},
			{[]int{0, 10_000}},
			{[]int{10_000, 0}},
			{[]int{1, 4, 7}},
			{[]int{3, 1, 4, 1, 5, 9, 2, 6}},
		})
		for _, n := range []int{2, 6, 20, 100, 1_000, 10_000} {
			inputs = append(inputs, sets.Call(sets.List(random, n, 0, 10_000)))
		}
		return inputs
	},
	"two-city-scheduling": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[][]int{{10, 20}, {30, 200}}},
			{[][]int{{1, 1}, {1, 1}}},
			{[][]int{{1000, 1}, {1, 1000}}},
			{[][]int{{10, 50}, {20, 60}, {30, 70}, {40, 80}}},
			{[][]int{{100, 10}, {90, 20}, {80, 30}, {70, 40}}},
		})
		for _, n := range []int{2, 6, 10, 20, 50, 100} {
			costs := sets.From(n, func(int) []int {
				return []int{sets.Between(random, 1, 1000), sets.Between(random, 1, 1000)}
			})
			inputs = append(inputs, sets.Call(costs))
		}
		return inputs
	},
	"non-overlapping-intervals": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[][]int{{0, 1}}},
			{[][]int{{0, 10}, {1, 2}, {3, 4}}},
			{[][]int{{0, 5}, {4, 6}, {5, 10}}},
			{[][]int{{-50_000, 0}, {0, 50_000}, {-50_000, 50_000}}},
			{[][]int{{-5, -2}, {-3, 1}, {0, 2}, {2, 4}}},
			{[][]int{{1, 4}, {2, 3}, {3, 5}, {4, 6}}},
		})
		for _, n := range []int{3, 8, 25, 150, 1_000, 10_000} {
			segs := sets.From(n, func(int) []int {
				a := sets.Between(random, -50_000, 49_999)
				b := min(50_000, a+sets.Between(random, 1, 400))
				return []int{a, b}
			})
			inputs = append(inputs, sets.Call(segs))
		}
		return inputs
	},
	"jump-game": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{0}},
			{[]int{0, 1}},
			{[]int{1, 0}},
			{[]int{2, 0, 0}},
			{[]int{1, 0, 1, 0}},
			{[]int{2, 5, 0, 0}},
			{[]int{100_000, 0, 0, 0, 0}},
		})
		for _, spec := range []struct {
			n         int
			reachable bool
		}{{5, true}, {8, false}, {30, true}, {200, false}, {2_000, true}, {10_000, true}} {
			nums := sets.From(spec.n, func(int) int {
				if spec.reachable {
					return sets.Between(random, 1, 4)
				}
				return sets.Between(random, 0, 2)
			})
			if !spec.reachable && spec.n >= 4 {
				cut := spec.n / 2
				nums[cut] = 0
				for i := range cut {
					if i+nums[i] > cut {
						nums[i] = cut - i
					}
				}
			}
			inputs = append(inputs, sets.Call(nums))
		}
		return inputs
	},
	"partition-labels": func(random func() float64) []string {
		const alphabet = "abcdefghijklmnopqrstuvwxyz"
		inputs := sets.Calls([][]any{
			{"a"},
			{"abcde"},
			{"aaaaa"},
			{"abacdd"},
			{"abccaddbeffe"},
			{"zyxwvutsrqponmlkjihgfedcba"},
		})
		for _, spec := range [][2]int{{4, 3}, {12, 6}, {40, 10}, {120, 20}, {300, 26}, {500, 26}} {
			buf := sets.From(spec[0], func(int) byte {
				return alphabet[sets.Between(random, 0, spec[1]-1)]
			})
			inputs = append(inputs, sets.Call(string(buf)))
		}
		return inputs
	},
	"gas-station": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{0}, []int{0}},
			{[]int{0}, []int{1}},
			{[]int{5, 1, 2, 3, 4}, []int{4, 4, 1, 5, 1}},
			{[]int{3, 1, 1}, []int{1, 2, 2}},
			{[]int{1, 2, 3}, []int{2, 3, 4}},
			{[]int{0, 0, 0, 2}, []int{0, 0, 1, 0}},
		})
		// Four solvable cases with unique start and two unsolvable cases.
		for _, n := range []int{2, 10, 200, 10_000} {
			g, c := gasUniqueCase(random, n)
			inputs = append(inputs, sets.Call(g, c))
		}
		for _, n := range []int{7, 500} {
			g := sets.List(random, n, 0, 50)
			c := sets.List(random, n, 51, 100)
			inputs = append(inputs, sets.Call(g, c))
		}
		return inputs
	},
}
