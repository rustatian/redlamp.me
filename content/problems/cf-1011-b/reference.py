import sys
from collections import Counter


def solve():
    tokens = sys.stdin.read().split()
    n = int(tokens[0])
    m = int(tokens[1])
    cnt = Counter(map(int, tokens[2 : 2 + m]))

    lo = 0
    hi = m // n
    while lo < hi:
        # Bias mid upward so [lo, hi] shrinks when lo = mid
        mid = (lo + hi + 1) // 2
        people = sum(c // mid for c in cnt.values())
        if people >= n:
            lo = mid
        else:
            hi = mid - 1

    print(lo)


if __name__ == "__main__":
    solve()
