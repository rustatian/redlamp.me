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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Return an n by n matrix with non-decreasing rows and columns.
    def sorted_matrix(n: int, start: int, step: int) -> list[list[int]]:
        m = [[0] * n for _ in range(n)]
        for i in range(n):
            for j in range(n):
                up = m[i - 1][j] if i > 0 else start
                left = m[i][j - 1] if j > 0 else start
                m[i][j] = max(up, left) + Between(random, 0, step)
        return m

    cases: list[list[object]] = [
        [[[-5]], 1],
        [[[1_000_000_000]], 1],
        [[[-1_000_000_000]], 1],
        [[[1, 1], [1, 1]], 3],
        [[[1, 2], [3, 4]], 4],
        [[[-1_000_000_000, 1_000_000_000], [1_000_000_000, 1_000_000_000]], 1],
    ]
    for _ in range(4):
        n = Between(random, 2, 40)
        cases.append([
            sorted_matrix(n, Between(random, -50, 50), Between(random, 0, 3)),
            Between(random, 1, n * n),
        ])
    cases.extend([
        [sorted_matrix(300, -1_000_000_000, 3_338_898), Between(random, 1, 90_000)],
        [sorted_matrix(300, 0, 1), 45_000],
    ])
    return Calls(cases)
