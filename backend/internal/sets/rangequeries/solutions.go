package rangequeries

import (
	"fmt"
	"math/bits"
	"regexp"
	"slices"
	"strconv"
	"strings"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

var (
	lowerLetters = regexp.MustCompile(`^[a-z]+$`)
	singleLower  = regexp.MustCompile(`^[a-z]$`)
	bracketText  = regexp.MustCompile(`^[()]+$`)
)

// References are the reference solutions for the "Square Root Decomposition и Segment Tree" learning set.
var References = map[string]sets.Reference{
	"fruits-into-baskets-iii": {Arity: 2, Call: func(args []any) any {
		fruits := sets.Ints(args[0], 1, 100_000, 1, 1_000_000_000)
		n := len(fruits)
		baskets := sets.Ints(args[1], n, n, 1, 1_000_000_000)
		size := 1
		for size < n {
			size <<= 1
		}
		tree := make([]int, 2*size)
		copy(tree[size:], baskets)
		for i := size - 1; i > 0; i-- {
			tree[i] = max(tree[2*i], tree[2*i+1])
		}
		unplaced := 0
		for _, f := range fruits {
			if tree[1] < f {
				unplaced++
				continue
			}
			v := 1
			for v < size {
				if tree[2*v] >= f {
					v = 2 * v
				} else {
					v = 2*v + 1
				}
			}
			tree[v] = 0
			for v >>= 1; v > 0; v >>= 1 {
				tree[v] = max(tree[2*v], tree[2*v+1])
			}
		}
		return sets.Py(unplaced)
	}},
	"peaks-in-array": {Arity: 2, Call: func(args []any) any {
		nums := sets.Ints(args[0], 3, 100_000, 1, 100_000)
		n := len(nums)
		rawQueries, ok := args[1].([]any)
		sets.Need(ok && len(rawQueries) >= 1 && len(rawQueries) <= 100_000)
		queries := make([][3]int, len(rawQueries))
		for i, item := range rawQueries {
			q, ok := item.([]any)
			sets.Need(ok && len(q) == 3)
			tp := sets.Int(q[0], 1, 2)
			switch tp {
			case 1:
				l := sets.Int(q[1], 0, n-1)
				r := sets.Int(q[2], l, n-1)
				queries[i] = [3]int{1, l, r}
			case 2:
				idx := sets.Int(q[1], 0, n-1)
				val := sets.Int(q[2], 1, 100_000)
				queries[i] = [3]int{2, idx, val}
			}
		}
		bit := make([]int, n+1)
		add := func(i, delta int) {
			for idx := i + 1; idx <= n; idx += idx & -idx {
				bit[idx] += delta
			}
		}
		prefix := func(i int) int {
			sum := 0
			for idx := i + 1; idx > 0; idx -= idx & -idx {
				sum += bit[idx]
			}
			return sum
		}
		peak := make([]int, n)
		refresh := func(i int) {
			if i <= 0 || i >= n-1 {
				return
			}
			want := 0
			if nums[i] > nums[i-1] && nums[i] > nums[i+1] {
				want = 1
			}
			if want != peak[i] {
				add(i, want-peak[i])
				peak[i] = want
			}
		}
		for i := 1; i < n-1; i++ {
			refresh(i)
		}
		out := make([]int, 0)
		for _, q := range queries {
			if q[0] == 1 {
				if q[2]-q[1] < 2 {
					out = append(out, 0)
				} else {
					out = append(out, prefix(q[2]-1)-prefix(q[1]))
				}
				continue
			}
			idx := q[1]
			nums[idx] = q[2]
			refresh(idx - 1)
			refresh(idx)
			refresh(idx + 1)
		}
		return sets.Py(out)
	}},
	"count-of-smaller-numbers-after-self": {Arity: 1, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 100_000, -10_000, 10_000)
		const shift = 10_001
		const maxV = 20_001
		bit := make([]int, maxV+1)
		ans := make([]int, len(nums))
		for i := len(nums) - 1; i >= 0; i-- {
			v := nums[i] + shift
			sum := 0
			for idx := v - 1; idx > 0; idx -= idx & -idx {
				sum += bit[idx]
			}
			ans[i] = sum
			for idx := v; idx <= maxV; idx += idx & -idx {
				bit[idx]++
			}
		}
		return sets.Py(ans)
	}},
	"cf-1234-d": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		s := r.Word(lowerLetters)
		n := len(s)
		sets.Need(n >= 1 && n <= 100_000)
		q := r.Int(1, 100_000)
		size := 1
		for size < n {
			size <<= 1
		}
		tree := make([]uint32, 2*size)
		for i := range n {
			tree[size+i] = 1 << (s[i] - 'a')
		}
		for i := size - 1; i > 0; i-- {
			tree[i] = tree[2*i] | tree[2*i+1]
		}
		var out strings.Builder
		queries2 := 0
		for range q {
			tp := r.Int(1, 2)
			switch tp {
			case 1:
				pos := r.Int(1, n)
				ch := r.Word(singleLower)
				idx := pos - 1 + size
				tree[idx] = 1 << (ch[0] - 'a')
				for idx >>= 1; idx > 0; idx >>= 1 {
					tree[idx] = tree[2*idx] | tree[2*idx+1]
				}
			case 2:
				l := r.Int(1, n)
				hi := r.Int(l, n)
				queries2++
				var mask uint32
				for lc, rc := l-1+size, hi+size; lc < rc; lc, rc = lc>>1, rc>>1 {
					if lc&1 == 1 {
						mask |= tree[lc]
						lc++
					}
					if rc&1 == 1 {
						rc--
						mask |= tree[rc]
					}
				}
				fmt.Fprintf(&out, "%d\n", bits.OnesCount32(mask))
			}
		}
		sets.Need(queries2 >= 1)
		r.End()
		return out.String()
	}},
	"cf-339-d": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		n, m := r.Int(1, 17), r.Int(1, 100_000)
		size := 1 << n
		tree := make([]int, 2*size)
		for i := range size {
			tree[size+i] = r.Int(0, (1<<30)-1)
		}
		doOr := true
		for level := size >> 1; level > 0; level >>= 1 {
			for i := level; i < 2*level; i++ {
				if doOr {
					tree[i] = tree[2*i] | tree[2*i+1]
				} else {
					tree[i] = tree[2*i] ^ tree[2*i+1]
				}
			}
			doOr = !doOr
		}
		var out strings.Builder
		for range m {
			p := r.Int(1, size)
			b := r.Int(0, (1<<30)-1)
			idx := p - 1 + size
			tree[idx] = b
			orStep := true
			for idx >>= 1; idx > 0; idx >>= 1 {
				if orStep {
					tree[idx] = tree[2*idx] | tree[2*idx+1]
				} else {
					tree[idx] = tree[2*idx] ^ tree[2*idx+1]
				}
				orStep = !orStep
			}
			fmt.Fprintf(&out, "%d\n", tree[1])
		}
		r.End()
		return out.String()
	}},
	"longest-increasing-subsequence-ii": {Arity: 2, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 100_000, 1, 100_000)
		k := sets.Int(args[1], 1, 100_000)
		maxV := slices.Max(nums)
		size := 1
		for size <= maxV {
			size <<= 1
		}
		tree := make([]int, 2*size)
		for _, x := range nums {
			lo := max(1, x-k)
			best := 0
			for lc, rc := lo+size, x+size; lc < rc; lc, rc = lc>>1, rc>>1 {
				if lc&1 == 1 {
					best = max(best, tree[lc])
					lc++
				}
				if rc&1 == 1 {
					rc--
					best = max(best, tree[rc])
				}
			}
			cand := best + 1
			pos := x + size
			if cand > tree[pos] {
				tree[pos] = cand
				for pos >>= 1; pos > 0; pos >>= 1 {
					tree[pos] = max(tree[2*pos], tree[2*pos+1])
				}
			}
		}
		return sets.Py(tree[1])
	}},
	"create-sorted-array-through-instructions": {Arity: 1, Call: func(args []any) any {
		inst := sets.Ints(args[0], 1, 100_000, 1, 100_000)
		maxV := slices.Max(inst)
		const mod = 1_000_000_007
		bit := make([]int, maxV+1)
		sum := func(idx int) int {
			res := 0
			for ; idx > 0; idx -= idx & -idx {
				res += bit[idx]
			}
			return res
		}
		cost := 0
		for inserted, x := range inst {
			less := sum(x - 1)
			greater := inserted - sum(x)
			cost = (cost + min(less, greater)) % mod
			for idx := x; idx <= maxV; idx += idx & -idx {
				bit[idx]++
			}
		}
		return sets.Py(cost)
	}},
	"cf-380-c": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		s := r.Word(bracketText)
		n := len(s)
		sets.Need(n >= 1 && n <= 1_000_000)
		m := r.Int(1, 100_000)
		type node struct{ m, o, c int }
		merge := func(a, b node) node {
			t := min(a.o, b.c)
			return node{a.m + b.m + t, a.o + b.o - t, a.c + b.c - t}
		}
		size := 1
		for size < n {
			size <<= 1
		}
		tree := make([]node, 2*size)
		for i := range n {
			if s[i] == '(' {
				tree[size+i] = node{0, 1, 0}
			} else {
				tree[size+i] = node{0, 0, 1}
			}
		}
		for i := size - 1; i > 0; i-- {
			tree[i] = merge(tree[2*i], tree[2*i+1])
		}
		var out strings.Builder
		for range m {
			l := r.Int(1, n)
			hi := r.Int(l, n)
			var resL, resR node
			for lc, rc := l-1+size, hi+size; lc < rc; lc, rc = lc>>1, rc>>1 {
				if lc&1 == 1 {
					resL = merge(resL, tree[lc])
					lc++
				}
				if rc&1 == 1 {
					rc--
					resR = merge(tree[rc], resR)
				}
			}
			fmt.Fprintf(&out, "%d\n", 2*merge(resL, resR).m)
		}
		r.End()
		return out.String()
	}},
	"handling-sum-queries-after-update": {Arity: 3, Call: func(args []any) any {
		nums1 := sets.Ints(args[0], 1, 100_000, 0, 1)
		n := len(nums1)
		nums2 := sets.Ints(args[1], n, n, 0, 1_000_000_000)
		rawQueries, ok := args[2].([]any)
		sets.Need(ok && len(rawQueries) >= 1 && len(rawQueries) <= 100_000)
		queries := make([][3]int, len(rawQueries))
		for i, item := range rawQueries {
			q, ok := item.([]any)
			sets.Need(ok && len(q) == 3)
			tp := sets.Int(q[0], 1, 3)
			switch tp {
			case 1:
				l := sets.Int(q[1], 0, n-1)
				r := sets.Int(q[2], l, n-1)
				queries[i] = [3]int{1, l, r}
			case 2:
				p := sets.Int(q[1], 0, 1_000_000)
				sets.Int(q[2], 0, 0)
				queries[i] = [3]int{2, p, 0}
			case 3:
				sets.Int(q[1], 0, 0)
				sets.Int(q[2], 0, 0)
				queries[i] = [3]int{3, 0, 0}
			}
		}
		sum2 := 0
		for _, v := range nums2 {
			sum2 += v
		}
		size, height := 1, 0
		for size < n {
			size <<= 1
			height++
		}
		ones := make([]int, 2*size)
		segLen := make([]int, 2*size)
		flip := make([]bool, 2*size)
		for i := range n {
			ones[size+i] = nums1[i]
			segLen[size+i] = 1
		}
		for i := size - 1; i > 0; i-- {
			ones[i] = ones[2*i] + ones[2*i+1]
			segLen[i] = segLen[2*i] + segLen[2*i+1]
		}
		apply := func(node int) {
			ones[node] = segLen[node] - ones[node]
			if node < size {
				flip[node] = !flip[node]
			}
		}
		push := func(node int) {
			for shift := height; shift > 0; shift-- {
				p := node >> shift
				if flip[p] {
					apply(2 * p)
					apply(2*p + 1)
					flip[p] = false
				}
			}
		}
		pull := func(node int) {
			for node >>= 1; node > 0; node >>= 1 {
				val := ones[2*node] + ones[2*node+1]
				if flip[node] {
					ones[node] = segLen[node] - val
				} else {
					ones[node] = val
				}
			}
		}
		out := make([]int, 0)
		for _, q := range queries {
			switch q[0] {
			case 1:
				l0, r0 := q[1]+size, q[2]+1+size
				push(l0)
				push(r0 - 1)
				for lc, rc := l0, r0; lc < rc; lc, rc = lc>>1, rc>>1 {
					if lc&1 == 1 {
						apply(lc)
						lc++
					}
					if rc&1 == 1 {
						rc--
						apply(rc)
					}
				}
				pull(l0)
				pull(r0 - 1)
			case 2:
				sum2 += ones[1] * q[1]
			case 3:
				out = append(out, sum2)
			}
		}
		return sets.Py(out)
	}},
	"cf-356-a": {Stdio: func(stdin string) string {
		r := sets.NewReader(stdin)
		n, m := r.Int(2, 300_000), r.Int(1, 300_000)
		nextAlive := make([]int, n+2)
		for i := 1; i <= n+1; i++ {
			nextAlive[i] = i
		}
		find := func(x int) int {
			for nextAlive[x] != x {
				nextAlive[x] = nextAlive[nextAlive[x]]
				x = nextAlive[x]
			}
			return x
		}
		ans := make([]int, n+1)
		alive := n
		for range m {
			l := r.Int(1, n-1)
			hi := r.Int(l+1, n)
			x := r.Int(l, hi)
			sets.Need(ans[x] == 0)
			defeated := 0
			for cur := find(l); cur <= hi; cur = find(cur) {
				if cur == x {
					cur = find(cur + 1)
					if cur > hi {
						break
					}
				}
				ans[cur] = x
				nextAlive[cur] = find(cur + 1)
				defeated++
				alive--
			}
			sets.Need(defeated >= 1)
		}
		sets.Need(alive == 1)
		r.End()
		parts := make([]string, n)
		for i := 1; i <= n; i++ {
			parts[i-1] = strconv.Itoa(ans[i])
		}
		return strings.Join(parts, " ") + "\n"
	}},
	"cf-52-c": {Stdio: func(stdin string) string {
		rawLines := strings.Split(strings.TrimRight(stdin, "\r\n"), "\n")
		sets.Need(len(rawLines) >= 3)
		parseInts := func(line string) []int {
			fields := strings.Fields(line)
			res := make([]int, len(fields))
			for i, f := range fields {
				v, err := strconv.Atoi(f)
				sets.Need(err == nil)
				res[i] = v
			}
			return res
		}
		first := parseInts(rawLines[0])
		sets.Need(len(first) == 1 && first[0] >= 1 && first[0] <= 200_000)
		n := first[0]
		arr := parseInts(rawLines[1])
		sets.Need(len(arr) == n)
		for _, x := range arr {
			sets.Need(x >= -1_000_000 && x <= 1_000_000)
		}
		third := parseInts(rawLines[2])
		sets.Need(len(third) == 1 && third[0] >= 0 && third[0] <= 200_000)
		m := third[0]
		sets.Need(len(rawLines) == 3+m)

		size, height := 1, 0
		for size < n {
			size <<= 1
			height++
		}
		const inf = int64(1) << 60
		mn := make([]int64, 2*size)
		add := make([]int64, 2*size)
		for i := range mn {
			mn[i] = inf
		}
		for i, x := range arr {
			mn[size+i] = int64(x)
		}
		for i := size - 1; i > 0; i-- {
			mn[i] = min(mn[2*i], mn[2*i+1])
		}
		apply := func(node int, d int64) {
			mn[node] += d
			if node < size {
				add[node] += d
			}
		}
		push := func(node int) {
			for shift := height; shift > 0; shift-- {
				p := node >> shift
				if d := add[p]; d != 0 {
					apply(2*p, d)
					apply(2*p+1, d)
					add[p] = 0
				}
			}
		}
		pull := func(node int) {
			for node >>= 1; node > 0; node >>= 1 {
				mn[node] = min(mn[2*node], mn[2*node+1]) + add[node]
			}
		}
		rangeAdd := func(lo, hi int, d int64) {
			l0, r0 := lo+size, hi+size
			push(l0)
			push(r0 - 1)
			for lc, rc := l0, r0; lc < rc; lc, rc = lc>>1, rc>>1 {
				if lc&1 == 1 {
					apply(lc, d)
					lc++
				}
				if rc&1 == 1 {
					rc--
					apply(rc, d)
				}
			}
			pull(l0)
			pull(r0 - 1)
		}
		rangeMin := func(lo, hi int) int64 {
			l0, r0 := lo+size, hi+size
			push(l0)
			push(r0 - 1)
			ans := inf
			for lc, rc := l0, r0; lc < rc; lc, rc = lc>>1, rc>>1 {
				if lc&1 == 1 {
					ans = min(ans, mn[lc])
					lc++
				}
				if rc&1 == 1 {
					rc--
					ans = min(ans, mn[rc])
				}
			}
			return ans
		}
		var out strings.Builder
		for i := range m {
			toks := parseInts(rawLines[3+i])
			switch len(toks) {
			case 2:
				lf, rg := toks[0], toks[1]
				sets.Need(lf >= 0 && lf < n && rg >= 0 && rg < n)
				var res int64
				if lf <= rg {
					res = rangeMin(lf, rg+1)
				} else {
					res = min(rangeMin(lf, n), rangeMin(0, rg+1))
				}
				fmt.Fprintf(&out, "%d\n", res)
			case 3:
				lf, rg, v := toks[0], toks[1], toks[2]
				sets.Need(lf >= 0 && lf < n && rg >= 0 && rg < n && v >= -1_000_000 && v <= 1_000_000)
				if lf <= rg {
					rangeAdd(lf, rg+1, int64(v))
				} else {
					rangeAdd(lf, n, int64(v))
					rangeAdd(0, rg+1, int64(v))
				}
			default:
				panic(sets.ErrConstraints)
			}
		}
		return out.String()
	}},
}
