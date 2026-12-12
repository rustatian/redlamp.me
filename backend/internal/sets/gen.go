package sets

import (
	"math"
	"strconv"
	"strings"
)

// From returns n values f(0), ..., f(n - 1).
func From[T any](n int, f func(i int) T) []T {
	values := make([]T, n)
	for i := range values {
		values[i] = f(i)
	}
	return values
}

// Between returns a random integer in [lo, hi].
func Between(random func() float64, lo, hi int) int {
	return lo + int(math.Floor(random()*float64(hi-lo+1)))
}

// List returns n random integers in [lo, hi].
func List(random func() float64, n, lo, hi int) []int {
	return From(n, func(int) int { return Between(random, lo, hi) })
}

// Calls encodes each slice of call arguments as a Python literal argument list.
func Calls(cases [][]any) []string {
	return From(len(cases), func(i int) string { return Call(cases[i]...) })
}

// Join formats numbers separated by a single space.
func Join(a []int) string {
	var text strings.Builder
	for i, x := range a {
		if i > 0 {
			text.WriteByte(' ')
		}
		text.WriteString(strconv.Itoa(x))
	}
	return text.String()
}

// Tests formats a multi-test stdio input: block count on the first line followed by the blocks.
func Tests(blocks []string) string {
	return strconv.Itoa(len(blocks)) + "\n" + strings.Join(blocks, "")
}

// Distinct returns n different random integers in [lo, hi] in draw order.
func Distinct(random func() float64, n, lo, hi int) []int {
	seen := make(map[int]bool, n)
	values := make([]int, 0, n)
	for len(values) < n {
		if x := Between(random, lo, hi); !seen[x] {
			seen[x] = true
			values = append(values, x)
		}
	}
	return values
}

// Permutation returns 1..n in a Fisher-Yates random order.
func Permutation(random func() float64, n int) []int {
	p := From(n, func(i int) int { return i + 1 })
	for i := n - 1; i > 0; i-- {
		j := Between(random, 0, i)
		p[i], p[j] = p[j], p[i]
	}
	return p
}
