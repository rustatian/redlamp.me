from collections import deque


class Solution:
    def shortestPathEdges(self, n: int, edges: list[list[int]], s: int, t: int) -> int:
        if s == t:
            return 0
        adj: list[list[int]] = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)
        dist = [-1] * n
        dist[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if dist[v] == -1:
                    if v == t:
                        return dist[u] + 1
                    dist[v] = dist[u] + 1
                    q.append(v)
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 50_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and len(edges) <= 80_000)
    for e in edges:
        Need(isinstance(e, (list, tuple)) and len(e) == 2)
        Int(e[0], 0, n - 1)
        Int(e[1], 0, n - 1)
    Int(args[2], 0, n - 1)
    Int(args[3], 0, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [1, [], 0, 0],
        [2, [], 0, 1],
        [2, [[0, 1]], 0, 1],
        [4, [[0, 1], [1, 2], [2, 3], [0, 3]], 0, 3],
        [6, [[0, 1], [1, 2], [3, 4], [4, 5]], 0, 5],
        [20, [[Between(random, 0, 19), Between(random, 0, 19)] for _ in range(30)], 0, 19],
        [10_000, [[i, i + 1] for i in range(9999)], 0, 9999],
        [10_000, [[0, i] for i in range(1, 10_000)], 5000, 9999],
        [5000, [[Between(random, 0, 4999), Between(random, 0, 4999)] for _ in range(10_000)], 0, 4999],
        [1000, [[i, i + 1] for i in range(500)] + [[i, i + 1] for i in range(501, 999)], 0, 999],
    ])
