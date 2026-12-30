class Solution:
    def canBalanceOneSwap(self, grid: list[list[int]]) -> bool:
        h, w = len(grid), len(grid[0])
        rsum = [sum(row) for row in grid]
        csum = [sum(grid[r][c] for r in range(h)) for c in range(w)]
        total = sum(rsum)
        if h != w:
            return total == 0
        if total % h != 0:
            return False
        t = total // h
        bad_r = [r for r in range(h) if rsum[r] != t]
        bad_c = [c for c in range(w) if csum[c] != t]
        if not bad_r and not bad_c:
            return True
        if len(bad_r) == 2 and len(bad_c) == 2:
            r1, r2 = bad_r
            c1, c2 = bad_c
            dr1, dr2 = rsum[r1] - t, rsum[r2] - t
            dc1, dc2 = csum[c1] - t, csum[c2] - t
            if dr1 == -dr2 == dc1 == -dc2 and grid[r1][c1] - grid[r2][c2] == dr1:
                return True
            if dr1 == -dr2 == dc2 == -dc1 and grid[r1][c2] - grid[r2][c1] == dr1:
                return True
            return False
        if len(bad_r) == 2 and not bad_c:
            r1, r2 = bad_r
            dr1 = rsum[r1] - t
            if dr1 == -(rsum[r2] - t):
                return any(grid[r1][c] - grid[r2][c] == dr1 for c in range(w))
            return False
        if not bad_r and len(bad_c) == 2:
            c1, c2 = bad_c
            dc1 = csum[c1] - t
            if dc1 == -(csum[c2] - t):
                return any(grid[r][c1] - grid[r][c2] == dc1 for r in range(h))
            return False
        return False


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    grid = args[0]
    Need(isinstance(grid, (list, tuple)) and 1 <= len(grid) <= 100)
    w = None
    for row in grid:
        Ints(row, 1, 100, 0, 1000)
        if w is None:
            w = len(row)
        else:
            Need(len(row) == w)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def latin(n: int) -> list[list[int]]:
        return [[(r + c) % n + 1 for c in range(n)] for r in range(n)]

    g_col = latin(4)
    g_col[0][2], g_col[3][2] = g_col[3][2], g_col[0][2]
    g_row = latin(4)
    g_row[1][0], g_row[1][3] = g_row[1][3], g_row[1][0]
    g_diag = latin(5)
    g_diag[0][4], g_diag[3][1] = g_diag[3][1], g_diag[0][4]
    g_big = latin(100)
    g_big[10][20], g_big[70][80] = g_big[70][80], g_big[10][20]
    cases = [
        [[[0]]],
        [[[0, 0, 0], [0, 0, 0]]],
        [[[1, 1, 1], [1, 1, 1]]],
        [g_col],
        [g_row],
        [g_diag],
        [[[3, 2], [2, 1]]],
        [[[1, 2], [2, 1]]],
        [g_big],
        [[[0] * 100 for _ in range(99)]],
        [[[Between(random, 0, 1000) for _ in range(20)] for _ in range(20)]],
        [[[Between(random, 0, 5) for _ in range(3)] for _ in range(3)]],
    ]
    return Calls(cases)
