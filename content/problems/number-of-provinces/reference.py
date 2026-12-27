class Solution:
    def findCircleNum(self, isConnected: list[list[int]]) -> int:
        n = len(isConnected)
        seen = [False] * n
        provinces = 0

        for start in range(n):
            if seen[start]:
                continue
            provinces += 1
            seen[start] = True
            stack = [start]
            while stack:
                city = stack.pop()
                row = isConnected[city]
                for neighbor in range(n):
                    if row[neighbor] == 1 and not seen[neighbor]:
                        seen[neighbor] = True
                        stack.append(neighbor)

        return provinces


def validate(raw_input: str) -> None:
    from constraints import Grid, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    mat = Grid(args[0], 200, 200, 0, 1)
    n = len(mat)
    Need(len(mat[0]) == n)
    for i in range(n):
        Need(mat[i][i] == 1)
        for j in range(i + 1, n):
            Need(mat[i][j] == mat[j][i])


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    def from_edges(n: int, edges: list[tuple[int, int]]) -> list[list[int]]:
        mat = [[1 if i == j else 0 for j in range(n)] for i in range(n)]
        for a, b in edges:
            mat[a][b] = 1
            mat[b][a] = 1
        return mat

    def random_graph(n: int, p_edge: float) -> list[list[int]]:
        mat = [[1 if i == j else 0 for j in range(n)] for i in range(n)]
        for i in range(n):
            for j in range(i + 1, n):
                if random() < p_edge:
                    mat[i][j] = 1
                    mat[j][i] = 1
        return mat

    # 200 isolated cities.
    isolated_200 = from_edges(200, [])
    # Single complete clique of 200 cities.
    clique_200 = [[1] * 200 for _ in range(200)]
    # Relabeled path of 200 cities (1 province).
    perm = list(range(200))
    Shuffle(random, perm)
    path_200 = from_edges(200, [(perm[i], perm[i + 1]) for i in range(199)])
    # 10 disjoint components of 20 cities each, relabeled.
    perm2 = list(range(200))
    Shuffle(random, perm2)
    ten_edges: list[tuple[int, int]] = []
    for block in range(10):
        base = block * 20
        for i in range(19):
            ten_edges.append((perm2[base + i], perm2[base + i + 1]))
    ten_comps = from_edges(200, ten_edges)

    cases = [
        [from_edges(1, [])],
        [from_edges(2, [(0, 1)])],
        [from_edges(2, [])],
        [from_edges(5, [(0, 4), (1, 3), (3, 2)])],
        [random_graph(Between(random, 8, 20), 0.15)],
        [random_graph(Between(random, 25, 50), 0.05)],
        [random_graph(80, 0.025)],
        [random_graph(120, 0.012)],
        [isolated_200],
        [clique_200],
        [path_200],
        [ten_comps],
    ]
    return Calls(cases)
