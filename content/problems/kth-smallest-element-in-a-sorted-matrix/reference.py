class Solution:
    def kthSmallest(self, matrix: list[list[int]], k: int) -> int:
        n = len(matrix)
        lo, hi = matrix[0][0], matrix[n - 1][n - 1]
        while lo < hi:
            mid = (lo + hi) // 2
            # cnt - сколько чисел не больше mid; путь от левого нижнего угла
            cnt, i, j = 0, n - 1, 0
            while i >= 0 and j < n:
                if matrix[i][j] <= mid:
                    cnt += i + 1  # столбец j: строки от 0 до i
                    j += 1
                else:
                    i -= 1  # строка i: числа от столбца j и правее больше mid
            if cnt >= k:
                hi = mid
            else:
                lo = mid + 1
        return lo


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    matrix = args[0]
    Need(isinstance(matrix, (list, tuple)) and 1 <= len(matrix) <= 300)
    n = len(matrix)
    grid = [Ints(row, n, n, -1_000_000_000, 1_000_000_000) for row in matrix]
    for i, row in enumerate(grid):
        for j, x in enumerate(row):
            Need((j == 0 or row[j - 1] <= x) and (i == 0 or grid[i - 1][j] <= x))
    Int(args[1], 1, n * n)
