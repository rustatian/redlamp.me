class Solution:
    def imageSmoother(self, img: list[list[int]]) -> list[list[int]]:
        m, n = len(img), len(img[0])
        ans = [[0] * n for _ in range(m)]
        for i in range(m):
            for j in range(n):
                total, cells = 0, 0
                for r in range(max(0, i - 1), min(m - 1, i + 1) + 1):
                    for c in range(max(0, j - 1), min(n - 1, j + 1) + 1):
                        total += img[r][c]
                        cells += 1
                ans[i][j] = total // cells
        return ans


def validate(raw_input: str) -> None:
    from constraints import Grid, parse_call_args

    args = parse_call_args(raw_input, 1)
    Grid(args[0], 200, 200, 0, 255)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)

    def matrix(m: int, n: int, lo: int, hi: int) -> list[list[int]]:
        return From(m, lambda _: List(random, n, lo, hi))

    def filled(m: int, n: int, x: int) -> list[list[int]]:
        return [[x] * n for _ in range(m)]

    cases: list[list[object]] = [
        [[[0]]],
        [[[255]]],
        [filled(1, 200, 255)],
        [matrix(200, 1, 0, 255)],
        [[[0, 255]]],
        [filled(200, 200, 255)],
        *From(
            4,
            lambda _: [
                matrix(Between(random, 1, 20), Between(random, 1, 20), 0, 255)
            ],
        ),
        [matrix(200, 200, 0, 255)],
        [matrix(200, 1, 0, 255)],
    ]
    return Calls(cases)
