from collections import deque


class Solution:
    def isBipartite(self, graph: list[list[int]]) -> bool:
        n = len(graph)
        color = [-1] * n

        for start in range(n):
            if color[start] != -1:
                continue
            color[start] = 0
            q = deque([start])
            while q:
                v = q.popleft()
                for u in graph[v]:
                    if color[u] == -1:
                        color[u] = 1 - color[v]
                        q.append(u)
                    elif color[u] == color[v]:
                        return False

        return True


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    graph = args[0]
    Need(isinstance(graph, (list, tuple)) and 1 <= len(graph) <= 100)
    n = len(graph)
    adj_sets: list[set[int]] = []
    for u, row in enumerate(graph):
        nbrs = Ints(row, 0, n - 1, 0, n - 1)
        s = set(nbrs)
        Need(len(s) == len(nbrs) and u not in s)
        adj_sets.append(s)
    for u in range(n):
        for v in adj_sets[u]:
            Need(u in adj_sets[v])


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def build_adj(n: int, edges: list[tuple[int, int]]) -> list[list[int]]:
        adj: list[set[int]] = [set() for _ in range(n)]
        for a, b in edges:
            adj[a].add(b)
            adj[b].add(a)
        return [sorted(s) for s in adj]

    def random_bipartite(n: int, edge_prob: float) -> list[list[int]]:
        side = [0 if random() < 0.5 else 1 for _ in range(n)]
        edges: list[tuple[int, int]] = []
        for u in range(n):
            for v in range(u + 1, n):
                if side[u] != side[v] and random() < edge_prob:
                    edges.append((u, v))
        return build_adj(n, edges)

    # Complete bipartite K_{50, 50} relabeled.
    perm = list(range(100))
    Shuffle(random, perm)
    k50_50_edges = [(perm[i], perm[50 + j]) for i in range(50) for j in range(50)]
    k50_50 = build_adj(100, k50_50_edges)

    # K_{50, 50} plus ONE same-side edge -> non-bipartite stress test.
    k50_50_bad = build_adj(100, k50_50_edges + [(perm[0], perm[1])])

    # Even cycle of length 100 (bipartite) vs odd cycle of length 99 (non-bipartite).
    even_100 = build_adj(100, [(i, (i + 1) % 100) for i in range(100)])
    odd_99 = build_adj(99, [(i, (i + 1) % 99) for i in range(99)])

    # Disconnected: bipartite component on 0..89 + 5-cycle on 95..99.
    disc_edges = [(i, i + 1) for i in range(89)] + [
        (95, 96), (96, 97), (97, 98), (98, 99), (99, 95)
    ]
    disc_odd = build_adj(100, disc_edges)

    # Empty graph on 100 vertices (all isolated -> bipartite).
    empty_100 = [[] for _ in range(100)]

    cases = [
        [[[]]],
        [build_adj(2, [(0, 1)])],
        [build_adj(3, [(0, 1), (1, 2), (2, 0)])],
        [random_bipartite(12, 0.4)],
        [random_bipartite(40, 0.25)],
        [random_bipartite(100, 0.2)],
        [empty_100],
        [even_100],
        [odd_99],
        [disc_odd],
        [k50_50],
        [k50_50_bad],
    ]
    return Calls(cases)
