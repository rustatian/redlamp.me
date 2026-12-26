import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m = data[0], data[1]

    parent = list(range(n + 1))
    size = [1] * (n + 1)
    edges = [0] * (n + 1)

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    pos = 2
    for _ in range(m):
        a, b = data[pos], data[pos + 1]
        pos += 2
        ra = find(a)
        rb = find(b)
        if ra == rb:
            edges[ra] += 1
        else:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            edges[ra] += edges[rb] + 1

    for i in range(1, n + 1):
        if parent[i] == i:
            v = size[i]
            if edges[i] != v * (v - 1) // 2:
                print("NO")
                return
    print("YES")


solve()
