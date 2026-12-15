package dp

import (
	"math"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

func coinChange2MaxOK(amount int, coins []int) bool {
	dp := make([]int64, amount+1)
	dp[0] = 1
	for _, c := range coins {
		for s := c; s <= amount; s++ {
			dp[s] += dp[s-c]
			if dp[s] > math.MaxInt32 {
				return false
			}
		}
	}
	return true
}

// Generators make boundary cases and seeded inputs for the acceptance checks.
var Generators = map[string]sets.Generator{
	"climbing-stairs": func(random func() float64) []string {
		edges := []int{1, 2, 3, 4, 5, 10, 20, 45}
		inputs := sets.From(len(edges), func(i int) string { return sets.Call(edges[i]) })
		for range 4 {
			inputs = append(inputs, sets.Call(sets.Between(random, 6, 44)))
		}
		return inputs
	},
	"min-cost-climbing-stairs": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{0, 0}},
			{[]int{0, 1}},
			{[]int{1, 0}},
			{[]int{10, 15, 20}},
			{[]int{999, 999, 999, 999}},
			{[]int{1, 100, 1, 1, 1, 100, 1, 1, 100, 1}},
		})
		for _, n := range []int{2, 5, 15, 60, 250, 1000} {
			inputs = append(inputs, sets.Call(sets.List(random, n, 0, 999)))
		}
		return inputs
	},
	"house-robber": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{0}},
			{[]int{400}},
			{[]int{2, 1, 1, 2}},
			{[]int{3, 5, 4}},
			{[]int{0, 0, 0, 0}},
			{[]int{2, 7, 9, 3, 1}},
		})
		for _, n := range []int{2, 6, 15, 35, 70, 100} {
			inputs = append(inputs, sets.Call(sets.List(random, n, 0, 400)))
		}
		return inputs
	},
	"coin-change": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{1}, 0},
			{[]int{2}, 3},
			{[]int{1, 3, 4}, 6},
			{[]int{math.MaxInt32}, 1},
			{[]int{186, 419, 83, 408}, 6249},
			{[]int{2, 5, 10, 1}, 27},
		})
		for _, spec := range [][2]int{{3, 20}, {5, 100}, {8, 500}, {10, 2000}, {12, 10_000}, {4, 150}} {
			coins := sets.Distinct(random, spec[0], 1, 300)
			inputs = append(inputs, sets.Call(coins, spec[1]))
		}
		return inputs
	},
	"decode-ways": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{"0"},
			{"6"},
			{"10"},
			{"27"},
			{"100"},
			{"2101"},
			{strings.Repeat("1", 40)},
		})
		for _, n := range []int{4, 10, 20, 40, 80} {
			buf := make([]byte, n)
			for i := range n {
				// Independent 4-char blocks [7..9][1..2][3..6][3..9] allow pairing only at (1,2), capping total ways at 2^(n/4) << MaxInt32.
				switch i % 4 {
				case 0:
					buf[i] = byte('7' + sets.Between(random, 0, 2))
				case 1:
					buf[i] = byte('1' + sets.Between(random, 0, 1))
				case 2:
					buf[i] = byte('3' + sets.Between(random, 0, 3))
				default:
					buf[i] = byte('3' + sets.Between(random, 0, 6))
				}
			}
			inputs = append(inputs, sets.Call(string(buf)))
		}
		return inputs
	},
	"word-break": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{"a", []string{"a"}},
			{"a", []string{"b"}},
			{"aaaaaaa", []string{"aaaa", "aaa"}},
			{"aaaaaaa", []string{"aaaa", "aa"}},
			{strings.Repeat("a", 150) + "b", []string{"a", "aa", "aaa", "aaaa", "aaaaa"}},
			{"cars", []string{"car", "ca", "rs"}},
		})
		const alpha = "abcd"
		for _, spec := range []struct {
			n, words int
			ok       bool
		}{{8, 4, true}, {20, 8, false}, {60, 15, true}, {150, 25, true}, {300, 30, false}} {
			seen := make(map[string]bool)
			var dict []string
			for len(dict) < spec.words {
				wLen := sets.Between(random, 2, 7)
				w := string(sets.From(wLen, func(int) byte { return alpha[sets.Between(random, 0, len(alpha)-1)] }))
				if !seen[w] {
					seen[w] = true
					dict = append(dict, w)
				}
			}
			var sb strings.Builder
			for sb.Len() < spec.n {
				w := dict[sets.Between(random, 0, len(dict)-1)]
				if sb.Len()+len(w) > spec.n {
					break
				}
				sb.WriteString(w)
			}
			s := sb.String()
			if s == "" {
				s = dict[0]
			}
			if !spec.ok {
				if len(s) == 300 {
					s = s[:299] + "z"
				} else {
					s += "z"
				}
			}
			inputs = append(inputs, sets.Call(s, dict))
		}
		return inputs
	},
	"jump-game-vii": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{"00", 1, 1},
			{"01", 1, 1},
			{"011010", 2, 3},
			{"01101110", 2, 3},
			{"0" + strings.Repeat("0", 5000), 2, 2500},
			{"0" + strings.Repeat("1", 10) + "0", 5, 9},
		})
		for _, spec := range [][3]int{{10, 2, 4}, {30, 3, 7}, {200, 5, 15}, {2000, 10, 40}, {20_000, 50, 500}} {
			n, lo, hi := spec[0], spec[1], spec[2]
			buf := make([]byte, n)
			buf[0], buf[n-1] = '0', '0'
			for i := 1; i < n-1; i++ {
				if sets.Between(random, 0, 2) == 0 {
					buf[i] = '1'
				} else {
					buf[i] = '0'
				}
			}
			inputs = append(inputs, sets.Call(string(buf), lo, hi))
		}
		return inputs
	},
	"number-of-people-aware-of-a-secret": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{2, 1, 2},
			{4, 1, 3},
			{6, 2, 4},
			{10, 2, 5},
			{50, 1, 50},
			{1000, 1, 1000},
			{1000, 2, 10},
		})
		for _, n := range []int{8, 25, 100, 400, 999} {
			delay := sets.Between(random, 1, max(1, n/3))
			forget := sets.Between(random, delay+1, min(n, delay+n/2+1))
			inputs = append(inputs, sets.Call(n, delay, forget))
		}
		return inputs
	},
	"partition-equal-subset-sum": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{1}},
			{[]int{2, 2}},
			{[]int{1, 2, 5}},
			{[]int{3, 3, 3, 4, 5}},
			{[]int{1, 5, 11, 5}},
			{[]int{100, 100, 100, 100, 100, 100}},
		})
		for _, n := range []int{4, 10, 25, 60, 120, 200} {
			nums := sets.List(random, n, 1, 100)
			inputs = append(inputs, sets.Call(nums))
		}
		return inputs
	},
	"target-sum": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{0}, 0},
			{[]int{0, 0, 0}, 0},
			{[]int{1}, 1},
			{[]int{1}, 2},
			{[]int{1, 1, 1, 1, 1}, 3},
			{[]int{1, 0}, 1},
		})
		for _, n := range []int{3, 7, 12, 16, 20} {
			nums := sets.List(random, n, 0, 50)
			total := 0
			for _, x := range nums {
				total += x
			}
			target := sets.Between(random, -total, total)
			inputs = append(inputs, sets.Call(nums, target))
		}
		return inputs
	},
	"coin-change-ii": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{0, []int{7}},
			{3, []int{2}},
			{5, []int{1, 2, 5}},
			{10, []int{10}},
			{500, []int{3, 5, 7, 8, 9, 10, 11}},
			{5000, []int{5000, 2500, 1000}},
		})
		for _, spec := range [][3]int{{15, 3, 10}, {40, 4, 25}, {120, 5, 60}, {400, 6, 150}, {1000, 8, 400}, {2500, 60, 1800}} {
			amount, k, lo := spec[0], spec[1], spec[2]
			coins := sets.Distinct(random, k, max(1, lo/3), min(5000, lo*2))
			for !coinChange2MaxOK(amount, coins) {
				amount /= 2
			}
			inputs = append(inputs, sets.Call(amount, coins))
		}
		return inputs
	},
	"last-stone-weight-ii": func(random func() float64) []string {
		inputs := sets.Calls([][]any{
			{[]int{5}},
			{[]int{5, 5}},
			{[]int{1, 2}},
			{[]int{2, 7, 4, 1, 8, 1}},
			{[]int{31, 26, 33, 21, 40}},
			{[]int{100, 100, 100, 100, 99}},
		})
		for _, n := range []int{4, 8, 14, 22, 30} {
			inputs = append(inputs, sets.Call(sets.List(random, n, 1, 100)))
		}
		return inputs
	},
}
