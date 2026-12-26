import sys

data = list(map(int, sys.stdin.buffer.read().split()))
t = data[0]
idx = 1
out = []

for _ in range(t):
    n = data[idx]
    x = data[idx + 1]
    idx += 2
    a = sorted(data[idx:idx + n])
    idx += n

    pref = 0
    ans = 0
    hi_limit = x
    for i, price in enumerate(a, 1):
        pref += price
        if pref > x:
            break
        # Находим наибольшее k >= 0, при котором pref + i * k <= x
        lo = 0
        hi = min(hi_limit, x - pref)
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if pref + i * mid <= x:
                lo = mid
            else:
                hi = mid - 1
        hi_limit = lo
        ans += lo + 1
    out.append(str(ans))

sys.stdout.write("\n".join(out) + "\n")
