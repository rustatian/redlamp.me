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

    def make_input(parent: list[int], most: int) -> list[object]:
        return [tree(parent, 0, True), [Between(random, 1, most) for _ in range(len(parent))]]

    def star_values(root: int, most: int) -> list[object]:
        values = [Between(random, 1, most) for _ in range(10)]
        values[0] = root
        return [tree(star_shape(10), 0, True), values]

    return Calls([
        make_input(path_shape(2), 1_000_000_000),
        star_values(1, 1_000_000_000),
        star_values(1_000_000_000, 10),
        make_input(path_shape(10), 1_000_000_000),
        make_input(random_shape(10), 10),
        *(make_input(random_shape(Between(random, 100, 5000)), 1_000_000_000) for _ in range(4)),
        make_input(path_shape(20000), 1_000_000_000),
        make_input(random_shape(20000), 1_000_000_000),
        make_input(chain_with_leaves(20000), 3),
    ])
