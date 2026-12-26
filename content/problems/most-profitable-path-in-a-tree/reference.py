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
    )
    random = Mulberry32(seed)

    def game(parent: list[int], at: int) -> list[object]:
        label = Labels(random, len(parent), 0, True)
        amount = [2 * Between(random, -5000, 5000) for _ in range(len(parent))]
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return [ShuffleEdges(random, edges, True), label[at], amount]

    def leaf(parent: list[int]) -> list[object]:
        return game(parent, len(parent) - 1)

    medium = []
    for _ in range(4):
        n = Between(random, 100, 5000)
        medium.append(game(RandomShape(random, n), Between(random, 1, n - 1)))

    return Calls([
        leaf(PathShape(2)),
        leaf(PathShape(5)),
        leaf(PathShape(6)),
        game(StarShape(10), Between(random, 1, 9)),
        game(RandomShape(random, 10), Between(random, 1, 9)),
        *medium,
        leaf(PathShape(50000)),
        leaf(RandomShape(random, 50000)),
        leaf(ChainWithLeaves(50000)),
    ])
