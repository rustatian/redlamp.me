class Solution:
    def minSpanningTreeCost(self, n: int, edges: list[list[int]]) -> int:
        if n == 1:
            return 0
        parent = list(range(n))
        size = [1] * n
        total = 0
        merges = 0
        for u, v, w in sorted(edges, key=lambda e: e[2]):
            ru, rv = u, v
            while parent[ru] != ru:
                parent[ru] = parent[parent[ru]]
                ru = parent[ru]
            while parent[rv] != rv:
                parent[rv] = parent[parent[rv]]
                rv = parent[rv]
            if ru != rv:
                if size[ru] < size[rv]:
                    ru, rv = rv, ru
                parent[rv] = ru
                size[ru] += size[rv]
                total += w
                merges += 1
                if merges == n - 1:
                    return total
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 50_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and len(edges) <= 80_000)
    for e in edges:
        Need(isinstance(e, (list, tuple)) and len(e) == 3)
        Int(e[0], 0, n - 1)
        Int(e[1], 0, n - 1)
        Int(e[2], 0, 10**9)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [1, []],
        [2, []],
        [3, [[0, 1, 0], [1, 2, 0]]],
        [4, [[0, 1, 1], [2, 3, 2]]],
        [4, [[0, 1, 10**9], [1, 2, 10**9], [2, 3, 10**9]]],
        [20, [[Between(random, 0, 19), Between(random, 0, 19), Between(random, 0, 100)] for _ in range(40)]],
        [5000, [[i, i + 1, 10**9] for i in range(4999)]],
        [5000, [[i, i + 1, Between(random, 0, 1000)] for i in range(4999)] + [[Between(random, 0, 4999), Between(random, 0, 4999), Between(random, 0, 1000)] for _ in range(5000)]],
        [2000, [[i, i + 1, 1] for i in range(1998)]],
        [5000, [[Between(random, 0, 4999), Between(random, 0, 4999), Between(random, 0, 10**9)] for _ in range(6000)]],
    ])
