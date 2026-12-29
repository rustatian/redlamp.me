import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    w = data[1]
    idx = 2
    counts: dict[tuple[int, ...], int] = {}
    ans = 0
    for _ in range(n):
        c = data[idx]
        idx += 1
        first = data[idx]
        key = tuple((data[idx + j] - first) % w for j in range(1, c))
        idx += c
        prev = counts.get(key, 0)
        ans += prev
        counts[key] = prev + 1
    print(ans)


solve()
