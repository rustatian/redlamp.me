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
