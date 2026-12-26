class Solution:
    def maximumScoreAfterOperations(self, edges: list[list[int]], values: list[int]) -> int:
        n = len(values)
        neighbors = [[] for _ in range(n)]
        for a, b in edges:
            neighbors[a].append(b)
            neighbors[b].append(a)

        order = []
        stack = [(0, -1)]
        while stack:
            v, parent = stack.pop()
            order.append((v, parent))
            for child in reversed(neighbors[v]):
                if child != parent:
                    stack.append((child, v))

        size = [1] * n
        for v, parent in reversed(order):
            if parent != -1:
                size[parent] += size[v]

        total = sum(values)
        best = [total + 1] * (n + 1)
        best[0] = 0
        for i, (v, parent) in enumerate(order):
            end = i + size[v]
            best[end] = min(best[end], best[i] + values[v])
            if size[v] > 1:
                best[i + 1] = min(best[i + 1], best[i])
        return total - best[n]


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    raw_edges = args[0]
    Need(isinstance(raw_edges, (list, tuple)) and 1 <= len(raw_edges) < 20_000)
    n = len(raw_edges) + 1
    edges = EdgePairs(raw_edges, n - 1, 0, n - 1)
    Ints(args[1], n, n, 1, 1_000_000_000)
    CheckTree(n, edges, 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def make_input(parent: list[int], most: int) -> list[object]:
        return [TreeEdges(random, parent, 0, True), [Between(random, 1, most) for _ in range(len(parent))]]

    def star_values(root: int, most: int) -> list[object]:
        values = [Between(random, 1, most) for _ in range(10)]
        values[0] = root
        return [TreeEdges(random, StarShape(10), 0, True), values]

    return Calls([
        make_input(PathShape(2), 1_000_000_000),
        star_values(1, 1_000_000_000),
        star_values(1_000_000_000, 10),
        make_input(PathShape(10), 1_000_000_000),
        make_input(RandomShape(random, 10), 10),
        *(make_input(RandomShape(random, Between(random, 100, 5000)), 1_000_000_000) for _ in range(4)),
        make_input(PathShape(20000), 1_000_000_000),
        make_input(RandomShape(random, 20000), 1_000_000_000),
        make_input(ChainWithLeaves(20000), 3),
    ])
