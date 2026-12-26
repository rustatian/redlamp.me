import sys
from collections import Counter


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    cnt = Counter(int(x) for x in data[1 : n + 1])

    best = 0
    for x, c in cnt.items():
        total = c
        for d in range(1, 6):
            total += cnt.get(x + d, 0)
        if total > best:
            best = total

    print(best)


if __name__ == "__main__":
    solve()
