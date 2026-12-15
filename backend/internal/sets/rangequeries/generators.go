package rangequeries

import (
	"fmt"
	"strconv"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

// Generators produce hidden test inputs for the "Square Root Decomposition и Segment Tree" learning set.
var Generators = map[string]sets.Generator{
	"fruits-into-baskets-iii": func(random func() float64) []string {
		out := []string{
			"[[5],[5]]",
			"[[6],[5]]",
			"[[1,1,1,1],[1,1,1,1]]",
			"[[1000000000,1000000000],[999999999,1000000000]]",
			"[[5,4,3,2,1],[1,2,3,4,5]]",
			"[[2,3,4,5,6],[6,5,4,3,2]]",
		}
		for _, n := range []int{15, 60, 250, 800, 1500} {
			fruits := make([]int, n)
			baskets := make([]int, n)
			for i := range n {
				fruits[i] = sets.Between(random, 1, 2000)
				baskets[i] = sets.Between(random, 1, 2000)
			}
			out = append(out, sets.Call(fruits, baskets))
		}
		return out
	},
	"peaks-in-array": func(random func() float64) []string {
		out := []string{
			"[[1,5,1],[[1,0,2],[1,0,1],[1,1,1],[2,1,1],[1,0,2]]]",
			"[[5,4,3,2,1],[[1,0,4],[2,2,10],[1,0,4],[1,1,3],[1,2,4]]]",
			"[[1,2,1,2,1,2,1],[[1,0,6],[1,1,5],[2,3,1],[1,0,6]]]",
			"[[3,3,3,3],[[1,0,3],[2,1,5],[1,0,3],[2,2,5],[1,0,3]]]",
		}
		for _, cfg := range [][2]int{{12, 30}, {50, 120}, {200, 300}, {600, 600}, {1200, 1000}, {1500, 1200}} {
			n, q := cfg[0], cfg[1]
			nums := make([]int, n)
			for i := range n {
				nums[i] = sets.Between(random, 1, 50)
			}
			queries := make([][]int, q)
			for i := range q {
				if i == q-1 || sets.Between(random, 0, 1) == 0 {
					l := sets.Between(random, 0, n-1)
					r := sets.Between(random, l, n-1)
					queries[i] = []int{1, l, r}
				} else {
					queries[i] = []int{2, sets.Between(random, 0, n-1), sets.Between(random, 1, 50)}
				}
			}
			out = append(out, sets.Call(nums, queries))
		}
		return out
	},
	"count-of-smaller-numbers-after-self": func(random func() float64) []string {
		out := []string{
			"[[10000,-10000,0,10000,-10000]]",
			"[[1,2,3,4,5]]",
			"[[5,4,3,2,1]]",
			"[[0,0,0,0,0]]",
			"[[-5,-10,-5,-10]]",
		}
		for _, n := range []int{10, 40, 150, 500, 1200, 2000} {
			nums := make([]int, n)
			for i := range n {
				nums[i] = sets.Between(random, -10_000, 10_000)
			}
			out = append(out, sets.Call(nums))
		}
		return out
	},
	"cf-1234-d": func(random func() float64) []string {
		out := []string{
			"a\n2\n2 1 1\n1 1 z\n",
			"abcdefghijklmnopqrstuvwxyz\n3\n2 1 26\n1 1 b\n2 1 26\n",
			"zzzzz\n4\n2 1 5\n1 3 a\n2 2 4\n2 1 5\n",
			"abacabadabacaba\n5\n2 1 15\n1 8 a\n2 1 15\n1 4 c\n2 1 7\n",
		}
		for _, cfg := range [][2]int{{15, 25}, {80, 120}, {300, 400}, {800, 800}, {1500, 1200}, {2000, 1500}} {
			n, q := cfg[0], cfg[1]
			var b strings.Builder
			for range n {
				b.WriteByte(byte('a' + sets.Between(random, 0, 25)))
			}
			fmt.Fprintf(&b, "\n%d\n", q)
			for i := range q {
				if i == q-1 || sets.Between(random, 0, 1) == 0 {
					l := sets.Between(random, 1, n)
					r := sets.Between(random, l, n)
					fmt.Fprintf(&b, "2 %d %d\n", l, r)
				} else {
					pos := sets.Between(random, 1, n)
					ch := byte('a' + sets.Between(random, 0, 25))
					fmt.Fprintf(&b, "1 %d %c\n", pos, ch)
				}
			}
			out = append(out, b.String())
		}
		return out
	},
	"cf-339-d": func(random func() float64) []string {
		out := []string{
			"1 2\n0 0\n1 5\n2 3\n",
			"1 2\n1073741823 0\n1 0\n2 1073741823\n",
			"3 3\n1 2 3 4 5 6 7 8\n1 8\n8 1\n4 15\n",
			"2 3\n7 7 7 7\n2 0\n4 0\n1 0\n",
		}
		for _, cfg := range [][2]int{{4, 30}, {6, 100}, {8, 300}, {10, 600}, {11, 1000}, {12, 1500}} {
			n, m := cfg[0], cfg[1]
			size := 1 << n
			var b strings.Builder
			fmt.Fprintf(&b, "%d %d\n", n, m)
			for i := range size {
				if i > 0 {
					b.WriteByte(' ')
				}
				b.WriteString(strconv.Itoa(sets.Between(random, 0, (1<<30)-1)))
			}
			b.WriteByte('\n')
			for range m {
				fmt.Fprintf(&b, "%d %d\n", sets.Between(random, 1, size), sets.Between(random, 0, (1<<30)-1))
			}
			out = append(out, b.String())
		}
		return out
	},
	"longest-increasing-subsequence-ii": func(random func() float64) []string {
		out := []string{
			"[[1],1]",
			"[[5,4,3,2,1],10]",
			"[[1,2,3,4,5],1]",
			"[[1,1,1,1],5]",
			"[[1,100000],100000]",
			"[[1,100000],99998]",
		}
		for _, cfg := range [][3]int{{15, 20, 3}, {60, 50, 5}, {250, 500, 20}, {800, 3000, 100}, {1500, 5000, 250}} {
			n, maxV, k := cfg[0], cfg[1], cfg[2]
			nums := make([]int, n)
			for i := range n {
				nums[i] = sets.Between(random, 1, maxV)
			}
			out = append(out, sets.Call(nums, k))
		}
		return out
	},
	"create-sorted-array-through-instructions": func(random func() float64) []string {
		out := []string{
			"[[1]]",
			"[[5,5,5,5,5]]",
			"[[1,2,3,4,5,6]]",
			"[[6,5,4,3,2,1]]",
			"[[100000,1,50000,25000,75000]]",
		}
		for _, cfg := range [][2]int{{12, 10}, {50, 25}, {200, 100}, {600, 2000}, {1200, 10000}, {2000, 50000}} {
			n, maxV := cfg[0], cfg[1]
			inst := make([]int, n)
			for i := range n {
				inst[i] = sets.Between(random, 1, maxV)
			}
			out = append(out, sets.Call(inst))
		}
		return out
	},
	"cf-380-c": func(random func() float64) []string {
		out := []string{
			"(\n1\n1 1\n",
			")\n1\n1 1\n",
			"()()\n3\n1 4\n2 3\n1 3\n",
			")((())(\n4\n1 7\n2 6\n1 4\n3 7\n",
			"(((())))\n3\n1 8\n2 7\n1 4\n",
		}
		for _, cfg := range [][2]int{{16, 25}, {80, 100}, {300, 300}, {1000, 800}, {2000, 1200}, {3000, 1500}} {
			n, m := cfg[0], cfg[1]
			var b strings.Builder
			for range n {
				if sets.Between(random, 0, 1) == 0 {
					b.WriteByte('(')
				} else {
					b.WriteByte(')')
				}
			}
			fmt.Fprintf(&b, "\n%d\n", m)
			for range m {
				l := sets.Between(random, 1, n)
				r := sets.Between(random, l, n)
				fmt.Fprintf(&b, "%d %d\n", l, r)
			}
			out = append(out, b.String())
		}
		return out
	},
	"handling-sum-queries-after-update": func(random func() float64) []string {
		out := []string{
			"[[0],[1000000000],[[1,0,0],[2,1000000,0],[3,0,0]]]",
			"[[1,1,1,1],[1,2,3,4],[[1,0,3],[2,5,0],[3,0,0],[1,1,2],[2,10,0],[3,0,0]]]",
			"[[0,1,0,1,0],[10,20,30,40,50],[[1,0,2],[1,2,4],[2,3,0],[3,0,0]]]",
			"[[1,0],[5,5],[[1,0,1],[1,0,1],[2,7,0],[3,0,0]]]",
		}
		for _, cfg := range [][2]int{{12, 25}, {50, 100}, {200, 250}, {600, 600}, {1200, 1000}, {1500, 1200}} {
			n, q := cfg[0], cfg[1]
			n1 := make([]int, n)
			n2 := make([]int, n)
			for i := range n {
				n1[i] = sets.Between(random, 0, 1)
				n2[i] = sets.Between(random, 0, 1_000_000)
			}
			queries := make([][]int, q)
			for i := range q {
				if i == q-1 {
					queries[i] = []int{3, 0, 0}
					continue
				}
				switch sets.Between(random, 0, 2) {
				case 0:
					l := sets.Between(random, 0, n-1)
					r := sets.Between(random, l, n-1)
					queries[i] = []int{1, l, r}
				case 1:
					queries[i] = []int{2, sets.Between(random, 0, 1000), 0}
				default:
					queries[i] = []int{3, 0, 0}
				}
			}
			out = append(out, sets.Call(n1, n2, queries))
		}
		return out
	},
	"cf-356-a": func(random func() float64) []string {
		out := []string{
			"2 1\n1 2 1\n",
			"2 1\n1 2 2\n",
			"5 2\n2 4 3\n1 5 5\n",
			"6 3\n1 3 2\n4 6 5\n1 6 2\n",
		}
		for _, n := range []int{10, 40, 150, 500, 1200, 2000} {
			alive := make([]int, n)
			for i := range n {
				alive[i] = i + 1
			}
			type fight struct{ l, r, x int }
			var fights []fight
			for len(alive) > 1 {
				lIdx := sets.Between(random, 0, len(alive)-2)
				maxSpan := min(len(alive)-1-lIdx, max(1, len(alive)/3))
				rIdx := lIdx + sets.Between(random, 1, maxSpan)
				wIdx := sets.Between(random, lIdx, rIdx)
				l, r, x := alive[lIdx], alive[rIdx], alive[wIdx]
				fights = append(fights, fight{l, r, x})
				next := alive[:0]
				for _, k := range alive {
					if k < l || k > r || k == x {
						next = append(next, k)
					}
				}
				alive = next
			}
			var b strings.Builder
			fmt.Fprintf(&b, "%d %d\n", n, len(fights))
			for _, f := range fights {
				fmt.Fprintf(&b, "%d %d %d\n", f.l, f.r, f.x)
			}
			out = append(out, b.String())
		}
		return out
	},
	"cf-52-c": func(random func() float64) []string {
		out := []string{
			"1\n-1000000\n3\n0 0\n0 0 -1000000\n0 0\n",
			"3\n10 20 30\n4\n2 0 -15\n0 2\n1 0 5\n2 1\n",
			"5\n5 4 3 2 1\n4\n3 1 10\n0 4\n4 0 -20\n2 3\n",
			"6\n0 0 0 0 0 0\n5\n0 5 -1000000\n0 5 -1000000\n4 1 500000\n0 5\n4 1\n",
		}
		for _, cfg := range [][2]int{{10, 25}, {40, 100}, {150, 300}, {500, 600}, {1000, 1000}, {1500, 1200}} {
			n, m := cfg[0], cfg[1]
			var b strings.Builder
			fmt.Fprintf(&b, "%d\n", n)
			for i := range n {
				if i > 0 {
					b.WriteByte(' ')
				}
				b.WriteString(strconv.Itoa(sets.Between(random, -1000, 1000)))
			}
			fmt.Fprintf(&b, "\n%d\n", m)
			for i := range m {
				lf := sets.Between(random, 0, n-1)
				rg := sets.Between(random, 0, n-1)
				if i == m-1 || sets.Between(random, 0, 1) == 0 {
					fmt.Fprintf(&b, "%d %d\n", lf, rg)
				} else {
					fmt.Fprintf(&b, "%d %d %d\n", lf, rg, sets.Between(random, -1000, 1000))
				}
			}
			out = append(out, b.String())
		}
		return out
	},
}
