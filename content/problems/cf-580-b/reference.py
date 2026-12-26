import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, d = data[0], data[1]
    friends = [(data[2 + 2 * i], data[3 + 2 * i]) for i in range(n)]
    friends.sort()

    l = 0
    cur = 0
    best = 0
    for r in range(n):
        cur += friends[r][1]
        while friends[r][0] - friends[l][0] >= d:
            cur -= friends[l][1]
            l += 1
        if cur > best:
            best = cur
    print(best)


solve()
