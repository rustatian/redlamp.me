class Solution:
    def uniquePaths(self, m: int, n: int) -> int:
        total = m + n - 2  # все ходы пути
        k = min(m, n) - 1  # ходы в более короткую сторону
        res = 1
        for i in range(1, k + 1):
            # сначала умножение: res * (total - k + i) делится на i без остатка
            res = res * (total - k + i) // i
        return res


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    rows = Int(args[0], 1, 100)
    cols = Int(args[1], 1, 100)
    k = min(rows, cols) - 1
    rest = rows + cols - 2 - k
    paths = 1
    # The statement guarantees at most 2 * 10^9 paths.
    for i in range(1, k + 1):
        paths = paths * (rest + i) // i
        Need(paths <= 2_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat

    random = Mulberry32(seed)
    limit = 2_000_000_000

    # Compute C(m + n - 2, m - 1). The statement allows at most 2 * 10^9 paths.
    def paths(m: int, n: int) -> int:
        out = 1
        i = 1
        while i < m and out <= limit:
            out = out * (n - 1 + i) // i
            i += 1
        return out

    # Pick a random n in [1, 100] with at most 2 * 10^9 paths for m.
    def fit(m: int) -> str:
        top = 100
        while paths(m, top) > limit:
            top -= 1
        return Call(m, Between(random, 1, top))

    # C(105, 6) = 1609344100.
    return [
        Call(1, 1),
        Call(1, 100),
        Call(100, 1),
        Call(2, 2),
        Call(2, 100),
        Call(100, 2),
        Call(17, 18),
        Call(18, 17),
        *Repeat(6, lambda: fit(Between(random, 1, 100))),
        Call(100, 7),
        Call(7, 100),
    ]
