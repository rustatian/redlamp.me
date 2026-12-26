import sys

MOD = 10**9 + 7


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

    pos = 2
    for _ in range(n - 1):
        u, v, color = data[pos], data[pos + 1], data[pos + 2]
        pos += 3
        if color == 0:
            ru = find(u)
            rv = find(v)
            if ru != rv:
                if size[ru] < size[rv]:
                    ru, rv = rv, ru
                parent[rv] = ru
                size[ru] += size[rv]

    bad = 0
    for i in range(1, n + 1):
        if parent[i] == i:
            bad = (bad + pow(size[i], k, MOD)) % MOD

    ans = (pow(n, k, MOD) - bad) % MOD
    print(ans)


solve()
