class Solution:
    def maxKDivisibleComponents(
        self, n: int, edges: list[list[int]], values: list[int], k: int
    ) -> int:
        neighbors = [[] for _ in range(n)]
        for a, b in edges:
            neighbors[a].append(b)
            neighbors[b].append(a)

        degree = [len(row) for row in neighbors]
        leaves = [v for v in range(n) if degree[v] == 1]
        total = values.copy()
        cuts = 0
        for _ in range(n - 1):
            v = leaves.pop()
            for u in neighbors[v]:
                if degree[u] > 0:
                    break
            if total[v] % k == 0:
                cuts += 1
            else:
                total[u] += total[v]
            degree[v] = 0
            degree[u] -= 1
            if degree[u] == 1:
                leaves.append(u)
        return cuts + 1


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 30_000)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    values = Ints(args[2], n, n, 0, 1_000_000_000)
    k = Int(args[3], 1, 1_000_000_000)
    CheckTree(n, edges, 0)
    Need(sum(values) % k == 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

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

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def divisible(values: list[int], k: int) -> list[int]:
        r = sum(values) % k
        if r == 0:
            return values
        for i, x in enumerate(values):
            if x >= r:
                values[i] -= r
                return values
        values[Between(random, 0, len(values) - 1)] += k - r
        return values

    def make_input(parent: list[int], most: int, k: int) -> list[object]:
        n = len(parent)
        values = [Between(random, 0, most) for _ in range(n)]
        return [n, tree(parent, 0, False), divisible(values, k), k]

    return Calls([
        [1, [], [Between(random, 0, 1_000_000_000)], 1],
        make_input(random_shape(8), 1_000_000_000, 1),
        make_input(random_shape(10), 0, Between(random, 1, 1_000_000_000)),
        make_input(random_shape(10), 20, Between(random, 2, 10)),
        *(
            make_input(random_shape(Between(random, 100, 5000)), 1_000_000_000, Between(random, 2, 100))
            for _ in range(4)
        ),
        make_input(path_shape(30000), 5, 3),
        make_input(random_shape(30000), 1_000_000_000, 1_000_000_000),
        make_input(chain_with_leaves(30000), 13, 7),
        make_input(random_shape(30000), 0, 1_000_000_000),
    ])
