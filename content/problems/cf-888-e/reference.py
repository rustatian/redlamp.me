import sys
from bisect import bisect_left


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    n, m = data[0], data[1]
    a = [x % m for x in data[2 : 2 + n]]
    mid = n // 2

    def subset_sums(arr: list[int]) -> list[int]:
        sums = [0]
        for x in arr:
            sums.extend([(s + x) % m for s in sums])
        return sums

    left = sorted(set(subset_sums(a[:mid])))
    right = set(subset_sums(a[mid:]))
    ans = 0
    last = left[-1]
    for r in right:
        need = m - 1 - r
        idx = bisect_left(left, need)
        if idx < len(left) and left[idx] == need:
            print(m - 1)
            return
        if idx > 0:
            v = r + left[idx - 1]
            if v > ans:
                ans = v
        v = (r + last) % m
        if v > ans:
            ans = v
    print(ans)


solve()
