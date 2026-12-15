package bitmasks

import (
	"fmt"
	"math"
	"slices"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

func integerCases(lo, hi int, edges ...int) sets.Generator {
	return func(random func() float64) []string {
		tests := sets.From(len(edges), func(i int) string { return sets.Call(edges[i]) })
		for range 5 {
			tests = append(tests, sets.Call(sets.Between(random, lo, hi)))
		}
		return tests
	}
}

func text(random func() float64, alphabet string, n int) string {
	return string(sets.From(n, func(int) byte { return alphabet[sets.Between(random, 0, len(alphabet)-1)] }))
}

// Generators make boundary cases and seeded inputs for the acceptance checks.
var Generators = map[string]sets.Generator{
	"number-of-even-and-odd-bits": integerCases(1, 1000, 1, 2, 3, 16, 341, 512, 682, 1000),
	"cf-61-a": func(random func() float64) []string {
		zeros, ones := strings.Repeat("0", 100), strings.Repeat("1", 100)
		inputs := []string{"0\n0\n", "0\n1\n", "1\n0\n", "1\n1\n", "00001\n00000\n", ones + "\n" + ones + "\n", zeros + "\n" + ones + "\n"}
		for _, n := range []int{2, 7, 31, 65, 99, 100} {
			inputs = append(inputs, text(random, "01", n)+"\n"+text(random, "01", n)+"\n")
		}
		return inputs
	},
	"number-complement": integerCases(1, math.MaxInt32, 1, 2, 3, 8, 15, 42, 1<<30, math.MaxInt32),
	"number-of-1-bits":  integerCases(1, math.MaxInt32, 1, 3, 16, 31, 0x55555555, 1<<30, math.MaxInt32),
	"power-of-two":      integerCases(math.MinInt32, math.MaxInt32, math.MinInt32, -8, -1, 0, 1, 2, 3, 1<<15, 1<<30, 1<<30+1, math.MaxInt32),
	"minimum-bit-flips-to-convert-number": func(random func() float64) []string {
		inputs := sets.Calls([][]any{{0, 0}, {0, 1}, {1, 0}, {1, 2}, {42, 42}, {1<<29 - 1, 1 << 29}, {1_000_000_000, 0}})
		for range 5 {
			inputs = append(inputs, sets.Call(sets.Between(random, 0, 1e9), sets.Between(random, 0, 1e9)))
		}
		return inputs
	},
	"single-number": func(random func() float64) []string {
		inputs := []string{sets.Call([]int{0}), sets.Call([]int{-30_000}), sets.Call([]int{1, 0, 1}), sets.Call([]int{0, -1, 0}), sets.Call([]int{30_000, -30_000, -30_000})}
		for _, pairs := range []int{2, 3, 7, 20, 200, 14_999} {
			values := sets.Distinct(random, pairs+1, -30_000, 30_000)
			// Position 1 selects the single value. Positions 2 and 3 select the first pair, and so on.
			nums := sets.Permutation(random, 2*pairs+1)
			for i, position := range nums {
				nums[i] = values[position/2]
			}
			inputs = append(inputs, sets.Call(nums))
		}
		return inputs
	},
	"count-the-number-of-consistent-strings": func(random func() float64) []string {
		const alphabet = "abcdefghijklmnopqrstuvwxyz"
		inputs := sets.Calls([][]any{
			{"z", []string{"z"}}, {"a", []string{"b"}}, {"za", []string{"az", "za", "zzz", "zazb"}},
			{"a", []string{"a", "a", "aaaaaaaaaa"}}, {alphabet, []string{"z", "az", "redlamp"}},
		})
		for _, n := range []int{2, 5, 10, 30, 100, 10_000} {
			allowed := alphabet[:sets.Between(random, 1, 25)]
			words := sets.From(n, func(i int) string {
				if i%2 == 0 {
					return text(random, allowed, 10)
				}
				return text(random, alphabet, sets.Between(random, 1, 10))
			})
			inputs = append(inputs, sets.Call(allowed, words))
		}
		return inputs
	},
	"cf-1494-a": func(random func() float64) []string {
		inputs := []string{"1\nAA\n", "1\nAB\n", "2\nAABC\nABCC\n", "1\nABBA\n", "1\nABBBAC\n", "1\n" + strings.Repeat("CA", 25) + "\n"}
		for _, n := range []int{1, 2, 5, 12, 1000} {
			inputs = append(inputs, sets.Tests(sets.From(n, func(int) string {
				return text(random, "ABC", 2*sets.Between(random, 1, 25)) + "\n"
			})))
		}
		return inputs
	},
	"count-number-of-maximum-bitwise-or-subsets": func(random func() float64) []string {
		inputs := []string{
			sets.Call([]int{1}), sets.Call([]int{100_000}), sets.Call([]int{1, 1}), sets.Call([]int{2, 1, 2}),
			sets.Call([]int{1, 2, 4, 8}), sets.Call(sets.From(16, func(int) int { return 7 })),
			sets.Call(sets.From(16, func(i int) int { return 1 << i })),
		}
		for _, n := range []int{2, 5, 8, 12, 16} {
			inputs = append(inputs, sets.Call(sets.List(random, n, 1, 100_000)))
		}
		return inputs
	},
	"split-array-with-same-average": func(random func() float64) []string {
		out := []string{
			"[[0]]",
			"[[5,5]]",
			"[[1,3]]",
			"[[0,0,0,0]]",
			"[[1,2,3,4]]",
			"[[6,8,18,3,1]]",
		}
		for _, n := range []int{6, 12, 18, 22, 26} {
			out = append(out, sets.Call(sets.List(random, n, 0, 10_000)))
		}
		// Guaranteed solvable 26-element case: two identical halves.
		half := sets.List(random, 13, 1, 500)
		twin := slices.Concat(half, half)
		out = append(out, sets.Call(twin))
		return out
	},
	"cf-1006-f": func(random func() float64) []string {
		out := []string{
			"1 1 5\n5\n",
			"1 1 5\n4\n",
			"1 4 7\n1 2 4 0\n",
			"4 1 3\n1\n2\n0\n0\n",
			"2 2 1000000000000000000\n1000000000000000000 0\n0 0\n",
		}
		for _, cfg := range [][3]int{{3, 3, 15}, {4, 5, 31}, {6, 6, 7}, {8, 8, 3}, {10, 10, 15}, {12, 12, 3}} {
			n, m, lim := cfg[0], cfg[1], cfg[2]
			var b strings.Builder
			fmt.Fprintf(&b, "%d %d %d\n", n, m, sets.Between(random, 0, lim))
			for range n {
				b.WriteString(sets.Join(sets.List(random, m, 0, lim)) + "\n")
			}
			out = append(out, b.String())
		}
		return out
	},
	"maximum-xor-of-subsequences": func(random func() float64) []string {
		out := []string{
			"[[0,0]]",
			"[[0,1000000000]]",
			"[[1,2,4,8,16]]",
			"[[7,7,7,7]]",
			"[[5,2,3]]",
		}
		for _, n := range []int{5, 25, 200, 1500, 8000, 20_000} {
			out = append(out, sets.Call(sets.List(random, n, 0, 1_000_000_000)))
		}
		return out
	},
	"cf-1101-g": func(random func() float64) []string {
		out := []string{
			"1\n0\n",
			"1\n1000000000\n",
			"2\n5 5\n",
			"4\n1 2 4 8\n",
			"5\n0 0 0 0 0\n",
		}
		for _, cfg := range [][2]int{{10, 15}, {50, 63}, {400, 1023}, {2000, 1_000_000}, {10_000, 1_000_000_000}, {25_000, 1_000_000_000}} {
			n, lim := cfg[0], cfg[1]
			out = append(out, fmt.Sprintf("%d\n%s\n", n, sets.Join(sets.List(random, n, 0, lim))))
		}
		return out
	},
}
