package bitmasks

import (
	"math"
	"math/bits"
	"regexp"
	"strconv"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

var (
	binaryDigits = regexp.MustCompile(`^[01]{1,100}$`)
	allowedText  = regexp.MustCompile(`^[a-z]{1,26}$`)
	wordText     = regexp.MustCompile(`^[a-z]{1,10}$`)
	bracketText  = regexp.MustCompile(`^[ABC]{2,50}$`)
	nonNeg18     = regexp.MustCompile(`^(?:0|[1-9][0-9]{0,18})$`)
)

// With three letters, either only the first letter opens or only the last letter closes.
func balanced(s string, onlyOpen bool) bool {
	depth := 0
	for i := range len(s) {
		open := s[i] == s[0]
		if !onlyOpen {
			open = s[i] != s[len(s)-1]
		}
		if open {
			depth++
		} else {
			depth--
		}
		if depth < 0 {
			return false
		}
	}
	return depth == 0
}

// References check the problem constraints before computing each answer.
var References = map[string]sets.Reference{
	"number-of-even-and-odd-bits": {Arity: 1, Call: func(args []any) any {
		n := uint(sets.Int(args[0], 1, 1000))
		return sets.Py([]int{bits.OnesCount(n & 0b0101010101), bits.OnesCount(n & 0b1010101010)})
	}},
	"cf-61-a": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		a, b := r.Word(binaryDigits), r.Word(binaryDigits)
		r.End()
		sets.Need(len(a) == len(b))
		var out strings.Builder
		for i := range len(a) {
			if a[i] == b[i] {
				out.WriteByte('0')
			} else {
				out.WriteByte('1')
			}
		}
		return out.String() + "\n"
	}},
	"number-complement": {Arity: 1, Call: func(args []any) any {
		n := sets.Int(args[0], 1, math.MaxInt32)
		return sets.Py((1 << bits.Len(uint(n))) - 1 - n)
	}},
	"number-of-1-bits": {Arity: 1, Call: func(args []any) any {
		return sets.Py(bits.OnesCount(uint(sets.Int(args[0], 1, math.MaxInt32))))
	}},
	"power-of-two": {Arity: 1, Call: func(args []any) any {
		n := sets.Int(args[0], math.MinInt32, math.MaxInt32)
		return n > 0 && bits.OnesCount(uint(n)) == 1
	}},
	"minimum-bit-flips-to-convert-number": {Arity: 2, Call: func(args []any) any {
		start, goal := sets.Int(args[0], 0, 1e9), sets.Int(args[1], 0, 1e9)
		return sets.Py(bits.OnesCount(uint(start ^ goal)))
	}},
	"single-number": {Arity: 1, Call: func(args []any) any {
		counts := make(map[int]int)
		for _, x := range sets.Ints(args[0], 1, 30_000, -30_000, 30_000) {
			counts[x]++
			sets.Need(counts[x] <= 2)
		}
		single, found := 0, false
		for x, count := range counts {
			if count == 1 {
				sets.Need(!found)
				single, found = x, true
			}
		}
		sets.Need(found)
		return sets.Py(single)
	}},
	"count-the-number-of-consistent-strings": {Arity: 2, Call: func(args []any) any {
		var allowed [26]bool
		for _, c := range sets.Str(args[0], allowedText) {
			sets.Need(!allowed[c-'a'])
			allowed[c-'a'] = true
		}
		words, ok := args[1].([]any)
		sets.Need(ok && len(words) >= 1 && len(words) <= 10_000)
		total := 0
		for _, value := range words {
			word := sets.Str(value, wordText)
			if strings.IndexFunc(word, func(c rune) bool { return !allowed[c-'a'] }) == -1 {
				total++
			}
		}
		return sets.Py(total)
	}},
	"cf-1494-a": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		var out strings.Builder
		for range r.Int(1, 1000) {
			s := r.Word(bracketText)
			sets.Need(len(s)%2 == 0)
			if balanced(s, true) || balanced(s, false) {
				out.WriteString("YES\n")
			} else {
				out.WriteString("NO\n")
			}
		}
		r.End()
		return out.String()
	}},
	"count-number-of-maximum-bitwise-or-subsets": {Arity: 1, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 16, 1, 100_000)
		target := 0
		for _, x := range nums {
			target |= x
		}
		// All values are positive, so the empty selection cannot reach target.
		var count func(int, int) int
		count = func(i, value int) int {
			if value == target {
				return 1 << (len(nums) - i)
			}
			if i == len(nums) {
				return 0
			}
			return count(i+1, value) + count(i+1, value|nums[i])
		}
		return sets.Py(count(0, 0))
	}},
	"split-array-with-same-average": {Arity: 1, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 30, 0, 10_000)
		n := len(nums)
		if n == 1 {
			return false
		}
		total := 0
		for _, x := range nums {
			total += x
		}
		b := make([]int, n)
		for i, x := range nums {
			b[i] = n*x - total
		}
		mid := n / 2
		left, right := b[:mid], b[mid:]
		lNonEmpty := make(map[int]bool, 1<<len(left))
		lProper := make(map[int]bool, 1<<len(left))
		fullLeftMask := (1 << len(left)) - 1
		for mask := 1; mask <= fullLeftMask; mask++ {
			s := 0
			for i, v := range left {
				if (mask>>i)&1 == 1 {
					s += v
				}
			}
			if s == 0 {
				return true
			}
			lNonEmpty[s] = true
			if mask < fullLeftMask {
				lProper[s] = true
			}
		}
		fullRightMask := (1 << len(right)) - 1
		for mask := 1; mask <= fullRightMask; mask++ {
			s := 0
			for i, v := range right {
				if (mask>>i)&1 == 1 {
					s += v
				}
			}
			if s == 0 {
				return true
			}
			if mask == fullRightMask {
				if lProper[-s] {
					return true
				}
			} else if lNonEmpty[-s] {
				return true
			}
		}
		return false
	}},
	"cf-1006-f": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		n, m := r.Int(1, 20), r.Int(1, 20)
		readInt64 := func() int64 {
			v, err := strconv.ParseInt(r.Word(nonNeg18), 10, 64)
			sets.Need(err == nil && v >= 0 && v <= 1_000_000_000_000_000_000)
			return v
		}
		k := readInt64()
		grid := make([][]int64, n)
		for i := range n {
			grid[i] = make([]int64, m)
			for j := range m {
				grid[i][j] = readInt64()
			}
		}
		r.End()
		half1 := (n + m - 2) / 2
		half2 := (n + m - 2) - half1
		cnt := make([]map[int64]int64, n)
		for i := range n {
			cnt[i] = make(map[int64]int64)
		}
		var leftDFS func(row, col, step int, cur int64)
		leftDFS = func(row, col, step int, cur int64) {
			if step == half1 {
				cnt[row][cur]++
				return
			}
			if row+1 < n {
				leftDFS(row+1, col, step+1, cur^grid[row+1][col])
			}
			if col+1 < m {
				leftDFS(row, col+1, step+1, cur^grid[row][col+1])
			}
		}
		leftDFS(0, 0, 0, grid[0][0])
		var ans int64
		var rightDFS func(row, col, step int, cur int64)
		rightDFS = func(row, col, step int, cur int64) {
			if step == half2 {
				ans += cnt[row][cur^k^grid[row][col]]
				return
			}
			if row > 0 {
				rightDFS(row-1, col, step+1, cur^grid[row-1][col])
			}
			if col > 0 {
				rightDFS(row, col-1, step+1, cur^grid[row][col-1])
			}
		}
		rightDFS(n-1, m-1, 0, grid[n-1][m-1])
		return strconv.FormatInt(ans, 10) + "\n"
	}},
	"maximum-xor-of-subsequences": {Arity: 1, Call: func(args []any) any {
		nums := sets.Ints(args[0], 2, 100_000, 0, 1_000_000_000)
		var basis [30]int
		for _, x := range nums {
			for bit := 29; bit >= 0; bit-- {
				if (x>>bit)&1 == 0 {
					continue
				}
				if basis[bit] == 0 {
					basis[bit] = x
					break
				}
				x ^= basis[bit]
			}
		}
		best := 0
		for bit := 29; bit >= 0; bit-- {
			if best^basis[bit] > best {
				best ^= basis[bit]
			}
		}
		return sets.Py(best)
	}},
	"cf-1101-g": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		n := r.Int(1, 200_000)
		var basis [30]int
		rank := 0
		pref := 0
		for range n {
			pref ^= r.Int(0, 1_000_000_000)
			v := pref
			for bit := 29; bit >= 0; bit-- {
				if (v>>bit)&1 == 0 {
					continue
				}
				if basis[bit] == 0 {
					basis[bit] = v
					rank++
					break
				}
				v ^= basis[bit]
			}
		}
		r.End()
		if pref == 0 {
			return "-1\n"
		}
		return strconv.Itoa(rank) + "\n"
	}},
}
