from collections import deque


class Solution:
    def shortestPathBinaryMatrix(self, grid: list[list[int]]) -> int:
        n = len(grid)
        if grid[0][0] == 1 or grid[n - 1][n - 1] == 1:
            return -1
        if n == 1:
            return 1

        dirs = (
            (-1, -1), (-1, 0), (-1, 1),
            (0, -1),           (0, 1),
            (1, -1),  (1, 0),  (1, 1),
        )
        dist = [[0] * n for _ in range(n)]
        dist[0][0] = 1
        q = deque([(0, 0)])

        while q:
            r, c = q.popleft()
            next_d = dist[r][c] + 1
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < n and grid[nr][nc] == 0 and dist[nr][nc] == 0:
                    if nr == n - 1 and nc == n - 1:
                        return next_d
                    dist[nr][nc] = next_d
                    q.append((nr, nc))

        return -1


def validate(raw_input: str) -> None:
    from constraints import Grid, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    rows = Grid(args[0], 100, 100, 0, 1)
    Need(len(rows) == len(rows[0]))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def rand_square(n: int, p_wall: float) -> list[list[int]]:
        g = [[1 if random() < p_wall else 0 for _ in range(n)] for _ in range(n)]
        g[0][0] = 0
        g[n - 1][n - 1] = 0
        return g

    def zigzag(n: int) -> list[list[int]]:
        g = [[1] * n for _ in range(n)]
        for r in range(0, n, 2):
            for c in range(n):
                g[r][c] = 0
            if r + 1 < n:
                g[r + 1][n - 1 if (r // 2) % 2 == 0 else 0] = 0
        g[n - 1][n - 1] = 0
        return g

    open_100 = [[0] * 100 for _ in range(100)]
    blocked_mid = [[0] * 50 for _ in range(50)]
    for i in range(50):
        blocked_mid[i][25] = 1
    diag_only = [[1] * 30 for _ in range(30)]
    for i in range(30):
        diag_only[i][i] = 0

    cases = [
        [[[0]]],
        [[[1]]],
        [[[0, 0], [0, 0]]],
        [[[0, 1], [1, 1]]],
        [diag_only],
        [blocked_mid],
        [rand_square(Between(random, 5, 15), 0.25)],
        [rand_square(Between(random, 15, 35), 0.3)],
        [rand_square(Between(random, 40, 70), 0.35)],
        [zigzag(51)],
        [open_100],
        [zigzag(100)],
        [rand_square(100, 0.28)],
    ]
    return Calls(cases)
