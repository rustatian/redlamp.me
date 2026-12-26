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
