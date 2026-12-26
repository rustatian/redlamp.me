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
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def edges_of(parent: list[int], label: list[int]) -> list[list[int]]:
        return [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def toward(edges: list[list[int]]) -> list[list[int]]:
        for e in edges:
            e[0], e[1] = e[1], e[0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        return shuffle_edges(edges_of(parent, labels(len(parent), base, keep_root)), True)

    def away(parent: list[int]) -> list[list[int]]:
        return shuffle_edges(edges_of(parent, labels(len(parent), 0, True)), False)

    medium = []
    for _ in range(4):
        n = Between(random, 10, 5000)
        medium.append([n, tree(random_shape(n), 0, False)])

    return Calls([
        [2, [[0, 1]]],
        [2, [[1, 0]]],
        [10, toward(away(star_shape(10)))],
        [10, away(star_shape(10))],
        [10, away(path_shape(10))],
        *medium,
        [50000, tree(path_shape(50000), 0, True)],
        [50000, tree(random_shape(50000), 0, False)],
        [50000, tree(chain_with_leaves(50000), 0, True)],
        [50000, away(random_shape(50000))],
    ])
