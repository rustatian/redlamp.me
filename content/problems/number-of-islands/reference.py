from collections import deque


class Solution:
    def numIslands(self, grid: list[list[str]]) -> int:
        rows = len(grid)
        cols = len(grid[0])
        seen = [[False] * cols for _ in range(rows)]
        islands = 0

        for r in range(rows):
            for c in range(cols):
                if grid[r][c] != "1" or seen[r][c]:
                    continue
                islands += 1
                seen[r][c] = True
                q = deque([(r, c)])
                while q:
                    cr, cc = q.popleft()
                    for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        nr, nc = cr + dr, cc + dc
                        if (
                            0 <= nr < rows
                            and 0 <= nc < cols
                            and grid[nr][nc] == "1"
                            and not seen[nr][nc]
                        ):
                            seen[nr][nc] = True
                            q.append((nr, nc))
        return islands


def validate(raw_input: str) -> None:
    from constraints import Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    grid = args[0]
    Need(isinstance(grid, (list, tuple)) and 1 <= len(grid) <= 300)
    width = -1
    for row in grid:
        Need(isinstance(row, (list, tuple)) and 1 <= len(row) <= 300)
        if width < 0:
            width = len(row)
        else:
            Need(len(row) == width)
        for cell in row:
            Need(isinstance(cell, str) and (cell == "0" or cell == "1"))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def random_grid(rows: int, cols: int, p_land: float) -> list[list[str]]:
        return [
            ["1" if random() < p_land else "0" for _ in range(cols)]
            for _ in range(rows)
        ]

    def snake_grid(rows: int, cols: int) -> list[list[str]]:
        g = [["0"] * cols for _ in range(rows)]
        for r in range(rows):
            if r % 2 == 0:
                for c in range(cols):
                    g[r][c] = "1"
            else:
                g[r][cols - 1 if (r // 2) % 2 == 0 else 0] = "1"
        return g

    checker = [
        ["1" if (r + c) % 2 == 0 else "0" for c in range(20)]
        for r in range(20)
    ]
    all_land = [["1"] * 300 for _ in range(300)]
    all_water = [["0"] * 300 for _ in range(300)]
    big_checker = [
        ["1" if (r + c) % 2 == 0 else "0" for c in range(300)]
        for r in range(300)
    ]

    cases = [
        [[["0"]]],
        [[["1"]]],
        [[["1", "0", "1", "0", "1"]]],
        [[["1"], ["0"], ["1"], ["1"], ["0"], ["1"]]],
        [checker],
        [snake_grid(41, 41)],
        [random_grid(Between(random, 8, 25), Between(random, 8, 25), 0.4)],
        [random_grid(Between(random, 15, 40), Between(random, 15, 40), 0.6)],
        [random_grid(60, 60, 0.5)],
        [all_water],
        [all_land],
        [big_checker],
        [snake_grid(300, 300)],
        [random_grid(300, 300, 0.52)],
    ]
    return Calls(cases)
