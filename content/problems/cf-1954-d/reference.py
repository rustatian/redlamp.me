import sys


def solve() -> None:
    mod = 998244353
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    a = sorted(data[1:])
    if n == 1:
        print(a[0] % mod)
        return

    total = sum(a)
    has_odd = 1 if any(x & 1 for x in a) else 0
    inv2 = (mod + 1) // 2
    # Sum of ceil(sum(S) / 2) over all 2^n subsets.
    ans = (total + has_odd) * pow(2, n - 1, mod) % mod * inv2 % mod

    limit = min(a[-1] - 1, total - a[-1])
    if limit <= 0:
        print(ans)
        return

    # Initialize dp with all copies of the smallest value v0.
    v0 = a[0]
    idx = 0
    while idx < n and a[idx] == v0:
        idx += 1
    c0 = idx
    comp0 = v0 - ((v0 + 1) >> 1)
    if comp0:
        ans = (ans + c0 * comp0) % mod

    dp = [0] * (limit + 1)
    dp[0] = 1
    comb = 1
    max_m = min(c0, limit // v0)
    for m in range(1, max_m + 1):
        comb = comb * (c0 - m + 1) % mod * pow(m, mod - 2, mod) % mod
        dp[m * v0] = comb
    cur = max_m * v0

    while idx < n:
        x = a[idx]
        idx += 1
        upper = x - 1 if x - 1 < cur else cur
        add = 0
        for j in range(upper + 1):
            w = dp[j]
            if w:
                add += w * (x - ((x + j + 1) >> 1))
        ans = (ans + add) % mod

        if idx < n and x <= limit:
            new_cur = cur + x
            if new_cur > limit:
                new_cur = limit
            dp[x : new_cur + 1] = [
                (u + v) % mod for u, v in zip(dp[x : new_cur + 1], dp)
            ]
            cur = new_cur

    print(ans)


solve()
