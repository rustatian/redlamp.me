class Solution:
    def findCenter(self, edges: list[list[int]]) -> int:
        n = len(edges) + 1
        degree = [0] * (n + 1)
        for a, b in edges:
            degree[a] += 1
            degree[b] += 1
        return degree.index(n - 1)


def validate(raw_input: str) -> None:
    from constraints import EdgePairs, Need, parse_call_args
    args = parse_call_args(raw_input, 1)
    raw_edges = args[0]
    Need(isinstance(raw_edges, (list, tuple)) and 2 <= len(raw_edges) < 100_000)
    n = len(raw_edges) + 1
    edges = EdgePairs(raw_edges, n - 1, 1, n)
    degree = [0] * (n + 1)
    for u, v in edges:
        degree[u] += 1
        degree[v] += 1
    centers = 0
    for d in degree[1:]:
        if d == n - 1:
            centers += 1
        else:
            Need(d == 1)
    Need(centers == 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, StarEdges
    random = Mulberry32(seed)

    medium = []
    for _ in range(4):
        n = Between(random, 5, 1000)
        medium.append([StarEdges(random, n, Between(random, 1, n))])

    return Calls([
        [[[2, 1], [3, 2]]],
        [[[1, 3], [2, 3]]],
        [[[1, 2], [3, 1], [1, 4]]],
        [[[4, 1], [2, 4], [4, 3]]],
        *medium,
        [StarEdges(random, 10000, Between(random, 1, 10000))],
        [StarEdges(random, 50000, 1)],
        [StarEdges(random, 50000, 50000)],
        [StarEdges(random, 50000, Between(random, 1, 50000))],
    ])
