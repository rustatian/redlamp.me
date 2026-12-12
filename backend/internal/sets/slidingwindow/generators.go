package slidingwindow

import (
	"fmt"
	"slices"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

// The hidden tests of the set "sliding-window". Each generator gives the edge cases of the statement, then random medium inputs, then the inputs at the maximum sizes.
// A call input is a Python literal list of the arguments. JSON of integers and lowercase words is a Python literal too.

// bits returns n random values 0 or 1. A value is 1 with the chance one.
func bits(random func() float64, n int, one float64) []int {
	return sets.From(n, func(int) int {
		if random() < one {
			return 1
		}
		return 0
	})
}

// A random string of n letters of alphabet.
func word(random func() float64, n int, alphabet string) string {
	return string(sets.From(n, func(int) byte { return alphabet[sets.Between(random, 0, len(alphabet)-1)] }))
}

// stripe writes one test of Codeforces 1690D: n and k, then n cells. A cell is W with the chance white.
func stripe(random func() float64, n, k int, white float64) string {
	cells := sets.From(n, func(int) byte {
		if random() < white {
			return 'W'
		}
		return 'B'
	})

	return fmt.Sprintf("%d %d\n%s\n", n, k, cells)
}

// lecture writes the input of Codeforces 961B: n and k, the theorems a, then the awake minutes t.
func lecture(k int, a, t []int) string {
	return fmt.Sprintf("%d %d\n%s\n%s\n", len(a), k, sets.Join(a), sets.Join(t))
}

// binaryDeque writes one test of Codeforces 1692E: n and s, then the n numbers a.
func binaryDeque(s int, a []int) string {
	return fmt.Sprintf("%d %d\n%s\n", len(a), s, sets.Join(a))
}

// skiResort writes one test of Codeforces 1840C: n, k and q, then the n temperatures a.
func skiResort(k, q int, a []int) string {
	return fmt.Sprintf("%d %d %d\n%s\n", len(a), k, q, sets.Join(a))
}

// goodSubarrays writes one test of Codeforces 1736C1: n, then the n numbers a.
func goodSubarrays(a []int) string {
	return fmt.Sprintf("%d\n%s\n", len(a), sets.Join(a))
}

// countOnes returns the count of the values 1 in a list of the values 0 and 1.
func countOnes(a []int) int {
	count := 0
	for _, x := range a {
		if x == 1 {
			count++
		}
	}
	return count
}

// Generators are the hidden test generators of the tasks by problem slug.
var Generators = map[string]sets.Generator{
	"cf-1690-d": func(random func() float64) []string {
		// All cells are W except one B.
		white := []byte(strings.Repeat("W", 2e5))
		white[sets.Between(random, 0, 2e5-1)] = 'B'
		return slices.Concat(
			[]string{"1\n1 1\nW\n", "1\n1 1\nB\n", "1\n10 5\nBBBBBBBBBB\n", "1\n8 8\nWWWWWWWW\n"},
			sets.From(5, func(int) string {
				return sets.Tests(sets.From(sets.Between(random, 50, 200), func(int) string {
					n := sets.Between(random, 1, 60)
					return stripe(random, n, sets.Between(random, 1, n), []float64{0.2, 0.5, 0.8}[sets.Between(random, 0, 2)])
				}))

			}),

			// A new count of each window for n = 2 · 10^5 and k = 10^5 reads (n - k + 1) · k ≈ 10^10 cells.
			[]string{
				sets.Tests(sets.From(1e4, func(int) string { return stripe(random, 20, sets.Between(random, 1, 20), 0.5) })),
				sets.Tests([]string{stripe(random, 2e5, 1e5, 0.5)}),
				sets.Tests([]string{stripe(random, 2e5, 2e5-1, 0.5)}),
				sets.Tests([]string{fmt.Sprintf("200000 1\n%s\n", white)}),
			},
		)
	},
	"contains-duplicate-ii": func(random func() float64) []string {
		// n different values with one equal pair at the distance gap.
		pair := func(gap int) []int {
			a := sets.Distinct(random, 1e5, -1e9, 1e9)
			i := sets.Between(random, 0, len(a)-1-gap)
			a[i+gap] = a[i]
			return a
		}
		return sets.Calls(slices.Concat(
			[][]any{{[]int{5}, 0}, {[]int{5}, 100000}, {[]int{7, 7}, 1}, {[]int{5, 6, 5}, 1}},
			sets.From(4, func(i int) []any {
				hi := []int{5, 50}[i%2]
				return []any{sets.List(random, sets.Between(random, 100, 1000), -hi, hi), sets.Between(random, 0, 20)}
			}),

			[][]any{{sets.Distinct(random, 1e5, -1e9, 1e9), 100000}, {pair(50000), 50000}, {pair(50001), 50000}, {sets.List(random, 1e5, 1, 1000), 0}},
		))

	},
	"find-all-anagrams-in-a-string": func(random func() float64) []string {
		s := word(random, 3e4, "abcdefghijklmnopqrstuvwxyz")
		at := sets.Between(random, 0, 3e4-300)
		return sets.Calls(slices.Concat(
			[][]any{{"a", "a"}, {"a", "b"}, {"ab", "abc"}, {"ba", "ab"}},
			sets.From(4, func(i int) []any {
				alphabet := []string{"ab", "abc"}[i%2]
				return []any{word(random, sets.Between(random, 100, 2000), alphabet), word(random, sets.Between(random, 1, 10), alphabet)}
			}),

			[][]any{{word(random, 3e4, "ab"), word(random, 15000, "ab")}, {s, s[at : at+300]}, {strings.Repeat("a", 3e4), strings.Repeat("a", 15000)}},
		))

	},
	"maximum-sum-of-distinct-subarrays-with-length-k": func(random func() float64) []string {
		return sets.Calls(slices.Concat(
			[][]any{{[]int{1}, 1}, {[]int{2, 2}, 1}, {[]int{1, 1}, 2}, {[]int{100000, 99999, 100000}, 2}},
			sets.From(4, func(int) []any {
				return []any{sets.List(random, sets.Between(random, 50, 2000), 1, 20), sets.Between(random, 1, 8)}
			}),

			[][]any{{sets.List(random, 1e5, 1, 1e5), 300}, {sets.Permutation(random, 1e5), 50000}, {sets.List(random, 1e5, 1, 1000), 2000}, {sets.List(random, 1e5, 1, 1e5), 100000}},
		))

	},
	"cf-961-b": func(random func() float64) []string {
		medium := func(int) string {
			n := sets.Between(random, 50, 2000)
			return lecture(sets.Between(random, 1, n), sets.List(random, n, 1, 1e4), bits(random, n, 0.5))
		}
		// t = 1, except one block of 30 000 sleep minutes.
		block := slices.Repeat([]int{1}, 1e5)
		at := sets.Between(random, 0, 1e5-3e4)
		for i := at; i < at+3e4; i++ {
			block[i] = 0
		}
		return slices.Concat(
			[]string{"1 1\n1\n1\n", "1 1\n7\n0\n", lecture(5, sets.List(random, 5, 1, 1e4), make([]int, 5)), lecture(1, sets.List(random, 5, 1, 1e4), slices.Repeat([]int{1}, 5))},
			sets.From(4, medium),
			// A new sum of each of the 50 001 windows of 50 000 minutes makes 2.5 · 10^9 additions.
			[]string{
				lecture(5e4, sets.List(random, 1e5, 1, 1e4), bits(random, 1e5, 0.5)), lecture(1, sets.List(random, 1e5, 1, 1e4), bits(random, 1e5, 0.5)),
				lecture(1e5, sets.List(random, 1e5, 1, 1e4), bits(random, 1e5, 0.5)), lecture(3e4, sets.List(random, 1e5, 1, 1e4), block),
			},
		)
	},
	"max-consecutive-ones": func(random func() float64) []string {
		ones := slices.Repeat([]int{1}, 1e5)
		middle := slices.Clone(ones)
		middle[5e4] = 0
		return sets.Calls(slices.Concat(
			[][]any{{[]int{0}}, {[]int{1}}, {[]int{0, 0, 0}}, {slices.Repeat([]int{1}, 10)}},
			sets.From(4, func(i int) []any {
				return []any{bits(random, sets.Between(random, 100, 5000), []float64{0.3, 0.7, 0.95}[i%3])}
			}),

			[][]any{{ones}, {bits(random, 1e5, 0.5)}, {middle}, {sets.From(1e5, func(i int) int { return 1 - i%2 })}},
		))

	},
	"max-consecutive-ones-iii": func(random func() float64) []string {
		return sets.Calls(slices.Concat(
			[][]any{{[]int{0}, 0}, {[]int{0}, 1}, {[]int{1}, 0}, {[]int{0, 0, 0, 0}, 0}},
			sets.From(5, func(int) []any {
				n := sets.Between(random, 100, 5000)
				return []any{bits(random, n, random()), sets.Between(random, 0, n/10)}
			}),

			[][]any{{bits(random, 1e5, 0.5), 1000}, {make([]int, 1e5), 50000}, {bits(random, 1e5, 0.5), 0}, {bits(random, 1e5, 0.9), 100000}},
		))

	},
	"fruit-into-baskets": func(random func() float64) []string {
		return sets.Calls(slices.Concat(
			[][]any{{[]int{0}}, {[]int{0, 1}}, {[]int{0, 1, 2}}, {[]int{1, 1, 1}}},
			sets.From(4, func(int) []any {
				return []any{sets.List(random, sets.Between(random, 100, 5000), 0, []int{2, 3, 5}[sets.Between(random, 0, 2)])}
			}),

			[][]any{
				{sets.List(random, 1e5, 0, 1)}, {sets.List(random, 1e5, 0, 2)}, {sets.List(random, 1e5, 0, 1e5-1)},

				{sets.From(1e5, func(i int) int { return i/50000*2 + i%2 })},
			},
		))

	},
	"cf-1692-e": func(random func() float64) []string {
		// A test with s from 1 to the count of ones + 1. Only s above the count of ones gives -1.
		test := func(n int, one float64) string {
			a := bits(random, n, one)
			return binaryDeque(sets.Between(random, 1, countOnes(a)+1), a)
		}
		medium := func(int) string {
			return sets.Tests(sets.From(100, func(int) string { return test(sets.Between(random, 1, 40), random()) }))
		}
		half := bits(random, 2e5, 0.5)
		// Ones only in the first and the last 1000 places: the answer removes elements at both ends.
		ends := make([]int, 2e5)
		for i := range 1000 {
			ends[i], ends[2e5-1-i] = 1, 1
		}
		return slices.Concat(
			[]string{"1\n1 1\n0\n", "1\n1 1\n1\n", "1\n3 3\n1 1 1\n", "1\n4 2\n1 1 1 1\n"},
			sets.From(4, medium),
			// Each pair of the removal counts at the two ends makes about 2 · 10^10 pairs for n = 2 · 10^5.
			[]string{
				sets.Tests([]string{binaryDeque(countOnes(half)/2, half)}),
				sets.Tests([]string{binaryDeque(1, slices.Repeat([]int{1}, 2e5))}),
				sets.Tests(sets.From(1e4, func(int) string { return test(20, 0.5) })),
				sets.Tests([]string{binaryDeque(1000, ends)}),
			},
		)
	},
	"minimum-window-substring": func(random func() float64) []string {
		// s has one Z among 3 to 6 lowercase letters, t has the Z and up to 4 more letters. A draw whose shortest window text is not unique is drawn again.
		medium := func(int) []any {
			for {
				alphabet := "abcdef"[:sets.Between(random, 3, 6)]
				s := []byte(word(random, sets.Between(random, 50, 2000), alphabet))
				s[sets.Between(random, 0, len(s)-1)] = 'Z'
				t := "Z" + word(random, sets.Between(random, 0, 4), alphabet)
				if _, _, count := shortestWindow(string(s), t); count == 1 {
					return []any{string(s), t}
				}
			}
		}
		// A, B and C once each in a block of 10 letters.
		abc := []byte(word(random, 1e5, "abcdefghijklmnopqrstuvwxyz"))
		at := sets.Between(random, 0, 1e5-10)
		for i, place := range sets.Permutation(random, 10)[:3] {
			abc[at+place-1] = "ABC"[i]
		}
		// Two letters z once in a String of the letters a..y.
		zz := []byte(word(random, 1e5, "abcdefghijklmnopqrstuvwxy"))
		at = sets.Between(random, 0, 1e5-2)
		zz[at], zz[at+1] = 'z', 'z'
		all := word(random, 1e5, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
		shuffled := make([]byte, 1e5)
		for i, j := range sets.Permutation(random, 1e5) {
			shuffled[i] = all[j-1]
		}
		return sets.Calls(slices.Concat(
			[][]any{{"a", "b"}, {"ab", "ba"}, {"aa", "aa"}, {"ABC", "abc"}},
			sets.From(4, medium),

			[][]any{
				{string(abc), "CAB"}, {strings.Repeat("a", 5e4) + "b" + strings.Repeat("c", 5e4-1), "aab"},
				{all, string(shuffled)}, {string(zz), "zz"},
			},
		))

	},
	"cf-1840-c": func(random func() float64) []string {
		// A test of n days with the values and q in [-5, 5].
		small := func(n int) string {
			return skiResort(sets.Between(random, 1, n), sets.Between(random, -5, 5), sets.List(random, n, -5, 5))
		}
		q := sets.Between(random, -1e9, 1e9)
		return slices.Concat(
			[]string{"1\n1 1 5\n5\n", "1\n1 1 4\n5\n", "1\n3 3 0\n0 0 0\n", "1\n3 1 -1000000000\n1000000000 -1000000000 1000000000\n"},
			sets.From(4, func(int) string {
				return sets.Tests(sets.From(100, func(int) string { return small(sets.Between(random, 1, 30)) }))
			}),

			// A check of each pair of borders makes about 2 · 10^10 checks for n = 2 · 10^5.
			[]string{
				sets.Tests([]string{skiResort(1, q, slices.Repeat([]int{q}, 2e5))}),

				sets.Tests([]string{skiResort(1000, 999000000, sets.List(random, 2e5, -1e9, 1e9))}),
				sets.Tests(sets.From(1e4, func(int) string { return small(20) })),
				sets.Tests([]string{skiResort(1e5, 1e9, sets.List(random, 2e5, -1e9, 1e9))}),
			},
		)
	},
	"subarray-product-less-than-k": func(random func() float64) []string {
		return sets.Calls(slices.Concat(
			[][]any{{[]int{1}, 0}, {[]int{1}, 2}, {[]int{1000}, 1000000}, {[]int{1000, 1000}, 1000000}},
			sets.From(4, func(int) []any {
				return []any{sets.List(random, sets.Between(random, 100, 3000), 1, 10), sets.Between(random, 0, 1e4)}
			}),

			[][]any{
				{slices.Repeat([]int{1}, 3e4), 1000000},
				{sets.From(3e4, func(int) int { return []int{1, 1, 1, 2}[sets.Between(random, 0, 3)] }), 1000000},
				{sets.List(random, 3e4, 1, 1000), 1000000},
				{sets.List(random, 3e4, 1, 1000), 1},
			},
		))

	},
	"number-of-substrings-containing-all-three-characters": func(random func() float64) []string {
		return sets.Calls(slices.Concat(
			[][]any{{"abc"}, {"cba"}, {"aab"}, {"abcc"}},
			sets.From(4, func(int) []any { return []any{word(random, sets.Between(random, 100, 5000), "abc")} }),

			[][]any{
				{word(random, 5e4, "abc")},
				{strings.Repeat("a", 49998) + "bc"},
				{strings.Repeat("abc", 16666) + "ab"},
				{strings.Repeat("a", 25000) + strings.Repeat("b", 24999) + "c"},
			},
		))

	},
	"cf-1736-c1": func(random func() float64) []string {
		medium := func(int) string {
			return sets.Tests(sets.From(100, func(int) string {
				n := sets.Between(random, 1, 40)
				return goodSubarrays(sets.List(random, n, 1, n))
			}))

		}
		return slices.Concat(
			[]string{"1\n1\n1\n", "1\n2\n1 1\n", "1\n2\n2 2\n", "1\n3\n3 2 1\n"},
			sets.From(4, medium),
			// From each start, a walk to the right while the window is good makes about 2 · 10^10 steps for the first input.
			[]string{
				sets.Tests([]string{goodSubarrays(slices.Repeat([]int{2e5}, 2e5))}),
				sets.Tests([]string{goodSubarrays(sets.List(random, 2e5, 1, 2e5))}),
				sets.Tests(sets.From(2e5, func(int) string { return "1\n1\n" })),
				sets.Tests([]string{goodSubarrays(sets.List(random, 2e5, 1, 50))}),
			},
		)
	},
	"subarrays-with-k-different-integers": func(random func() float64) []string {
		return sets.Calls(slices.Concat(
			[][]any{{[]int{1}, 1}, {[]int{1, 2}, 1}, {[]int{1, 2}, 2}, {[]int{2, 2, 2}, 1}},
			sets.From(4, func(int) []any {
				return []any{sets.List(random, sets.Between(random, 100, 2000), 1, 6), sets.Between(random, 1, 6)}
			}),

			[][]any{
				{sets.List(random, 2e4, 1, 200), 100},
				{sets.List(random, 2e4, 1, 3), 2},
				{sets.Permutation(random, 2e4), 10000},
				{slices.Repeat([]int{1}, 2e4), 1},
			},
		))

	},
}
