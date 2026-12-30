def build_prefix_2d(grid: list[list[int]]) -> list[list[int]]:
    rows = len(grid)
    cols = len(grid[0])
    pref = [[0] * (cols + 1) for _ in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            pref[r + 1][c + 1] = (
                pref[r][c + 1] + pref[r + 1][c] - pref[r][c] + grid[r][c]
            )
    return pref


def rect_sum(pref: list[list[int]], r1: int, c1: int, r2: int, c2: int) -> int:
    return (
        pref[r2 + 1][c2 + 1]
        - pref[r1][c2 + 1]
        - pref[r2 + 1][c1]
        + pref[r1][c1]
    )


class Solution:
    def querySubmatrices(
        self, grid: list[list[int]], queries: list[list[int]]
    ) -> list[int]:
        pref = build_prefix_2d(grid)
        return [rect_sum(pref, r1, c1, r2, c2) for r1, c1, r2, c2 in queries]


def validate(raw_input: str) -> None:
    from constraints import Grid, Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    grid = Grid(args[0], 100, 100, -1_000_000, 1_000_000)
    rows, cols = len(grid), len(grid[0])
    queries = args[1]
    Need(isinstance(queries, (list, tuple)) and 1 <= len(queries) <= 5000)
    for q in queries:
        Need(isinstance(q, (list, tuple)) and len(q) == 4)
        r1 = Int(q[0], 0, rows - 1)
        c1 = Int(q[1], 0, cols - 1)
        r2 = Int(q[2], r1, rows - 1)
        c2 = Int(q[3], c1, cols - 1)
        Need(r1 <= r2 and c1 <= c2)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    def make_queries(rows: int, cols: int, count: int) -> list[list[int]]:
        qs: list[list[int]] = []
        for _ in range(count):
            r1 = Between(random, 0, rows - 1)
            r2 = Between(random, r1, rows - 1)
            c1 = Between(random, 0, cols - 1)
            c2 = Between(random, c1, cols - 1)
            qs.append([r1, c1, r2, c2])
        return qs

    cases = [
        [[[-1_000_000]], [[0, 0, 0, 0]]],
        [[[1_000_000] * 5], [[0, 0, 0, 4], [0, 2, 0, 2]]],
        [[[1], [2], [3], [4]], [[0, 0, 3, 0], [1, 0, 2, 0]]],
        [[List(random, 10, -100, 100) for _ in range(10)], make_queries(10, 10, 50)],
        [[List(random, 25, -1000, 1000) for _ in range(25)], make_queries(25, 25, 200)],
        [[List(random, 100, -1_000_000, 1_000_000) for _ in range(100)], make_queries(100, 100, 500)],
        [[[0] * 20 for _ in range(20)], make_queries(20, 20, 30)],
        [[[1 if (r + c) % 2 == 0 else -1 for c in range(15)] for r in range(15)], make_queries(15, 15, 80)],
        [[List(random, 50, -100, 100) for _ in range(5)], make_queries(5, 50, 100)],
        [[List(random, 5, -100, 100) for _ in range(50)], make_queries(50, 5, 100)],
        [[[1_000_000] * 50 for _ in range(50)], [[0, 0, 49, 49], [10, 10, 39, 39], [25, 0, 25, 49]]],
        [[List(random, 12, -50, 50) for _ in range(8)], make_queries(8, 12, 40)],
    ]
    return Calls(cases)
