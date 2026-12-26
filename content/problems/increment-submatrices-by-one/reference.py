class Solution:
    def rangeAddQueries(self, n: int, queries: list[list[int]]) -> list[list[int]]:
        # строка n и столбец n хранят только отметки
        D = [[0] * (n + 1) for _ in range(n + 1)]
        for r1, c1, r2, c2 in queries:
            D[r1][c1] += 1
            D[r1][c2 + 1] -= 1  # первый столбец правее прямоугольника
            D[r2 + 1][c1] -= 1  # первая строка ниже прямоугольника
            D[r2 + 1][c2 + 1] += 1  # клетки правее и ниже получили оба минуса
        for i in range(n):
            for j in range(1, n):
                D[i][j] += D[i][j - 1]  # Prefix Sum в строке i
        for i in range(1, n):
            for j in range(n):
                D[i][j] += D[i - 1][j]  # Prefix Sum в столбце j
        return [D[i][:n] for i in range(n)]


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 500)
    queries = args[1]
    Need(isinstance(queries, (list, tuple)) and 1 <= len(queries) <= 10_000)
    for item in queries:
        r1, c1, r2, c2 = Ints(item, 4, 4, 0, n - 1)
        Need(r1 <= r2 and c1 <= c2)
