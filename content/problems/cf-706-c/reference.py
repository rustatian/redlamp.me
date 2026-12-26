import sys


def solve() -> None:
    n_line = sys.stdin.readline()
    if not n_line:
        return
    n = int(n_line)
    costs = list(map(int, sys.stdin.readline().split()))

    inf = 10**18
    prev = sys.stdin.readline().strip()
    prev_rev = prev[::-1]
    dp_keep = 0
    dp_flip = costs[0]

    for i in range(1, n):
        cur = sys.stdin.readline().strip()
        cur_rev = cur[::-1]
        new_keep = inf
        new_flip = inf

        if dp_keep < inf:
            if prev <= cur and dp_keep < new_keep:
                new_keep = dp_keep
            if prev <= cur_rev and dp_keep + costs[i] < new_flip:
                new_flip = dp_keep + costs[i]

        if dp_flip < inf:
            if prev_rev <= cur and dp_flip < new_keep:
                new_keep = dp_flip
            if prev_rev <= cur_rev and dp_flip + costs[i] < new_flip:
                new_flip = dp_flip + costs[i]

        if new_keep == inf and new_flip == inf:
            print(-1)
            return

        prev, prev_rev = cur, cur_rev
        dp_keep, dp_flip = new_keep, new_flip

    print(min(dp_keep, dp_flip))


solve()
