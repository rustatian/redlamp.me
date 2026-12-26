import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, k = data[0], data[1]

    parent = list(range(n + 1))
    size = [1] * (n + 1)

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    sad = 0
    pos = 2
    for _ in range(k):
        x, y = data[pos], data[pos + 1]
        pos += 2
        rx = find(x)
        ry = find(y)
        if rx == ry:
            sad += 1
        else:
            if size[rx] < size[ry]:
                rx, ry = ry, rx
            parent[ry] = rx
            size[rx] += size[ry]

    print(sad)


solve()
