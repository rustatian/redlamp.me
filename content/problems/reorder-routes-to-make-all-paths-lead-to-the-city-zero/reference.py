class Solution:
    def minReorder(self, n: int, connections: list[list[int]]) -> int:
        degree = [0] * n
        road_sum = [0] * n
        for i, (a, b) in enumerate(connections):
            degree[a] += 1
            degree[b] += 1
            road_sum[a] += i
            road_sum[b] += i

        leaves = [v for v in range(1, n) if degree[v] == 1]
        changes = 0
        while leaves:
            leaf = leaves.pop()
            i = road_sum[leaf]
            a, b = connections[i]
            if b == leaf:
                changes += 1
                neighbor = a
            else:
                neighbor = b
            degree[neighbor] -= 1
            road_sum[neighbor] -= i
            if neighbor != 0 and degree[neighbor] == 1:
                leaves.append(neighbor)
        return changes


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 2, 50_000)
    roads = EdgePairs(args[1], n - 1, 0, n - 1)
    CheckTree(n, roads, 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        Calls,
        ChainWithLeaves,
        Labels,
        Mulberry32,
        PathShape,
        RandomShape,
        ShuffleEdges,
        StarShape,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def edges_of(parent: list[int], label: list[int]) -> list[list[int]]:
        return [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]

    def toward(edges: list[list[int]]) -> list[list[int]]:
        for e in edges:
            e[0], e[1] = e[1], e[0]
        return edges

    def away(parent: list[int]) -> list[list[int]]:
        return ShuffleEdges(random, edges_of(parent, Labels(random, len(parent), 0, True)), False)

    medium = []
    for _ in range(4):
        n = Between(random, 10, 5000)
        medium.append([n, TreeEdges(random, RandomShape(random, n), 0, False)])

    return Calls([
        [2, [[0, 1]]],
        [2, [[1, 0]]],
        [10, toward(away(StarShape(10)))],
        [10, away(StarShape(10))],
        [10, away(PathShape(10))],
        *medium,
        [50000, TreeEdges(random, PathShape(50000), 0, True)],
        [50000, TreeEdges(random, RandomShape(random, 50000), 0, False)],
        [50000, TreeEdges(random, ChainWithLeaves(50000), 0, True)],
        [50000, away(RandomShape(random, 50000))],
    ])
