def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    for _ in range(t):
        r.Int(2, 1_000_000_000)
        r.Int(2, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32

    random = Mulberry32(seed)

    def small() -> int:
        return Between(random, 2, 1000)

    def large() -> int:
        return Between(random, 2, 1_000_000_000)

    def max_n() -> int:
        return 1_000_000_000

    def tests(t: int, n_fn, k_fn) -> str:
        return f"{t}\n" + "".join(f"{n_fn()} {k_fn()}\n" for _ in range(t))

    out = [
        "6\n2 2\n2 1000000000\n1000000000 2\n1000000000 1000000000\n3 2\n4 10\n",
        "1\n2 2\n",
        "1\n1000000000 2\n",
        "1\n2 1000000000\n",
    ]
    for _ in range(4):
        out.append(tests(Between(random, 1, 100), small, small))
    out.extend([
        tests(1000, large, large),
        tests(1000, large, large),
        # A loop over i takes up to 10^9 steps for one test with n = 10^9.
        tests(10_000, large, large),
        tests(10_000, max_n, large),
    ])
    return out


if __name__ == "__main__":
    import sys
    from math import isqrt


    def d(i, k, total):
        return 2 * (i * k + i * (i - 1) // 2) - total


    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    out = []
    for case in range(t):
        n, k = int(data[1 + 2 * case]), int(data[2 + 2 * case])
        total = n * k + n * (n - 1) // 2
        # d(i) = i * i + b * i - total: корень уравнения d(i) = 0 лежит между r и r + 1
        b = 2 * k - 1
        r = (isqrt(b * b + 4 * total) - b) // 2
        out.append(min(abs(d(r, k, total)), abs(d(r + 1, k, total))))
    print("\n".join(map(str, out)))
