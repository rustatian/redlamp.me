import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m = data[0], data[1]

    parent = list(range(n + 1))
    size = [1] * (n + 1)
    mx = list(range(n + 1))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a: int, b: int) -> bool:
        ra = find(a)
        rb = find(b)
        if ra == rb:
            return False
        if size[ra] < size[rb]:
            ra, rb = rb, ra
        parent[rb] = ra
        size[ra] += size[rb]
        if mx[rb] > mx[ra]:
            mx[ra] = mx[rb]
        return True

    pos = 2
    for _ in range(m):
        u, v = data[pos], data[pos + 1]
        pos += 2
        union(u, v)

    added = 0
    cur_max = 0
    for i in range(1, n + 1):
        if i <= cur_max:
            if union(i, cur_max):
                added += 1
        r = find(i)
        if mx[r] > cur_max:
            cur_max = mx[r]

    print(added)


solve()
