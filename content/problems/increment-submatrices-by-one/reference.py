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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def submatrices(count: int, n: int, length: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(count):
            r1, r2 = segment(n, length)
            c1, c2 = segment(n, n)
            out.append([r1 - 1, c1 - 1, r2 - 1, c2 - 1])
        return out

    def make_medium(_: int) -> list[object]:
        n = Between(random, 1, 20)
        return [n, submatrices(Between(random, 1, 30), n, n)]

    # A direct loop over cells in each query performs q * n^2 = 9 * 10^8 additions on the second largest input.
    cases: list[list[object]] = [
        [1, [[0, 0, 0, 0]]],
        [500, [[0, 0, 499, 499]]],
        [2, [[0, 1, 1, 1], [1, 0, 1, 1]]],
        [5, [[2, 2, 2, 2] for _ in range(10_000)]],
        *From(4, make_medium),
        [350, submatrices(10_000, 350, 350)],
        [300, [[0, 0, 299, 299] for _ in range(10_000)]],
        [350, submatrices(10_000, 350, 1)],
    ]
    return Calls(cases)
