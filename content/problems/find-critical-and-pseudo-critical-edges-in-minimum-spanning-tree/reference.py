class Solution:
    def findCriticalAndPseudoCriticalEdges(
        self, n: int, edges: list[list[int]]
    ) -> list[list[int]]:
        m = len(edges)
        indexed = sorted((w, u, v, i) for i, (u, v, w) in enumerate(edges))

        def kruskal(skip: int, force: int) -> int:
            parent = list(range(n))
            size = [1] * n

            def find(x: int) -> int:
                root = x
                while parent[root] != root:
                    root = parent[root]
                while parent[x] != root:
                    nxt = parent[x]
                    parent[x] = root
                    x = nxt
                return root

            def union(a: int, b: int) -> bool:
                ra = find(a)
                rb = find(b)
                if ra == rb:
                    return False
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]
                return True

            total = 0
            used = 0
            if force != -1:
                fu, fv, fw = edges[force]
                union(fu, fv)
                total += fw
                used += 1

            for w, u, v, idx in indexed:
                if idx == skip or idx == force:
                    continue
                if union(u, v):
                    total += w
                    used += 1
                    if used == n - 1:
                        return total

            return -1

        base_cost = kruskal(-1, -1)
        critical: list[int] = []
        pseudo: list[int] = []

        for i in range(m):
            without = kruskal(i, -1)
            if without == -1 or without > base_cost:
                critical.append(i)
            elif kruskal(-1, i) == base_cost:
                pseudo.append(i)

        return [critical, pseudo]


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 2, 100)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and 1 <= len(edges) <= min(200, n * (n - 1) // 2))
    seen: set[tuple[int, int]] = set()
    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    comps = n
    for edge in edges:
        Need(isinstance(edge, (list, tuple)) and len(edge) == 3)
        a = Int(edge[0], 0, n - 1)
        b = Int(edge[1], 0, n - 1)
        Need(a < b)
        Int(edge[2], 1, 1000)
        Need((a, b) not in seen)
        seen.add((a, b))
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra
            comps -= 1
    Need(comps == 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        Mulberry32,
        PathShape,
        RandomShape,
        Shuffle,
        TreeEdges,
    )

    random = Mulberry32(seed)

    def connected_weighted(n: int, m: int, w_lo: int, w_hi: int) -> list[list[int]]:
        parent_shape = RandomShape(random, n)
        raw_tree = TreeEdges(random, parent_shape, 0, False)
        seen: set[tuple[int, int]] = set()
        edges: list[list[int]] = []
        for u, v in raw_tree:
            a, b = (u, v) if u < v else (v, u)
            seen.add((a, b))
            edges.append([a, b, Between(random, w_lo, w_hi)])
        while len(edges) < m:
            u = Between(random, 0, n - 1)
            v = Between(random, 0, n - 2)
            if v >= u:
                v += 1
            a, b = (u, v) if u < v else (v, u)
            if (a, b) not in seen:
                seen.add((a, b))
                edges.append([a, b, Between(random, w_lo, w_hi)])
        Shuffle(random, edges)
        return edges

    # Tree of 100 nodes (all 99 edges are critical).
    tree_100 = [[a, b, Between(random, 1, 1000)] for a, b in [[min(u, v), max(u, v)] for u, v in TreeEdges(random, PathShape(100), 0, False)]]
    Shuffle(random, tree_100)

    # All-equal-weight cycle of 100 nodes (all 100 edges are pseudo-critical).
    eq_cycle = [[i, i + 1, 5] for i in range(99)] + [[0, 99, 5]]
    Shuffle(random, eq_cycle)

    # Max constraint case: n = 100, m = 200 with mixed equal and distinct weights.
    max_mixed = connected_weighted(100, 200, 1, 10)

    # Two cliques/cycles connected by one bridge.
    bridge_case = [
        [0, 1, 2], [1, 2, 2], [0, 2, 2],
        [2, 3, 10],
        [3, 4, 4], [4, 5, 4], [3, 5, 4],
        [0, 5, 50],
    ]

    cases = [
        [2, [[0, 1, 7]]],
        [3, [[0, 1, 1], [1, 2, 1], [0, 2, 2]]],
        [4, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 1], [0, 2, 1]]],
        [6, bridge_case],
        [10, connected_weighted(10, 20, 1, 3)],
        [15, connected_weighted(15, 35, 1, 5)],
        [20, connected_weighted(20, 60, 1, 1000)],
        [40, connected_weighted(40, 100, 1, 4)],
        [60, connected_weighted(60, 150, 1, 8)],
        [100, tree_100],
        [100, eq_cycle],
        [100, max_mixed],
    ]
    return Calls(cases)
