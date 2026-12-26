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
    from gen import Between, Calls, ChainWithLeaves, Mulberry32, PathShape, RandomShape, TreeEdges
    random = Mulberry32(seed)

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
        return [n, TreeEdges(random, parent, 0, False), divisible(values, k), k]

    return Calls([
        [1, [], [Between(random, 0, 1_000_000_000)], 1],
        make_input(RandomShape(random, 8), 1_000_000_000, 1),
        make_input(RandomShape(random, 10), 0, Between(random, 1, 1_000_000_000)),
        make_input(RandomShape(random, 10), 20, Between(random, 2, 10)),
        *(
            make_input(RandomShape(random, Between(random, 100, 5000)), 1_000_000_000, Between(random, 2, 100))
            for _ in range(4)
        ),
        make_input(PathShape(30000), 5, 3),
        make_input(RandomShape(random, 30000), 1_000_000_000, 1_000_000_000),
        make_input(ChainWithLeaves(30000), 13, 7),
        make_input(RandomShape(random, 30000), 0, 1_000_000_000),
    ])
