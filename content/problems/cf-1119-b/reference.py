import sys

data = list(map(int, sys.stdin.buffer.read().split()))
n = data[0]
h = data[1]
a = data[2:2 + n]


def can_fit(k):
    b = sorted(a[:k], reverse=True)
    return sum(b[::2]) <= h


lo = 1
hi = n
while lo < hi:
    # Округляем середину вверх, чтобы при lo = mid не зациклиться
    mid = (lo + hi + 1) // 2
    if can_fit(mid):
        lo = mid
    else:
        hi = mid - 1

print(lo)
