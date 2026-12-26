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

    def make_input(parent: list[int]) -> list[object]:
        return [len(parent), tree(parent, 0, False)]

    return Calls([
        [1, []],
        make_input(path_shape(2)),
        make_input(star_shape(10)),
        make_input(path_shape(9)),
        make_input(path_shape(10)),
        make_input(random_shape(10)),
        *(make_input(random_shape(Between(random, 100, 5000))) for _ in range(4)),
        make_input(path_shape(20000)),
        make_input(random_shape(20000)),
        make_input(chain_with_leaves(20000)),
    ])
