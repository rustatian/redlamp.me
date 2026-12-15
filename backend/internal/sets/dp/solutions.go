package dp

import (
	"math"
	"regexp"
	"slices"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

var (
	digitsText  = regexp.MustCompile(`^[0-9]{1,100}$`)
	lowerWord   = regexp.MustCompile(`^[a-z]{1,20}$`)
	lowerString = regexp.MustCompile(`^[a-z]{1,300}$`)
	binaryJump  = regexp.MustCompile(`^[01]+$`)
)

// References check the problem constraints before computing each answer.
var References = map[string]sets.Reference{
	"climbing-stairs": {Arity: 1, Call: func(args []any) any {
		n := sets.Int(args[0], 1, 45)
		a, b := 1, 1
		for range n - 1 {
			a, b = b, a+b
		}
		return sets.Py(b)
	}},
	"min-cost-climbing-stairs": {Arity: 1, Call: func(args []any) any {
		cost := sets.Ints(args[0], 2, 1000, 0, 999)
		a, b := 0, 0
		for i := 2; i <= len(cost); i++ {
			a, b = b, min(b+cost[i-1], a+cost[i-2])
		}
		return sets.Py(b)
	}},
	"house-robber": {Arity: 1, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 100, 0, 400)
		prev2, prev1 := 0, 0
		for _, x := range nums {
			prev2, prev1 = prev1, max(prev1, prev2+x)
		}
		return sets.Py(prev1)
	}},
	"coin-change": {Arity: 2, Call: func(args []any) any {
		coins := sets.Ints(args[0], 1, 12, 1, math.MaxInt32)
		amount := sets.Int(args[1], 0, 10_000)
		inf := amount + 1
		dp := slices.Repeat([]int{inf}, amount+1)
		dp[0] = 0
		for _, c := range coins {
			for s := c; s <= amount; s++ {
				dp[s] = min(dp[s], dp[s-c]+1)
			}
		}
		if dp[amount] == inf {
			return sets.Py(-1)
		}
		return sets.Py(dp[amount])
	}},
	"decode-ways": {Arity: 1, Call: func(args []any) any {
		s := sets.Str(args[0], digitsText)
		prev2, prev1 := 0, 1
		for i := range len(s) {
			cur := 0
			if s[i] != '0' {
				cur += prev1
			}
			if i > 0 && (s[i-1] == '1' || (s[i-1] == '2' && s[i] <= '6')) {
				cur += prev2
			}
			sets.Need(cur <= math.MaxInt32)
			prev2, prev1 = prev1, cur
		}
		return sets.Py(prev1)
	}},
	"word-break": {Arity: 2, Call: func(args []any) any {
		s := sets.Str(args[0], lowerString)
		rawDict, ok := args[1].([]any)
		sets.Need(ok && len(rawDict) >= 1 && len(rawDict) <= 1000)
		words := make(map[string]bool, len(rawDict))
		maxLen := 0
		for _, item := range rawDict {
			w := sets.Str(item, lowerWord)
			sets.Need(!words[w])
			words[w] = true
			maxLen = max(maxLen, len(w))
		}
		n := len(s)
		dp := make([]bool, n+1)
		dp[0] = true
		for i := 1; i <= n; i++ {
			for l := 1; l <= maxLen && l <= i; l++ {
				if dp[i-l] && words[s[i-l:i]] {
					dp[i] = true
					break
				}
			}
		}
		return dp[n]
	}},
	"jump-game-vii": {Arity: 3, Call: func(args []any) any {
		s := sets.Str(args[0], binaryJump)
		sets.Need(len(s) >= 2 && len(s) <= 100_000 && s[0] == '0')
		minJump := sets.Int(args[1], 1, len(s)-1)
		maxJump := sets.Int(args[2], minJump, len(s)-1)
		n := len(s)
		dp := make([]bool, n)
		dp[0] = true
		window := 0
		for i := 1; i < n; i++ {
			if i >= minJump && dp[i-minJump] {
				window++
			}
			if i > maxJump && dp[i-maxJump-1] {
				window--
			}
			dp[i] = s[i] == '0' && window > 0
		}
		return dp[n-1]
	}},
	"number-of-people-aware-of-a-secret": {Arity: 3, Call: func(args []any) any {
		const mod = 1_000_000_007
		n := sets.Int(args[0], 2, 1000)
		delay := sets.Int(args[1], 1, n-1)
		forget := sets.Int(args[2], delay+1, n)
		dp := make([]int, n+1)
		dp[1] = 1
		share := 0
		for day := 2; day <= n; day++ {
			if day-delay >= 1 {
				share = (share + dp[day-delay]) % mod
			}
			if day-forget >= 1 {
				share = (share - dp[day-forget] + mod) % mod
			}
			dp[day] = share
		}
		ans := 0
		for day := n - forget + 1; day <= n; day++ {
			ans = (ans + dp[day]) % mod
		}
		return sets.Py(ans)
	}},
	"partition-equal-subset-sum": {Arity: 1, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 200, 1, 100)
		total := 0
		for _, x := range nums {
			total += x
		}
		if total%2 != 0 {
			return false
		}
		target := total / 2
		dp := make([]bool, target+1)
		dp[0] = true
		for _, x := range nums {
			for s := target; s >= x; s-- {
				if dp[s-x] {
					dp[s] = true
				}
			}
			if dp[target] {
				return true
			}
		}
		return dp[target]
	}},
	"target-sum": {Arity: 2, Call: func(args []any) any {
		nums := sets.Ints(args[0], 1, 20, 0, 1000)
		target := sets.Int(args[1], -1000, 1000)
		total := 0
		for _, x := range nums {
			total += x
		}
		sets.Need(total <= 1000)
		if target < -total || target > total || (total+target)%2 != 0 {
			return sets.Py(0)
		}
		p := (total + target) / 2
		dp := make([]int, p+1)
		dp[0] = 1
		for _, x := range nums {
			for s := p; s >= x; s-- {
				dp[s] += dp[s-x]
			}
		}
		return sets.Py(dp[p])
	}},
	"coin-change-ii": {Arity: 2, Call: func(args []any) any {
		amount := sets.Int(args[0], 0, 5000)
		coins := sets.Ints(args[1], 1, 300, 1, 5000)
		seen := make(map[int]bool, len(coins))
		for _, c := range coins {
			sets.Need(!seen[c])
			seen[c] = true
		}
		dp := make([]int64, amount+1)
		dp[0] = 1
		for _, c := range coins {
			for s := c; s <= amount; s++ {
				dp[s] += dp[s-c]
				sets.Need(dp[s] <= math.MaxInt32)
			}
		}
		return sets.Py(int(dp[amount]))
	}},
	"last-stone-weight-ii": {Arity: 1, Call: func(args []any) any {
		stones := sets.Ints(args[0], 1, 30, 1, 100)
		total := 0
		for _, x := range stones {
			total += x
		}
		half := total / 2
		dp := make([]bool, half+1)
		dp[0] = true
		for _, x := range stones {
			for s := half; s >= x; s-- {
				if dp[s-x] {
					dp[s] = true
				}
			}
		}
		for s := half; s >= 0; s-- {
			if dp[s] {
				return sets.Py(total - 2*s)
			}
		}
		return sets.Py(total)
	}},
}
