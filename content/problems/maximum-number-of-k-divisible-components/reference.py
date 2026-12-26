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
