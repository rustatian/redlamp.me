class Solution:
    def validPath(
        self, n: int, edges: list[list[int]], source: int, destination: int
    ) -> bool:
        if source == destination:
            return True

        parent = list(range(n))
        size = [1] * n

        def find(x: int) -> int:
            root = x
            while parent[root] != root:
                root = parent[root]
            while parent[x] != root:
                nxt = parent[x]
                parent[x] = root
                x = nxt
            return root

        for u, v in edges:
            ra = find(u)
            rb = find(v)
            if ra != rb:
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]

        return find(source) == find(destination)


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 4)
    n = Int(args[0], 1, 200_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and len(edges) <= 200_000)
    seen: set[tuple[int, int]] = set()
    for edge in edges:
        u, v = Ints(edge, 2, 2, 0, n - 1)
        Need(u != v)
        key = (u, v) if u < v else (v, u)
        Need(key not in seen)
        seen.add(key)
    Int(args[2], 0, n - 1)
    Int(args[3], 0, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def unique_edges(n: int, m: int, lo: int, hi: int) -> list[list[int]]:
        seen: set[tuple[int, int]] = set()
        out: list[list[int]] = []
        span = hi - lo + 1
        while len(out) < m:
            u = Between(random, lo, hi)
            v = Between(random, lo, hi - 1)
            if v >= u:
                v += 1
            key = (u, v) if u < v else (v, u)
            if key not in seen and span >= 2:
                seen.add(key)
                out.append([u, v])
        return out

    # Chain of 50_000 vertices (connected end to end, shuffled edges).
    chain_n = 50_000
    perm = list(range(chain_n))
    Shuffle(random, perm)
    chain_edges = [[perm[i], perm[i + 1]] for i in range(chain_n - 1)]
    Shuffle(random, chain_edges)

    # Two disconnected chains of 25_000 vertices each.
    half_n = 50_000
    perm2 = list(range(half_n))
    Shuffle(random, perm2)
    two_edges = [[perm2[i], perm2[i + 1]] for i in range(24_999)]
    two_edges += [[perm2[i], perm2[i + 1]] for i in range(25_000, 49_999)]
    Shuffle(random, two_edges)

    # Reverse-order chain merge with path at the very end.
    rev_edges = [[i, i + 1] for i in range(1998, 0, -1)] + [[0, 1]]

    cases = [
        [1, [], 0, 0],
        [5, [], 2, 2],
        [5, [], 1, 4],
        [4, [[0, 1], [2, 3]], 0, 3],
        [10, [[9, 8], [7, 6], [5, 4], [3, 2], [1, 0], [8, 7], [6, 5], [4, 3], [2, 1]], 0, 9],
        [20, unique_edges(20, 15, 0, 19), 0, 19],
        [40, unique_edges(40, 15, 0, 19) + unique_edges(40, 15, 20, 39), 3, 35],
        [2000, rev_edges, 0, 2000 - 1],
        [500, unique_edges(500, 600, 0, 499), 10, 490],
        [chain_n, chain_edges, perm[0], perm[chain_n - 1]],
        [half_n, two_edges, perm2[0], perm2[49_999]],
        [half_n, two_edges, perm2[100], perm2[24_000]],
    ]
    return Calls(cases)
