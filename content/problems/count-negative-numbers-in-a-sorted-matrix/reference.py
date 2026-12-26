class Solution:
    def countNegatives(self, grid: list[list[int]]) -> int:
        m, n = len(grid), len(grid[0])
        count = 0
        i, j = m - 1, 0
        while i >= 0 and j < n:
            if grid[i][j] < 0:
                count += n - j  # ряд i отрицателен от столбца j до конца
                i -= 1
            else:
                j += 1  # в столбце j ряды от 0 до i неотрицательны
        return count


def validate(raw_input: str) -> None:
    from constraints import Grid, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    grid = Grid(args[0], 100, 100, -100, 100)
    for i, row in enumerate(grid):
        for j, x in enumerate(row):
            Need((j == 0 or row[j - 1] >= x) and (i == 0 or grid[i - 1][j] >= x))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Return an m by n matrix where rows and columns do not increase.
    def non_increasing_matrix(m: int, n: int, first: int, step: int) -> list[list[int]]:
        grid = [[0] * n for _ in range(m)]
        for i in range(m):
            for j in range(n):
                if i == 0 and j == 0:
                    grid[i][j] = first
                elif i == 0:
                    grid[i][j] = grid[i][j - 1]
                elif j == 0:
                    grid[i][j] = grid[i - 1][j]
                else:
                    grid[i][j] = min(grid[i - 1][j], grid[i][j - 1])
                if i + j > 0:
                    grid[i][j] = max(-100, grid[i][j] - Between(random, 0, step))
        return grid

    cases: list[list[object]] = [
        [[[-1]]],
        [[[100]]],
        [[[0]]],
        [[[5, 1, 0]]],
        [[[3], [0], [-2], [-5]]],
        [[[-100] * 100 for _ in range(100)]],
    ]
    for _ in range(4):
        cases.append([
            non_increasing_matrix(
                Between(random, 1, 40),
                Between(random, 1, 40),
                Between(random, -100, 100),
                Between(random, 0, 10),
            )
        ])
    cases.extend([
        [non_increasing_matrix(100, 100, 100, 1)],
        [non_increasing_matrix(100, 100, 100, 2)],
    ])
    return Calls(cases)
