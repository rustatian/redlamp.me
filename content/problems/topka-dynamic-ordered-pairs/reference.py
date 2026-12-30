class Solution:
    def orderedPairsAfterEdges(self, n: int, edges: list[list[int]]) -> list[int]:
        parent = list(range(n))
        size = [1] * n
        ordered = n

        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        ans: list[int] = []
        for u, v in edges:
            ru, rv = find(u), find(v)
            if ru != rv:
                ordered += 2 * size[ru] * size[rv]
                if size[ru] < size[rv]:
                    ru, rv = rv, ru
                parent[rv] = ru
                size[ru] += size[rv]
            ans.append(ordered)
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
        [1, [[0, 0]]],
        [2, [[0, 1], [1, 0]]],
        [5, [[0, 1], [2, 3], [1, 2], [0, 3]]],
        [10, [[i, i + 1] for i in range(9)]],
        [40, [[Between(random, 0, 39), Between(random, 0, 39)] for _ in range(60)]],
        [5000, [[i, i + 1] for i in range(4999)]],
        [5000, [[Between(random, 0, 4999), Between(random, 0, 4999)] for _ in range(10_000)]],
        [50_000, [[i, i + 1] for i in range(10_000)]],
        [1000, [[0, i] for i in range(1, 1000)]],
        [2000, [[i % 1000, (i + 1) % 1000] for i in range(4000)]],
    ])
