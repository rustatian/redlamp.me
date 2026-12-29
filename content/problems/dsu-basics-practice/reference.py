class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x: int) -> int:
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            nxt = self.parent[x]
            self.parent[x] = root
            x = nxt
        return root

    def union(self, a: int, b: int) -> bool:
        ra = self.find(a)
        rb = self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        return True


class Solution:
    def countComponents(self, n: int, edges: list[list[int]]) -> int:
        dsu = DSU(n)
        components = n
        for u, v in edges:
            if dsu.union(u, v):
                components -= 1
        return components


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 100_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and len(edges) <= 100_000)
    for edge in edges:
        u, v = Ints(edge, 2, 2, 0, n - 1)
        Need(u != v)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def random_edges(n: int, m: int) -> list[list[int]]:
        edges: list[list[int]] = []
        for _ in range(m):
            u = Between(random, 0, n - 1)
            v = Between(random, 0, n - 2)
            if v >= u:
                v += 1
            edges.append([u, v])
        return edges

    # Deep chain of 50_000 nodes with relabeling plus extra cycle edges.
    chain_n = 50_000
    perm = list(range(chain_n))
    Shuffle(random, perm)
    chain_edges = [[perm[i], perm[i + 1]] for i in range(chain_n - 1)]
    for i in range(0, 1000, 10):
        chain_edges.append([perm[0], perm[chain_n - 1 - i]])

    # 250 disjoint components of 200 nodes each = 50_000 nodes.
    many_comps: list[list[int]] = []
    perm2 = list(range(50_000))
    Shuffle(random, perm2)
    for base in range(0, 50_000, 200):
        for i in range(199):
            many_comps.append([perm2[base + i], perm2[base + i + 1]])

    # Star with duplicates.
    star_edges = [[0, i] for i in range(1, 5000)] + [[i, 0] for i in range(1, 5000)]
    Shuffle(random, star_edges)

    cases = [
        [1, []],
        [10, []],
        [2, [[0, 1], [1, 0], [0, 1]]],
        [6, [[0, 1], [2, 3], [4, 5], [1, 2], [3, 4], [0, 5]]],
        [25, random_edges(25, 12)],
        [40, random_edges(40, 20)],
        [200, random_edges(200, 180)],
        [1000, random_edges(1000, 900)],
        [5000, star_edges],
        [chain_n, chain_edges],
        [50_000, many_comps],
        [20_000, random_edges(20_000, 40_000)],
    ]
    return Calls(cases)
