import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m, d = data[0], data[1], data[2]
    cells = data[3 : 3 + n * m]

    rem = cells[0] % d
    q = []
    for x in cells:
        if x % d != rem:
            print(-1)
            return
        q.append((x - rem) // d)

    q.sort()
    median = q[len(q) // 2]
    moves = sum(abs(x - median) for x in q)
    print(moves)


solve()
