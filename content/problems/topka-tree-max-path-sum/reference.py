import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    val = [int(x) for x in data[1 : n + 1]]
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = n + 1
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)

    parent = [-1] * n
    order = [0]
    for u in order:
        for v in adj[u]:
            if v == parent[u]:
                continue
            parent[v] = u
            order.append(v)

    down = [0] * n
    ans = val[0]
    for u in reversed(order):
        best1 = 0
        best2 = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            cand = down[v]
            if cand > best1:
                best2 = best1
                best1 = cand
            elif cand > best2:
                best2 = cand
        down[u] = val[u] + best1
        total = val[u] + best1 + best2
        if total > ans:
            ans = total
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 30_000)
    for _ in range(n):
        r.Signed(-10**9, 10**9)
    p = list(range(n))
    def find(x: int) -> int:
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x
    for _ in range(n - 1):
        u = r.Int(0, n - 1)
        v = r.Int(0, n - 1)
        ru, rv = find(u), find(v)
        Need(ru != rv)
        p[rv] = ru
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(vals: list[int], edges: list[tuple[int, int]]) -> str:
        lines = [str(len(vals)), " ".join(str(x) for x in vals)]
        lines.extend(f"{u} {v}" for u, v in edges)
        return Lines(lines)

    return [
        pack([-10**9], []),
        pack([-100, -1, -50, -2], [(0, 1), (1, 2), (2, 3)]),
        pack([10, -3, 10], [(0, 1), (1, 2)]),
        pack([10, -20, 10], [(0, 1), (1, 2)]),
        pack([5, -1, 4, 3, -2], [(0, 1), (0, 2), (1, 3), (1, 4)]),
        pack([Between(random, -100, 100) for _ in range(50)], [(Between(random, 0, i - 1), i) for i in range(1, 50)]),
        pack([10**9] * 10_000, [(i, i + 1) for i in range(9999)]),
        pack([-(10**9)] * 9999 + [42], [(i, i + 1) for i in range(9999)]),
        pack([Between(random, -10**9, 10**9) for _ in range(10_000)], [(0, i) for i in range(1, 10_000)]),
        pack([Between(random, -1000, 1000) for _ in range(15_000)], [(Between(random, 0, i - 1), i) for i in range(1, 15_000)]),
    ]
