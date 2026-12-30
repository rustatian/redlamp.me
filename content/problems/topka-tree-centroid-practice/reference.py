class Solution:
    def findTreeCentroids(self, n: int, edges: list[list[int]]) -> list[int]:
        adj: list[list[int]] = [[] for _ in range(n)]
        for u, v in edges:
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
        sub = [1] * n
        for u in reversed(order):
            p = parent[u]
            if p != -1:
                sub[p] += sub[u]
        half = n // 2
        res: list[int] = []
        for u in range(n):
            ok = (n - sub[u]) <= half
            if ok:
                for v in adj[u]:
                    if v != parent[u] and sub[v] > half:
                        ok = False
                        break
            if ok:
                res.append(u)
        return res


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 30_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and len(edges) == n - 1)
    p = list(range(n))
    def find(x: int) -> int:
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x
    for e in edges:
        Need(isinstance(e, (list, tuple)) and len(e) == 2)
        u = Int(e[0], 0, n - 1)
        v = Int(e[1], 0, n - 1)
        ru, rv = find(u), find(v)
        Need(ru != rv)
        p[rv] = ru


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [3, [[0, 1], [1, 2]]],
        [4, [[0, 1], [1, 2], [2, 3]]],
        [5, [[0, 1], [0, 2], [0, 3], [0, 4]]],
        [8, [[0, 1], [1, 2], [1, 3], [0, 4], [4, 5], [4, 6], [4, 7]]],
        [50, [[Between(random, 0, i - 1), i] for i in range(1, 50)]],
        [10_000, [[i, i + 1] for i in range(9999)]],
        [10_001, [[i, i + 1] for i in range(10_000)]],
        [10_000, [[0, i] for i in range(1, 10_000)]],
        [8000, [[Between(random, 0, i - 1), i] for i in range(1, 8000)]],
        [6000, [[i // 2, i + 1] for i in range(5999)]],
    ])
