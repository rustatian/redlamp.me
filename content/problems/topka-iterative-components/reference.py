class Solution:
    def componentStats(self, n: int, edges: list[list[int]]) -> list[int]:
        adj: list[list[int]] = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)
        visited = bytearray(n)
        comps = 0
        max_size = 0
        for start in range(n):
            if visited[start]:
                continue
            comps += 1
            visited[start] = 1
            st = [start]
            sz = 0
            while st:
                u = st.pop()
                sz += 1
                for v in adj[u]:
                    if not visited[v]:
                        visited[v] = 1
                        st.append(v)
            if sz > max_size:
                max_size = sz
        return [comps, max_size]


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 50_000)
    edges = args[1]
    Need(isinstance(edges, (list, tuple)) and len(edges) <= 80_000)
    for e in edges:
        Need(isinstance(e, (list, tuple)) and len(e) == 2)
        Int(e[0], 0, n - 1)
        Int(e[1], 0, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [1, []],
        [5, []],
        [4, [[0, 1], [1, 2], [2, 3], [0, 3]]],
        [6, [[0, 0], [1, 2], [2, 1]]],
        [20, [[Between(random, 0, 19), Between(random, 0, 19)] for _ in range(15)]],
        [10_000, [[i, i + 1] for i in range(9999)]],
        [50_000, []],
        [5000, [[Between(random, 0, 4999), Between(random, 0, 4999)] for _ in range(8000)]],
        [10_000, [[i, i + 1] for i in range(0, 9998, 2)]],
        [10_000, [[0, i] for i in range(1, 5000)]],
    ])
