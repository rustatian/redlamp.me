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
    def minimumSpanningCost(self, n: int, edges: list[list[int]]) -> int:
        if n == 1:
            return 0
        dsu = DSU(n)
        total = 0
        used = 0
        for u, v, w in sorted(edges, key=lambda edge: edge[2]):
            if dsu.union(u, v):
                total += w
                used += 1
                if used == n - 1:
                    return total
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 50_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and len(edges) <= 100_000)
    for edge in edges:
        Need(isinstance(edge, (list, tuple)) and len(edge) == 3)
        u = Int(edge[0], 0, n - 1)
        v = Int(edge[1], 0, n - 1)
        Need(u != v)
        Int(edge[2], -1_000_000, 1_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def rand_weighted_edges(n: int, m: int, w_lo: int, w_hi: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(m):
            u = Between(random, 0, n - 1)
            v = Between(random, 0, n - 2)
            if v >= u:
                v += 1
            out.append([u, v, Between(random, w_lo, w_hi)])
        return out

    def connected_case(n: int, extra: int, w_lo: int, w_hi: int) -> list[list[int]]:
        perm = list(range(n))
        Shuffle(random, perm)
        edges = [[perm[i], perm[Between(random, 0, i - 1)], Between(random, w_lo, w_hi)] for i in range(1, n)]
        edges += rand_weighted_edges(n, extra, w_lo, w_hi)
        Shuffle(random, edges)
        return edges

    # Disconnected dense component leaving 1 isolated vertex.
    disc_edges = connected_case(19_999, 20_000, -1000, 1000)

    # Large connected graph with negative and positive weights.
    big_edges = connected_case(20_000, 30_000, -1_000_000, 1_000_000)

    # Parallel edges with wildly varying weights.
    par_edges: list[list[int]] = []
    for i in range(99):
        par_edges.append([i, i + 1, 1000])
        par_edges.append([i, i + 1, -i])
        par_edges.append([i + 1, i, 500])
    Shuffle(random, par_edges)

    cases = [
        [1, []],
        [5, []],
        [2, [[0, 1, -1_000_000], [1, 0, 1_000_000]]],
        [6, [[0, 1, 0], [1, 2, 0], [2, 3, 0], [3, 4, 0], [4, 5, 0], [0, 5, -5]]],
        [100, par_edges],
        [10, rand_weighted_edges(10, 20, -100, 100)],
        [30, connected_case(30, 50, -50, 50)],
        [200, connected_case(200, 400, 1, 1000)],
        [200, connected_case(200, 400, 7, 7)],
        [2000, connected_case(2000, 4000, -1000, 1000)],
        [20_000, disc_edges],
        [20_000, big_edges],
    ]
    return Calls(cases)
