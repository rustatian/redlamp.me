class Solution:
    def makeConnected(self, n: int, connections: list[list[int]]) -> int:
        if len(connections) < n - 1:
            return -1

        parent = list(range(n))
        size = [1] * n
        components = n

        def find(x: int) -> int:
            root = x
            while parent[root] != root:
                root = parent[root]
            while parent[x] != root:
                nxt = parent[x]
                parent[x] = root
                x = nxt
            return root

        for a, b in connections:
            ra = find(a)
            rb = find(b)
            if ra != rb:
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]
                components -= 1

        return components - 1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 100_000)
    conns = args[1]
    Need(isinstance(conns, (list, tuple)) and len(conns) <= min(n * (n - 1) // 2, 100_000))
    seen: set[tuple[int, int]] = set()
    for edge in conns:
        a, b = Ints(edge, 2, 2, 0, n - 1)
        Need(a != b)
        key = (a, b) if a < b else (b, a)
        Need(key not in seen)
        seen.add(key)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def unique_edges(lo: int, hi: int, m: int) -> list[list[int]]:
        seen: set[tuple[int, int]] = set()
        out: list[list[int]] = []
        while len(out) < m:
            u = Between(random, lo, hi)
            v = Between(random, lo, hi - 1)
            if v >= u:
                v += 1
            key = (u, v) if u < v else (v, u)
            if key not in seen:
                seen.add(key)
                out.append([u, v])
        return out

    # Complete clique on 200 nodes (19_900 edges) plus 200 isolated nodes -> 200 operations.
    clique_edges = [[i, j] for i in range(200) for j in range(i + 1, 200)]
    Shuffle(random, clique_edges)

    # Connected chain of 50_000 nodes (already 0 operations).
    chain_n = 50_000
    perm = list(range(chain_n))
    Shuffle(random, perm)
    chain_edges = [[perm[i], perm[i + 1]] for i in range(chain_n - 1)]
    Shuffle(random, chain_edges)

    # 1000 nodes with 998 edges -> impossible (-1).
    short_edges = [[i, i + 1] for i in range(998)]

    cases = [
        [1, []],
        [2, [[0, 1]]],
        [3, [[0, 1]]],
        [5, [[0, 1], [1, 2], [2, 3], [3, 4]]],
        [10, [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [2, 3], [1, 4], [2, 4]]],
        [12, unique_edges(0, 5, 12)],
        [25, unique_edges(0, 14, 30)],
        [400, clique_edges],
        [1000, short_edges],
        [1500, unique_edges(0, 999, 2500)],
        [chain_n, chain_edges],
        [20_000, unique_edges(0, 14_999, 30_000)],
    ]
    return Calls(cases)
