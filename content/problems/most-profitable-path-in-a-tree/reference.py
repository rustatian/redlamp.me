class Solution:
    def mostProfitablePath(self, edges: list[list[int]], bob: int, amount: list[int]) -> int:
        n = len(amount)
        adj = [[] for _ in range(n)]
        for a, b in edges:
            adj[a].append(b)
            adj[b].append(a)

        order = [(0, -1, 0)]
        for v, parent, depth in order:
            for u in adj[v]:
                if u != parent:
                    order.append((u, v, depth + 1))

        bob_time = [n] * n
        bob_time[bob] = 0
        best = [0] * n
        for v, parent, depth in reversed(order):
            children = [u for u in adj[v] if u != parent]
            for u in children:
                bob_time[v] = min(bob_time[v], bob_time[u] + 1)

            if depth < bob_time[v]:
                best[v] = amount[v]
            elif depth == bob_time[v]:
                best[v] = amount[v] // 2
            if children:
                best[v] += max(best[u] for u in children)

        return best[0]


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 3)
    raw_edges = args[0]
    Need(isinstance(raw_edges, (list, tuple)) and 1 <= len(raw_edges) < 100_000)
    n = len(raw_edges) + 1
    edges = EdgePairs(raw_edges, n - 1, 0, n - 1)
    Int(args[1], 1, n - 1)
    amount = Ints(args[2], n, n, -10_000, 10_000)
    for a in amount:
        Need(a % 2 == 0)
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

    def game(parent: list[int], at: int) -> list[object]:
        label = labels(len(parent), 0, True)
        amount = [2 * Between(random, -5000, 5000) for _ in range(len(parent))]
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return [shuffle_edges(edges, True), label[at], amount]

    def leaf(parent: list[int]) -> list[object]:
        return game(parent, len(parent) - 1)

    medium = []
    for _ in range(4):
        n = Between(random, 100, 5000)
        medium.append(game(random_shape(n), Between(random, 1, n - 1)))

    return Calls([
        leaf(path_shape(2)),
        leaf(path_shape(5)),
        leaf(path_shape(6)),
        game(star_shape(10), Between(random, 1, 9)),
        game(random_shape(10), Between(random, 1, 9)),
        *medium,
        leaf(path_shape(50000)),
        leaf(random_shape(50000)),
        leaf(chain_with_leaves(50000)),
    ])
