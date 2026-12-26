import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, t = data[0], data[1]
    a = data[2 : 2 + n]

    l = 0
    s = 0
    best = 0
    for r in range(n):
        s += a[r]
        while s > t:
            s -= a[l]
            l += 1
        length = r - l + 1
        if length > best:
            best = length
    print(best)


solve()
