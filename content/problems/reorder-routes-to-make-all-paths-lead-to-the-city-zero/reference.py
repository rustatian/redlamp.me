class Solution:
    def minReorder(self, n: int, connections: list[list[int]]) -> int:
        degree = [0] * n
        road_sum = [0] * n
        for i, (a, b) in enumerate(connections):
            degree[a] += 1
            degree[b] += 1
            road_sum[a] += i
            road_sum[b] += i

        leaves = [v for v in range(1, n) if degree[v] == 1]
        changes = 0
        while leaves:
            leaf = leaves.pop()
            i = road_sum[leaf]
            a, b = connections[i]
            if b == leaf:
                changes += 1
                neighbor = a
            else:
                neighbor = b
            degree[neighbor] -= 1
            road_sum[neighbor] -= i
            if neighbor != 0 and degree[neighbor] == 1:
                leaves.append(neighbor)
        return changes


def validate(raw_input: str) -> None:
    from constraints import CheckTree, EdgePairs, Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 2, 50_000)
    roads = EdgePairs(args[1], n - 1, 0, n - 1)
    CheckTree(n, roads, 0)
