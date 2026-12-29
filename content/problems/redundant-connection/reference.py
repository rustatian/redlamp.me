class Solution:
    def findRedundantConnection(self, edges: list[list[int]]) -> list[int]:
        n = len(edges)
        parent = list(range(n + 1))
        size = [1] * (n + 1)

        def find(x: int) -> int:
            root = x
            while parent[root] != root:
                root = parent[root]
            while parent[x] != root:
                nxt = parent[x]
                parent[x] = root
                x = nxt
            return root

        for a, b in edges:
            ra = find(a)
            rb = find(b)
            if ra == rb:
                return [a, b]
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]

        return []


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    edges = args[0]
    Need(isinstance(edges, (list, tuple)) and 3 <= len(edges) <= 1000)
    n = len(edges)
    seen: set[tuple[int, int]] = set()
    parent = list(range(n + 1))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    comps = n
    for edge in edges:
        a, b = Ints(edge, 2, 2, 1, n)
        Need(a < b)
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
        ShuffleEdges,
        StarShape,
        TreeEdges,
    )

    random = Mulberry32(seed)

    def make_case(parent_shape: list[int]) -> list[list[int]]:
        n = len(parent_shape)
        raw_tree = TreeEdges(random, parent_shape, 1, False)
        seen: set[tuple[int, int]] = set()
        edges: list[list[int]] = []
        for u, v in raw_tree:
            a, b = (u, v) if u < v else (v, u)
            seen.add((a, b))
            edges.append([a, b])
        while True:
            u = Between(random, 1, n)
            v = Between(random, 1, n - 1)
            if v >= u:
                v += 1
            a, b = (u, v) if u < v else (v, u)
            if (a, b) not in seen:
                edges.append([a, b])
                break
        return ShuffleEdges(random, edges, False)

    # Pure cycle of size 1000.
    big_cycle = [[i, i + 1] for i in range(1, 1000)] + [[1, 1000]]
    ShuffleEdges(random, big_cycle, False)

    cases = [
        [[[1, 3], [2, 3], [1, 2]]],
        [[[1, 2], [2, 3], [1, 3], [3, 4], [4, 5]]],
        [make_case(PathShape(5))],
        [make_case(StarShape(6))],
        [make_case(RandomShape(random, 12))],
        [make_case(RandomShape(random, 30))],
        [make_case(PathShape(100))],
        [make_case(RandomShape(random, 250))],
        [make_case(StarShape(500))],
        [make_case(RandomShape(random, 700))],
        [make_case(RandomShape(random, 1000))],
        [big_cycle],
    ]
    return Calls(cases)
