package modular

import (
	"math"
	"slices"
	"strconv"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

// The hidden tests of the set "modular-arithmetic". Each generator gives the edge cases of the statement, then random medium inputs, then the inputs at the maximum sizes.
// A call input is a Python literal list of the arguments. JSON of integers is a Python literal too.

// shuffle puts the values of a in a random order (Fisher-Yates).
func shuffle[T any](random func() float64, a []T) {
	for i := len(a) - 1; i > 0; i-- {
		j := sets.Between(random, 0, i)
		a[i], a[j] = a[j], a[i]
	}
}

// block writes a Codeforces array to stdin: the length is on one line, and the numbers are on the next line. A multi-test input starts with the count of the tests.
func block(a []int) string { return strconv.Itoa(len(a)) + "\n" + sets.Join(a) + "\n" }

// pairs returns n numbers in [-10^9, 10^9] in a random order. They make n / 2 pairs, and the sum of each pair divides by k.
func pairs(random func() float64, n, k int) []int {
	a := make([]int, 0, n)
	for range n / 2 {
		x := sets.Between(random, -1e9, 1e9)
		r := remainder(-x, k)
		a = append(a, x, k*sets.Between(random, -((1e9+r)/k), (1e9-r)/k)+r)
	}
	shuffle(random, a)
	return a
}

// broken changes one number of a by 1. For k >= 2 the number goes to another class of remainders, and the answer of LeetCode 1497 becomes False.
func broken(random func() float64, a []int) []int {
	a = slices.Clone(a)
	i := sets.Between(random, 0, len(a)-1)
	if a[i] == 1e9 {
		a[i]--
	} else {
		a[i]++
	}
	return a
}

// line writes the numbers of one input line.
func line(values ...int) string { return sets.Join(values) + "\n" }

// digits returns the n decimal digits of a random positive number without leading zeros.
func digits(random func() float64, n int) []int {
	d := sets.List(random, n, 0, 9)
	d[0] = sets.Between(random, 1, 9)
	return d
}

// four returns n random items [a, b, c, m] of LeetCode 2961 with values from 1 to 1000. A value of fixed replaces the random value at its place.
func four(random func() float64, n int, fixed map[int]int) [][]int {
	return sets.From(n, func(int) []int {
		v := sets.List(random, 4, 1, 1000)
		for i, x := range fixed {
			v[i] = x
		}
		return v
	})

}

// divisible writes one test of Codeforces 1931D: the line n x y, then the numbers.
func divisible(x, y int, a []int) string {
	return strconv.Itoa(len(a)) + " " + strconv.Itoa(x) + " " + strconv.Itoa(y) + "\n" + sets.Join(a) + "\n"
}

// Generators are the hidden test generators of the tasks by problem slug.
var Generators = map[string]sets.Generator{
	"binary-prefix-divisible-by-5": func(random func() float64) []string {
		// The full number x without % has up to 10^5 binary digits. The statement limit lets it pass, so the tests check only the answers.
		return sets.Calls(slices.Concat(
			[][]any{{[]int{0}}, {[]int{1}}, {[]int{1, 0, 1, 0}}, {slices.Repeat([]int{1}, 20)}, {slices.Repeat([]int{0}, 50)}, {sets.From(31, func(i int) int { return 1 - i%2 })}},
			sets.From(4, func(i int) []any { return []any{sets.List(random, []int{100, 1000, 10000, 50000}[i], 0, 1)} }),
			[][]any{{sets.List(random, 100000, 0, 1)}, {slices.Repeat([]int{1}, 100000)}},
		))

	},
	"cf-1490-b": func(random func() float64) []string {
		// All numbers of one class need 2n / 3 + n / 3 = n moves. One move at a time with a recount of the Array makes 30 000 · 30 000 steps for each such test.
		return slices.Concat(
			[]string{
				"4\n6\n0 2 5 5 4 8\n6\n2 0 2 1 0 0\n9\n7 1 3 4 2 10 3 9 6\n6\n0 1 2 3 4 5\n",
				sets.Tests([]string{block([]int{0, 0, 0}), block([]int{1, 1, 1}), block([]int{2, 2, 2})}),
				sets.Tests([]string{block([]int{100, 100, 99})}),
				sets.Tests([]string{block([]int{100, 100, 100})}),
				sets.Tests([]string{block([]int{0, 1, 2, 3, 4, 5, 6, 7, 8})}),
			},
			[]string{
				sets.Tests(sets.From(10, func(int) string { return block(sets.List(random, 3*sets.Between(random, 1, 10), 0, 100)) })),
				sets.Tests(sets.From(100, func(int) string { return block(sets.List(random, 3*sets.Between(random, 1, 100), 0, 100)) })),
				sets.Tests([]string{block(sets.From(300, func(int) int { return 3*sets.Between(random, 0, 33) + 1 }))}),
				sets.Tests(sets.From(10000, func(int) string { return block(sets.List(random, 15, 0, 100)) })),
			},
			[]string{
				sets.Tests(sets.From(5, func(int) string {
					return block(sets.From(30000, func(int) int { return 3 * sets.Between(random, 0, 33) }))
				})),

				sets.Tests(sets.From(5, func(int) string { return block(sets.List(random, 30000, 0, 100)) })),
				sets.Tests([]string{block(sets.From(30000, func(int) int { return 3*sets.Between(random, 0, 32) + 2 }))}),
			},
		)
	},
	"check-if-array-pairs-are-divisible-by-k": func(random func() float64) []string {
		// A search of a partner for each number makes about n² / 2 = 5 · 10^9 checks at n = 10^5.
		k := sets.Between(random, 2, 100)
		medium := pairs(random, 1000, k)
		return sets.Calls(slices.Concat(
			[][]any{{[]int{1, 2, 3, 4, 5, 10, 6, 7, 8, 9}, 5}, {[]int{1, 2, 3, 4, 5, 6}, 7}, {[]int{1, 2, 3, 4, 5, 6}, 10}, {[]int{-7, 5}, 1}, {slices.Repeat([]int{0}, 6), 7}, {[]int{3, 3, 3, 0, 1, 5}, 6}, {[]int{-1, -9, -2, -8, -3, -7, -5, -10}, 5}},
			[][]any{{medium, k}, {broken(random, medium), k}},
			[][]any{{pairs(random, 100000, 100000), 100000}, {sets.List(random, 100000, -1e9, 1e9), 2}, {broken(random, pairs(random, 100000, 99999)), 99999}},
		))

	},
	"subarray-sums-divisible-by-k": func(random func() float64) []string {
		// Brute Force with a running sum checks n(n + 1) / 2 = 450 015 000 Subarray at n = 30 000. Even numbers with k = 2 give this largest answer.
		return sets.Calls(slices.Concat(
			[][]any{{[]int{4, 5, 0, -2, -3, 1}, 5}, {[]int{5}, 9}, {[]int{0, 0, 0}, 2}, {slices.Repeat([]int{7}, 5), 7}, {sets.From(20, func(i int) int { return (1 - 2*(i%2)) * sets.Between(random, 1, 10000) }), sets.Between(random, 2, 20)}, {[]int{sets.Between(random, -10000, 10000)}, 10000}},
			sets.From(3, func(i int) []any {
				return []any{sets.List(random, []int{100, 1000, 10000}[i], -10000, 10000), sets.Between(random, 2, []int{20, 200, 10000}[i])}
			}),

			[][]any{{sets.From(30000, func(int) int { return 2 * sets.Between(random, -5000, 5000) }), 2}, {sets.List(random, 30000, -10000, 10000), 10000}, {slices.Repeat([]int{-10000}, 30000), 9999}},
		))

	},
	"cf-1931-d": func(random func() float64) []string {
		// A check of all pairs makes n(n - 1) / 2 = 19 999 900 000 checks at n = 2 · 10^5.
		return slices.Concat(
			[]string{
				"7\n6 5 2\n1 2 7 4 9 6\n7 9 5\n1 10 15 3 8 12 15\n9 4 10\n14 10 2 2 11 11 13 5 6\n9 5 6\n10 7 6 7 9 7 7 10 10\n9 6 2\n4 9 7 1 2 2 13 3 15\n9 2 3\n14 6 1 15 12 15 8 2 15\n10 5 7\n13 3 3 2 12 11 3 7 13 14\n",
				sets.Tests([]string{divisible(1, 1, []int{1, 1})}),
				sets.Tests([]string{divisible(2, 3, slices.Repeat([]int{sets.Between(random, 1, 1e9)}, 6))}),
				sets.Tests([]string{divisible(1e9, 1e9, []int{1e9, 1, 1e9, 999999999, 1e9})}),
				sets.Tests([]string{divisible(3, 1, []int{3, 6, 9, 12})}),
			},
			[]string{
				sets.Tests(sets.From(100, func(int) string {
					return divisible(sets.Between(random, 1, 10), sets.Between(random, 1, 10), sets.List(random, sets.Between(random, 2, 20), 1, 100))
				})),

				sets.Tests(sets.From(10, func(int) string {
					return divisible(sets.Between(random, 1, 100), sets.Between(random, 1, 100), sets.List(random, sets.Between(random, 2, 2000), 1, 1e9))
				})),

				sets.Tests(sets.From(10000, func(int) string {
					return divisible(sets.Between(random, 1, 20), sets.Between(random, 1, 20), sets.List(random, 20, 1, 1e9))
				})),
			},
			[]string{
				sets.Tests([]string{divisible(1e9, 999999999, sets.List(random, 200000, 1, 1e9))}),
				sets.Tests([]string{divisible(5, 7, sets.List(random, 200000, 1, 1e9))}),
				sets.Tests(sets.From(2, func(int) string { return divisible(2, 3, sets.List(random, 100000, 1, 1e9)) })),
			},
		)
	},
	"cf-1594-b": func(random func() float64) []string {
		// A list of the special numbers in increasing order up to the k-th makes up to 10^9 steps for each test.
		return slices.Concat(
			[]string{
				"3\n3 4\n2 12\n105 564\n",
				sets.Tests([]string{line(2, 1)}),
				sets.Tests([]string{line(2, 1e9)}),
				sets.Tests([]string{line(10, 7)}),
				sets.Tests([]string{line(10, 8)}),
				sets.Tests([]string{line(1e9, 1e9)}),
				sets.Tests([]string{line(1e9, 1<<29)}),
				sets.Tests([]string{line(1e9, 999999999)}),
			},
			[]string{sets.Tests(sets.From(100, func(int) string { return line(sets.Between(random, 2, 10), sets.Between(random, 1, 1000)) }))},
			[]string{
				sets.Tests(sets.From(10000, func(int) string { return line(sets.Between(random, 2, 1e9), sets.Between(random, 1, 1e9)) })),
				sets.Tests(sets.From(10000, func(int) string { return line(2, sets.Between(random, 1, 1e9)) })),
				sets.Tests(sets.From(10000, func(int) string { return line(sets.Between(random, 2, 1e9), 1<<29-1) })),
			},
		)
	},
	"double-modular-exponentiation": func(random func() float64) []string {
		// a ** b has at most 3001 digits here, so the exact power is fast too. The tests check the answers and the order of the two remainders.
		return sets.Calls(slices.Concat(
			[][]any{
				{[][]int{{2, 3, 3, 10}, {3, 3, 3, 1}, {6, 1, 1, 4}}, 2},
				{[][]int{{39, 3, 1000, 1000}}, 17},
				{four(random, 5, map[int]int{3: 1}), 0},
				{four(random, 5, nil), 1000},
				{slices.Repeat([][]int{{1000, 1000, 1000, 1000}}, 3), 0},
				{sets.From(20, func(i int) []int {
					return []int{10*sets.Between(random, 1, 99) + []int{0, 1, 5, 6}[i%4], sets.Between(random, 1, 1000), sets.Between(random, 1, 1000), sets.Between(random, 1, 10)}
				}),

					sets.Between(random, 0, 9)},
			},
			[][]any{
				{four(random, 10, nil), sets.Between(random, 0, 9)},
				{four(random, 30, nil), 1},
				{four(random, 50, map[int]int{3: 10}), sets.Between(random, 0, 9)},
			},
			[][]any{
				{slices.Repeat([][]int{{1000, 1000, 1000, 1000}}, 100), 0},
				{four(random, 100, nil), 1000},
				{four(random, 100, map[int]int{0: 2}), sets.Between(random, 0, 9)},
			},
		))

	},
	"count-good-numbers": func(random func() float64) []string {
		// A loop of n multiplications makes 10^15 steps at the largest n.
		return sets.Calls(slices.Concat(
			[][]any{{1}, {2}, {3}, {4}, {50}},
			sets.From(4, func(int) []any { return []any{sets.Between(random, 1e6, 1e15)} }),
			[][]any{{1 << 49}, {1e15 - 1}, {1e15}},
		))

	},
	"super-pow": func(random func() float64) []string {
		// A loop up to the exponent makes up to 10^2000 steps. The int of the digits with pow is fast too: the exponent has about 6644 binary digits.
		return sets.Calls(slices.Concat(
			[][]any{{2, []int{3}}, {2, []int{1, 0}}, {1, []int{4, 3, 3, 8, 5, 2}}, {1337, digits(random, 5)}, {1338, digits(random, 5)}, {2674, digits(random, 5)}},
			sets.From(3, func(i int) []any {
				return []any{sets.Between(random, 1, math.MaxInt32), digits(random, []int{10, 100, 1000}[i])}
			}),

			[][]any{{sets.Between(random, 1, math.MaxInt32), digits(random, 2000)}, {math.MaxInt32, slices.Repeat([]int{9}, 2000)}, {2, append([]int{1}, make([]int, 1999)...)}},
		))

	},
	"cf-1236-b": func(random func() float64) []string {
		// A loop of n or m multiplications makes up to 10^9 steps. 2 has the order 500 000 003 by the modulus 10^9 + 7, so m = 500 000 003 gives 2^m - 1 = 0.
		return slices.Concat(
			[]string{line(1, 3), line(2, 2), line(1, 1), line(5, 2), line(1, 500000003)},
			sets.From(4, func(int) string { return line(sets.Between(random, 1, 1e9), sets.Between(random, 1, 1e9)) }),
			[]string{line(1e9, 1), line(1, 1e9), line(1e9, 1e9)},
		)
	},
	"prime-arrangements": func(random func() float64) []string {
		// Backtracking over all n! Permutations stops working at n ≥ 13. The limit n ≤ 100 lets each correct method pass, so the tests check the answers.
		return sets.Calls(slices.Concat(
			[][]any{{1}, {2}, {3}, {4}, {5}, {10}, {23}, {97}},
			sets.From(3, func(int) []any { return []any{sets.Between(random, 11, 96)} }),
			[][]any{{98}, {99}, {100}},
		))

	},
	"cf-2008-f": func(random func() float64) []string {
		// A check of all pairs makes n(n - 1) / 2 = 19 999 900 000 products at n = 2 · 10^5. 10^9 = M - 7, so the product of two values 10^9 gives 49.
		return slices.Concat(
			[]string{
				"3\n3\n3 2 3\n4\n2 2 2 4\n5\n1 2 3 4 5\n",
				sets.Tests([]string{block([]int{0, 0})}),
				sets.Tests([]string{block([]int{1e9, 1e9})}),
				sets.Tests([]string{block([]int{1, 1, 2})}),
				sets.Tests([]string{block([]int{0, 1e9, 0, 1e9})}),
			},
			[]string{
				sets.Tests(sets.From(100, func(int) string { return block(sets.List(random, sets.Between(random, 2, 20), 0, 10)) })),
				sets.Tests(sets.From(10, func(int) string { return block(sets.List(random, sets.Between(random, 2, 2000), 0, 1e9)) })),
				sets.Tests(sets.From(2, func(int) string {
					a := slices.Concat(make([]int, 500), sets.List(random, 500, 1, 1e9))
					shuffle(random, a)
					return block(a)
				})),

				sets.Tests(sets.From(10000, func(int) string { return block(sets.List(random, 20, 0, 1e9)) })),
			},
			[]string{
				sets.Tests([]string{block(sets.List(random, 200000, 0, 1e9))}),
				sets.Tests([]string{block(sets.List(random, 200000, 1e9-10, 1e9))}),
				sets.Tests([]string{block(slices.Repeat([]int{1e9}, 200000))}),
			},
		)
	},
	"cf-1569-c": func(random func() float64) []string {
		// The exact n! by a loop of multiplications takes seconds at n = 2 · 10^5, but math.factorial passes. The n = 13 test and the k = 5 test reject the integer division of the remainder n! % M by k + 1.
		// uniqueMax returns one test with one maximum top, k numbers top - 1 and n - k - 1 random numbers below top - 1, in a random order.
		uniqueMax := func(n, top, k int) string {
			a := slices.Concat([]int{top}, slices.Repeat([]int{top - 1}, k), sets.List(random, n-k-1, 1, top-2))
			shuffle(random, a)
			return block(a)
		}
		return slices.Concat(
			[]string{
				"4\n2\n1 2\n3\n5 5 5\n4\n1 3 3 7\n6\n3 4 2 1 3 3\n",
				sets.Tests([]string{block([]int{7, 7})}),
				sets.Tests([]string{block([]int{1, 1, 3})}),
				sets.Tests([]string{block([]int{2, 2, 3})}),
				sets.Tests([]string{block([]int{1e9, 999999999, 1, 1, 1})}),
				sets.Tests([]string{block(slices.Concat([]int{5, 4, 4, 4}, slices.Repeat([]int{1}, 9)))}),
			},
			[]string{
				sets.Tests(sets.From(100, func(int) string { return block(sets.List(random, sets.Between(random, 2, 8), 1, 5)) })),
				sets.Tests(sets.From(10000, func(int) string { return block(sets.List(random, 20, 1, 4)) })),
				sets.Tests(sets.From(2, func(int) string { return block(sets.List(random, 100000, 1, 1e9)) })),
			},
			[]string{
				sets.Tests([]string{uniqueMax(200000, 1e9, 5)}),
				sets.Tests([]string{block(slices.Concat([]int{1e9, 1e9}, sets.List(random, 199998, 1, 1e9)))}),
				sets.Tests([]string{uniqueMax(200000, 1e9, 199999)}),
			},
		)
	},
	"count-anagrams": func(random func() float64) []string {
		// Backtracking over the orders of the letters stops working at once. The exact math.factorial with the integer division takes about 0.4 s in CPython at n = 10^5 and passes, so the tests check the answers.
		alphabet := []byte("abcdefghijklmnopqrstuvwxyz")
		// word returns n random letters from the first letters of the alphabet.
		word := func(n, letters int) string {
			return string(sets.From(n, func(int) byte { return alphabet[sets.Between(random, 0, letters-1)] }))
		}
		// words returns random words of length 1 to longest with one space between them, with a total length of at most n.
		words := func(n, longest, letters int) string {
			var parts []string
			for size := 0; ; {
				w := word(sets.Between(random, 1, longest), letters)
				if size+len(w)+len(parts) > n {
					return strings.Join(parts, " ")
				}
				size += len(w)
				parts = append(parts, w)
			}
		}
		letters := slices.Clone(alphabet)
		shuffle(random, letters)
		return sets.Calls(slices.Concat(
			[][]any{{"too hot"}, {"aa"}, {"a"}, {"abc def"}, {"aab bba ccc"}, {strings.Repeat("a", 15) + strings.Repeat("b", 15)}, {string(letters)}},
			[][]any{{words(9999, 1, 26)}, {words(10000, 10, 3)}, {words(30000, 100, 26)}},
			[][]any{
				{word(100000, 2)},
				{word(100000, 26)},
				{strings.Join(sets.From(5, func(int) string { return word(19999, 26) }), " ")},
			},
		))

	},
	"cf-2025-b": func(random func() float64) []string {
		// t random pairs with n in [lo, hi] and k in [1, min(n - 1, top)]. The table of the wrong formula up to n = 10^5 has about 5 · 10^9 values.
		pairs := func(t, lo, hi, top int) string {
			n := sets.List(random, t, lo, hi)
			k := sets.From(t, func(i int) int { return sets.Between(random, 1, min(n[i]-1, top)) })
			return strconv.Itoa(t) + "\n" + sets.Join(n) + "\n" + sets.Join(k) + "\n"
		}
		last := sets.List(random, 80000, 2, 1e5)
		before := sets.From(len(last), func(i int) int { return last[i] - 1 })
		return slices.Concat(
			[]string{"7\n2 5 5 100000 100000 100000 100000\n1 2 3 1 33333 66666 99999\n", "1\n2\n1\n", "3\n3 4 4\n2 1 3\n", "2\n31 31\n30 29\n", "3\n6 6 6\n3 4 5\n", "1\n100000\n99999\n"},
			[]string{pairs(100, 2, 1e5, 1e5), pairs(1000, 2, 1e5, 1e5), pairs(1e4, 2, 50, 50)},
			// A random answer has up to 10 digits, so 8 · 10^4 such pairs keep the answer below 1,000,000 characters. The answers for k <= 16 have at most 5 digits.
			[]string{pairs(80000, 2, 1e5, 1e5), "80000\n" + sets.Join(last) + "\n" + sets.Join(before) + "\n", pairs(1e5, 2, 1e5, 16)},
		)
	},
	"find-the-n-th-value-after-k-seconds": func(random func() float64) []string {
		// Simulation with % after each addition makes (n - 1) · k additions, at most 999 000. The statement limits let it pass.
		return slices.Concat(
			[]string{sets.Call(4, 5), sets.Call(5, 3), sets.Call(1, 1), sets.Call(1, 1000), sets.Call(1000, 1), sets.Call(2, 2)},
			sets.From(4, func(int) string { return sets.Call(sets.Between(random, 2, 1000), sets.Between(random, 2, 1000)) }),
			[]string{sets.Call(999, 1000), sets.Call(1000, 1000)},
		)
	},
	"number-of-ways-to-reach-a-position-after-exactly-k-steps": func(random func() float64) []string {
		// A random start and end, and a random k = d + 2j >= 1 for the distance d. The answer is not 0.
		reachable := func() string {
			start, end := sets.Between(random, 1, 1000), sets.Between(random, 1, 1000)
			d := max(start-end, end-start)
			return sets.Call(start, end, d+2*sets.Between(random, max(0, 1-d), (1000-d)/2))
		}
		// Backtracking over the 2^k paths is rejected at k = 1000.
		return slices.Concat(
			[]string{sets.Call(1, 2, 3), sets.Call(2, 5, 10), sets.Call(5, 5, 2), sets.Call(1, 1000, 999), sets.Call(7, 3, 6), sets.Call(1000, 1, 1), sets.Call(1, 1, 1)},
			sets.From(3, func(int) string { return reachable() }),
			[]string{sets.Call(500, 500, 1000), sets.Call(1, 1000, 1000), sets.Call(400, 600, 1000)},
		)
	},
	"number-of-sets-of-k-non-overlapping-line-segments": func(random func() float64) []string {
		// Dynamic Programming over the points and the segments without Prefix Sum makes O(n^2 * k) steps, about 5 · 10^8 at n = 1000 and k = 500.
		return slices.Concat(
			[]string{sets.Call(4, 2), sets.Call(3, 1), sets.Call(30, 7), sets.Call(2, 1), sets.Call(5, 4), sets.Call(1000, 1), sets.Call(1000, 999)},
			sets.From(3, func(int) string {
				n := sets.Between(random, 2, 1000)
				return sets.Call(n, sets.Between(random, 1, n-1))
			}),

			[]string{sets.Call(1000, 500), sets.Call(1000, 333)},
		)
	},
	"cf-1081-c": func(random func() float64) []string {
		// Brute Force over the m^n colorings is rejected. Dynamic Programming f[i][j] in O(nk) passes at the statement limits.
		return slices.Concat(
			[]string{"3 3 0\n", "3 2 1\n", "1 1 0\n", "2000 1 0\n", "2000 1 1\n", "4 3 2\n"},
			sets.From(3, func(int) string {
				n := sets.Between(random, 1, 2000)
				return line(n, sets.Between(random, 1, 2000), sets.Between(random, 0, n-1))
			}),

			[]string{"2000 2 1999\n", "2000 2000 1000\n", "2000 2000 1999\n"},
		)
	},
}
