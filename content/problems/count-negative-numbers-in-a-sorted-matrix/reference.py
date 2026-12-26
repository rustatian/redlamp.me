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
