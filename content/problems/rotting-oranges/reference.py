from collections import deque


class Solution:
    def orangesRotting(self, grid: list[list[int]]) -> int:
        rows = len(grid)
        cols = len(grid[0])
        dist = [[-1] * cols for _ in range(rows)]
        q = deque()
        fresh = 0

        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == 2:
                    dist[r][c] = 0
                    q.append((r, c))
                elif grid[r][c] == 1:
                    fresh += 1

        if fresh == 0:
            return 0

        minutes = 0
        while q:
            r, c = q.popleft()
            for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nr, nc = r + dr, c + dc
                if (
                    0 <= nr < rows
                    and 0 <= nc < cols
                    and grid[nr][nc] == 1
                    and dist[nr][nc] == -1
                ):
                    dist[nr][nc] = dist[r][c] + 1
                    fresh -= 1
                    minutes = dist[nr][nc]
                    q.append((nr, nc))

        return minutes if fresh == 0 else -1


def validate(raw_input: str) -> None:
    from constraints import Grid, parse_call_args

    args = parse_call_args(raw_input, 1)
    Grid(args[0], 10, 10, 0, 2)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def rand_grid(rows: int, cols: int) -> list[list[int]]:
        g = []
        for _ in range(rows):
            row = []
            for _ in range(cols):
                x = random()
                if x < 0.12:
                    row.append(2)
                elif x < 0.82:
                    row.append(1)
                else:
                    row.append(0)
            g.append(row)
        return g

    snake = [[0] * 10 for _ in range(10)]
    for r in range(10):
        if r % 2 == 0:
            for c in range(10):
                snake[r][c] = 1
        else:
            snake[r][9 if (r // 2) % 2 == 0 else 0] = 1
    snake[0][0] = 2

    corners = [[1] * 10 for _ in range(10)]
    corners[0][0] = 2
    corners[0][9] = 2
    corners[9][0] = 2
    corners[9][9] = 2

    isolated = [[1] * 10 for _ in range(10)]
    isolated[0][0] = 2
    isolated[8][9] = 0
    isolated[9][8] = 0

    cases = [
        [[[2]]],
        [[[0, 0], [0, 0]]],
        [[[1, 1, 1], [1, 1, 1]]],
        [[[2, 1, 1, 1, 1, 1, 1, 1, 1, 1]]],
        [[[2, 1, 1, 1, 1, 1, 1, 1, 1, 2]]],
        [snake],
        [corners],
        [isolated],
        [rand_grid(Between(random, 3, 6), Between(random, 3, 6))],
        [rand_grid(Between(random, 5, 10), Between(random, 5, 10))],
        [rand_grid(10, 10)],
        [rand_grid(10, 10)],
    ]
    return Calls(cases)
