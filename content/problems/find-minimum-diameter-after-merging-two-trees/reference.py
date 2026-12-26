def diameter(edges):
    size = len(edges) + 1
    degree = [0] * size
    neighbor_sum = [0] * size
    for a, b in edges:
        degree[a] += 1
        degree[b] += 1
        neighbor_sum[a] += b
        neighbor_sum[b] += a

    leaves = [v for v in range(size) if degree[v] == 1]
    remaining = size
    rounds = 0
    while remaining > 2:
        remaining -= len(leaves)
        next_leaves = []
        for leaf in leaves:
            neighbor = neighbor_sum[leaf]
            neighbor_sum[neighbor] -= leaf
            degree[neighbor] -= 1
            if degree[neighbor] == 1:
                next_leaves.append(neighbor)
        leaves = next_leaves
        rounds += 1
    return 2 * rounds + remaining - 1


class Solution:
    def minimumDiameterAfterMerge(self, edges1: list[list[int]], edges2: list[list[int]]) -> int:
        d1 = diameter(edges1)
        d2 = diameter(edges2)
        r1 = (d1 + 1) // 2
        r2 = (d2 + 1) // 2
        return max(d1, d2, r1 + 1 + r2)


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    for arg in args:
        Need(isinstance(arg, (list, tuple)) and len(arg) < 100_000)
        n = len(arg) + 1
        edges = EdgePairs(arg, n - 1, 0, n - 1)
        CheckTree(n, edges, 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def edges_for(parent: list[int]) -> list[list[int]]:
        label = labels(len(parent), 0, False)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def random_edges(n: int) -> list[list[int]]:
        return edges_for(random_shape(n))

    return Calls([
        [[], []],
        [[], edges_for(path_shape(10))],
        [edges_for(star_shape(Between(random, 2, 10))), edges_for(star_shape(Between(random, 2, 10)))],
        [edges_for(path_shape(5)), edges_for(path_shape(7))],
        [edges_for(path_shape(4)), edges_for(path_shape(6))],
        [random_edges(10), random_edges(10)],
        *(
            [random_edges(Between(random, 100, 5000)), random_edges(Between(random, 100, 5000))]
            for _ in range(3)
        ),
        [edges_for(path_shape(30000)), edges_for(path_shape(30000))],
        [random_edges(30000), random_edges(30000)],
        [edges_for(path_shape(30000)), edges_for(star_shape(30000))],
    ])
