class Solution:
    def minIncrease(self, n: int, edges: list[list[int]], cost: list[int]) -> int:
        neighbors = [[] for _ in range(n)]
        for a, b in edges:
            neighbors[a].append(b)
            neighbors[b].append(a)

        parent = [-1] * n
        score = cost.copy()
        stack = [0]
        leaves = []
        while stack:
            v = stack.pop()
            if v != 0 and len(neighbors[v]) == 1:
                leaves.append(v)
            for child in neighbors[v]:
                if child != parent[v]:
                    parent[child] = v
                    score[child] += score[v]
                    stack.append(child)

        leaves.sort(key=lambda leaf: score[leaf], reverse=True)
        first_score = [0] * n
        answer = 0
        for leaf in leaves:
            v = leaf
            while v != -1 and first_score[v] == 0:
                first_score[v] = score[leaf]
                v = parent[v]
            if v != -1 and first_score[v] > score[leaf]:
                answer += 1

        return answer


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 3)
    n = Int(args[0], 2, 100_000)
    edges = EdgePairs(args[1], n - 1, 0, n - 1)
    Ints(args[2], n, n, 1, 1_000_000_000)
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

    def make_input(parent: list[int], cost_fn) -> list[object]:
        n = len(parent)
        return [n, tree(parent, 0, True), [cost_fn() for _ in range(n)]]

    def up_to(most: int):
        return lambda: Between(random, 1, most)

    equal = Between(random, 1, 1_000_000_000)
    return Calls([
        make_input(path_shape(2), up_to(1_000_000_000)),
        make_input(star_shape(10), lambda: equal),
        make_input(star_shape(10), up_to(1_000_000_000)),
        make_input(path_shape(10), up_to(1_000_000_000)),
        make_input(random_shape(10), up_to(3)),
        *(
            make_input(random_shape(Between(random, 100, 5000)), up_to(most))
            for most in (3, 3, 1_000_000_000, 1_000_000_000)
        ),
        make_input(path_shape(50000), up_to(1_000_000_000)),
        make_input(random_shape(50000), up_to(3)),
        make_input(chain_with_leaves(50000), up_to(1_000_000_000)),
    ])
