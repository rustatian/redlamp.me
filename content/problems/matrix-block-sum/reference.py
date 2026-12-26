class Solution:
    def matrixBlockSum(self, mat: list[list[int]], k: int) -> list[list[int]]:
        m, n = len(mat), len(mat[0])
        # rows[i][j]: сумма столбцов окна в одной строке i
        rows = []
        for i in range(m):
            p = [0]
            for x in mat[i]:
                p.append(p[-1] + x)
            rows.append([p[min(n - 1, j + k) + 1] - p[max(0, j - k)] for j in range(n)])
        answer = [[0] * n for _ in range(m)]
        for j in range(n):
            # p: Prefix Sum столбца j таблицы rows
            p = [0]
            for i in range(m):
                p.append(p[-1] + rows[i][j])
            for i in range(m):
                answer[i][j] = p[min(m - 1, i + k) + 1] - p[max(0, i - k)]
        return answer


def validate(raw_input: str) -> None:
    from constraints import Grid, Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    Grid(args[0], 100, 100, 1, 100)
    Int(args[1], 1, 100)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)

    def matrix(m: int, n: int, lo: int, hi: int) -> list[list[int]]:
        return From(m, lambda _: List(random, n, lo, hi))

    def filled(m: int, n: int, x: int) -> list[list[int]]:
        return [[x] * n for _ in range(m)]

    cases: list[list[object]] = [
        [[[1]], 1],
        [[[100]], 100],
        [filled(1, 100, 100), 1],
        [matrix(100, 1, 1, 100), 50],
        [filled(100, 100, 1), 1],
        *From(
            4,
            lambda _: [
                matrix(Between(random, 1, 20), Between(random, 1, 20), 1, 100),
                Between(random, 1, 5),
            ],
        ),
        [matrix(100, 100, 1, 100), 100],
        [filled(100, 100, 100), 50],
        [matrix(100, 100, 1, 100), 1],
    ]
    return Calls(cases)
