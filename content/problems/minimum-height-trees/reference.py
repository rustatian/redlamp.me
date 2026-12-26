class Solution:
    def findMinHeightTrees(self, n: int, edges: list[list[int]]) -> list[int]:
        if n <= 2:
            return list(range(n))

        adj = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)

        degree = [len(neighbors) for neighbors in adj]
        leaves = [v for v in range(n) if degree[v] == 1]
        remaining = n
        while remaining > 2:
            remaining -= len(leaves)
            next_leaves = []
            for leaf in leaves:
                degree[leaf] = 0
                for u in adj[leaf]:
                    if degree[u] > 0:
                        degree[u] -= 1
                        if degree[u] == 1:
                            next_leaves.append(u)
            leaves = next_leaves
        return leaves


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 20_000)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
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

    def make_input(parent: list[int]) -> list[object]:
        return [len(parent), TreeEdges(random, parent, 0, False)]

    return Calls([
        [1, []],
        make_input(PathShape(2)),
        make_input(StarShape(10)),
        make_input(PathShape(9)),
        make_input(PathShape(10)),
        make_input(RandomShape(random, 10)),
        *(make_input(RandomShape(random, Between(random, 100, 5000))) for _ in range(4)),
        make_input(PathShape(20000)),
        make_input(RandomShape(random, 20000)),
        make_input(ChainWithLeaves(20000)),
    ])
