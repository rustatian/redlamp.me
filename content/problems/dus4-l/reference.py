import bisect
import sys

data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
a = data[2 : 2 + n]

if k == 1:
    a.sort()
    med = a[n // 2]
    print(sum(abs(x - med) for x in a))
else:
    groups = [sorted(a[r::k]) for r in range(k)]
    prefs = []
    for g in groups:
        p = [0] * (len(g) + 1)
        for i, val in enumerate(g):
            p[i + 1] = p[i] + val
        prefs.append(p)
    half = (n + 1) // 2

    def cost(s, d):
        total = 0
        for r, g in enumerate(groups):
            target = s + r * d
            pos = bisect.bisect_left(g, target)
            p = prefs[r]
            total += target * pos - p[pos]
            total += (p[-1] - p[pos]) - target * (len(g) - pos)
        return total

    def best_for_d(d):
        lo = min(groups[r][0] - r * d for r in range(k))
        hi = max(groups[r][-1] - r * d for r in range(k))
        while lo < hi:
            mid = (lo + hi) // 2
            cnt = 0
            for r, g in enumerate(groups):
                cnt += bisect.bisect_right(g, mid + r * d)
            if cnt >= half:
                hi = mid
            else:
                lo = mid + 1
        return cost(lo, d)

    d_lo, d_hi = -2_000_000_000, 2_000_000_000
    while d_lo < d_hi:
        mid = (d_lo + d_hi) // 2
        if best_for_d(mid) <= best_for_d(mid + 1):
            d_hi = mid
        else:
            d_lo = mid + 1

    print(best_for_d(d_lo))
