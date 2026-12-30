class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n
        self.max_size = 1

    def find(self, x: int) -> int:
        p = self.parent
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x

    def union(self, a: int, b: int) -> None:
        ra = self.find(a)
        rb = self.find(b)
        if ra == rb:
            return
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.components -= 1
        if self.size[ra] > self.max_size:
            self.max_size = self.size[ra]


class Solution:
    def trackComponents(self, n: int, edges: list[list[int]]) -> list[list[int]]:
        dsu = DSU(n)
        ans: list[list[int]] = []
        for u, v in edges:
            dsu.union(u, v)
            ans.append([dsu.components, dsu.max_size])
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 50_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and 1 <= len(edges) <= 50_000)
    for e in edges:
        Need(isinstance(e, (list, tuple)) and len(e) == 2)
        Int(e[0], 0, n - 1)
        Int(e[1], 0, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [3, [[0, 0], [1, 1], [0, 1], [1, 0]]],
        [5, [[0, 1], [2, 3], [1, 3], [0, 2], [3, 4]]],
        [10, [[i, i + 1] for i in range(9)]],
        [50, [[Between(random, 0, 49), Between(random, 0, 49)] for _ in range(80)]],
        [5000, [[i, i + 1] for i in range(4999)] + [[0, 0]] * 2000 + [[4999, 4999]] * 2000],
        [10_000, [[i + 1, i] for i in range(9999)] + [[0, 0]] * 2000 + [[9999, 9999]] * 2000],
        [5000, [[0, i] for i in range(1, 5000)]],
        [5000, [[i, 0] for i in range(1, 5000)] + [[0, 0]] * 1000 + [[4999, 4999]] * 1000],
        [5000, [[Between(random, 0, 4999), Between(random, 0, 4999)] for _ in range(8000)]],
        [50_000, [[i, i + 1] for i in range(10_000)]],
        [1000, [[i % 500, (i + 1) % 500] for i in range(5000)]],
    ])
