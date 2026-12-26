import sys


def solve() -> None:
    tokens = sys.stdin.buffer.read().split()
    t = tokens[0]
    n = int(tokens[1])
    nt = len(t)
    mod1 = 1_000_000_007
    mod2 = 1_000_000_009
    base1 = 131
    base2 = 137

    by_len = {}
    for s in tokens[2:2 + n]:
        ls = len(s)
        if ls > nt:
            continue
        h1 = 0
        h2 = 0
        for ch in s:
            v = ch - 96
            h1 = (h1 * base1 + v) % mod1
            h2 = (h2 * base2 + v) % mod2
        key = h1 * mod2 + h2
        bucket = by_len.get(ls)
        if bucket is None:
            by_len[ls] = {key: 1}
        else:
            bucket[key] = bucket.get(key, 0) + 1

    pref1 = [0] * (nt + 1)
    pref2 = [0] * (nt + 1)
    pow1 = [1] * (nt + 1)
    pow2 = [1] * (nt + 1)
    for i, ch in enumerate(t):
        v = ch - 96
        pref1[i + 1] = (pref1[i] * base1 + v) % mod1
        pref2[i + 1] = (pref2[i] * base2 + v) % mod2
        pow1[i + 1] = (pow1[i] * base1) % mod1
        pow2[i + 1] = (pow2[i] * base2) % mod2

    lens = sorted(by_len)
    dp = [0] * (nt + 1)
    dp[0] = 1
    for i in range(1, nt + 1):
        total = 0
        p1i = pref1[i]
        p2i = pref2[i]
        for ls in lens:
            if ls > i:
                break
            j = i - ls
            if dp[j] == 0:
                continue
            h1 = (p1i - pref1[j] * pow1[ls]) % mod1
            h2 = (p2i - pref2[j] * pow2[ls]) % mod2
            cnt = by_len[ls].get(h1 * mod2 + h2)
            if cnt:
                total = (total + dp[j] * cnt) % mod1
        dp[i] = total
    print(dp[nt])


solve()
