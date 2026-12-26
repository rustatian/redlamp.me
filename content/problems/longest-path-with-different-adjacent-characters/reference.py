class Solution:
    def longestPath(self, parent: list[int], s: str) -> int:
        n = len(parent)
        degree = [0] * n
        neighbor_sum = [0] * n
        for v in range(1, n):
            p = parent[v]
            if s[v] != s[p]:
                degree[v] += 1
                degree[p] += 1
                neighbor_sum[v] += p
                neighbor_sum[p] += v

        leaves = [v for v in range(n) if degree[v] <= 1]
        layers = 0
        while leaves:
            next_leaves = []
            width = 1
            for v in leaves:
                if degree[v] == 0:
                    continue
                width = 2
                u = neighbor_sum[v]
                degree[v] = 0
                degree[u] -= 1
                neighbor_sum[u] -= v
                if degree[u] == 1:
                    next_leaves.append(u)
            if not next_leaves:
                return 2 * layers + width
            leaves = next_leaves
            layers += 1


def validate(raw_input: str) -> None:
    from constraints import CheckParentTree, Ints, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 2)
    parents = Ints(args[0], 1, 100_000, -1, 99_999)
    n = len(parents)
    s = Str(args[1], r"[a-z]+")
    Need(len(s) == n)
    CheckParentTree(parents, 0)
