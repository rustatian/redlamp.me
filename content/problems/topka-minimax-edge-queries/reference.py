import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    q = int(data[2])
    pos = 3
    edges = [
        (int(data[pos + 3 * i + 2]), int(data[pos + 3 * i]), int(data[pos + 3 * i + 1]))
        for i in range(m)
    ]
    pos += 3 * m
    queries = [int(data[pos + j]) for j in range(q)]

    edges.sort()
    order = sorted(range(q), key=lambda i: queries[i])
    parent = list(range(n))
    size = [1] * n
    ans = [0] * q
    pairs = 0
    idx = 0
    for qi in order:
        lim = queries[qi]
        while idx < m and edges[idx][0] <= lim:
            _, u, v = edges[idx]
            idx += 1
            while parent[u] != u:
                parent[u] = parent[parent[u]]
                u = parent[u]
            while parent[v] != v:
                parent[v] = parent[parent[v]]
                v = parent[v]
            if u != v:
                pairs += size[u] * size[v]
                if size[u] < size[v]:
                    u, v = v, u
                parent[v] = u
                size[u] += size[v]
        ans[qi] = pairs
    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    m = r.Int(0, 60_000)
    q = r.Int(1, 50_000)
    for _ in range(m):
        r.Int(0, n - 1)
        r.Int(0, n - 1)
        r.Int(0, 10**9)
    for _ in range(q):
        r.Int(0, 10**9)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(n: int, edges: list[tuple[int, int, int]], queries: list[int]) -> str:
        lines = [f"{n} {len(edges)} {len(queries)}"]
        lines.extend(f"{u} {v} {w}" for u, v, w in edges)
        lines.append(" ".join(str(x) for x in queries))
        return Lines(lines)

    return [
        pack(1, [], [0, 10**9]),
        pack(5, [], [0, 10, 100]),
        pack(4, [(0, 1, 1), (1, 2, 3), (2, 3, 5)], [10, 3, 0, 2]),
        pack(4, [(0, 1, 0), (1, 2, 0), (2, 3, 0)], [0]),
        pack(30, [(Between(random, 0, 29), Between(random, 0, 29), Between(random, 0, 20)) for _ in range(40)], [Between(random, 0, 25) for _ in range(20)]),
        pack(5000, [(i, i + 1, i + 1) for i in range(4999)], [0, 1000, 4999, 10**9]),
        pack(5000, [(Between(random, 0, 4999), Between(random, 0, 4999), Between(random, 0, 1000)) for _ in range(8000)], [Between(random, 0, 1200) for _ in range(5000)]),
        pack(20_000, [(i, i + 1, 10**9) for i in range(10_000)], [10**9 - 1, 10**9]),
        pack(1000, [(0, i, i % 10) for i in range(1, 1000)], list(range(12))),
        pack(50_000, [(i, i + 1, 1) for i in range(2000)], [0, 1] * 2500),
    ]
