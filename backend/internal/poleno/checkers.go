package poleno

import (
	"strconv"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/answers"
)

// Checker validates one student output against the test input and official answer.
type Checker func(input, expected, output string) bool

var checkers = map[string]Checker{
	"ro26-1a": checkGardenerMars,
}

// HasChecker reports whether name identifies a registered custom checker.
func HasChecker(name string) bool {
	_, ok := checkers[name]
	return ok
}

// Check validates output for problem p using its custom checker when set, or stdio token comparison otherwise.
func Check(p Problem, input, expected, output string) bool {
	if p.Checker != "" {
		check, ok := checkers[p.Checker]
		if !ok {
			return false
		}
		return check(input, expected, output)
	}
	spec := answers.Spec{Mode: "stdio", IgnoreCase: p.IgnoreCase}
	return answers.Same(spec, expected, output)
}

type tokenReader struct {
	tokens []string
	pos    int
}

func newTokenReader(text string) tokenReader {
	return tokenReader{tokens: strings.FieldsFunc(text, answers.IsSpace)}
}

func (r *tokenReader) next() (string, bool) {
	if r.pos >= len(r.tokens) {
		return "", false
	}
	tok := r.tokens[r.pos]
	r.pos++
	return tok, true
}

func (r *tokenReader) nextInt() (int64, bool) {
	tok, ok := r.next()
	if !ok {
		return 0, false
	}
	value, err := strconv.ParseInt(tok, 10, 64)
	if err != nil {
		return 0, false
	}
	return value, true
}

func (r *tokenReader) done() bool {
	return r.pos == len(r.tokens)
}

// checkGardenerMars validates "Садовник с Марса" (ro26-1a): each table with a YES official answer
// must receive YES and any 1-based cell swap (x1, y1) and (x2, y2) that equalizes all row and column sums.
func checkGardenerMars(input, expected, output string) bool {
	in := newTokenReader(input)
	want := newTokenReader(expected)
	got := newTokenReader(output)

	q, ok := in.nextInt()
	if !ok || q <= 0 {
		return false
	}
	for range q {
		h, ok := in.nextInt()
		if !ok || h <= 0 {
			return false
		}
		w, ok := in.nextInt()
		if !ok || w <= 0 {
			return false
		}
		grid := make([][]int64, h)
		for r := range h {
			row := make([]int64, w)
			for c := range w {
				val, ok := in.nextInt()
				if !ok {
					return false
				}
				row[c] = val
			}
			grid[r] = row
		}
		wantVerdict, ok := want.next()
		if !ok {
			return false
		}
		gotVerdict, ok := got.next()
		if !ok {
			return false
		}
		switch wantVerdict {
		case "NO":
			if gotVerdict != "NO" {
				return false
			}
		case "YES":
			// Skip the official reference coordinates.
			for range 4 {
				if _, ok := want.nextInt(); !ok {
					return false
				}
			}
			if gotVerdict != "YES" {
				return false
			}
			x1, ok1 := got.nextInt()
			y1, ok2 := got.nextInt()
			x2, ok3 := got.nextInt()
			y2, ok4 := got.nextInt()
			if !ok1 || !ok2 || !ok3 || !ok4 {
				return false
			}
			if x1 < 1 || x1 > h || x2 < 1 || x2 > h || y1 < 1 || y1 > w || y2 < 1 || y2 > w {
				return false
			}
			grid[x1-1][y1-1], grid[x2-1][y2-1] = grid[x2-1][y2-1], grid[x1-1][y1-1]
			if !isStableGrid(grid) {
				return false
			}
		default:
			return false
		}
	}
	return in.done() && want.done() && got.done()
}

func isStableGrid(grid [][]int64) bool {
	h := len(grid)
	w := len(grid[0])
	var target int64
	for c := range w {
		target += grid[0][c]
	}
	for r := 1; r < h; r++ {
		var sum int64
		for c := range w {
			sum += grid[r][c]
		}
		if sum != target {
			return false
		}
	}
	for c := range w {
		var sum int64
		for r := range h {
			sum += grid[r][c]
		}
		if sum != target {
			return false
		}
	}
	return true
}
