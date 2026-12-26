def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    for _ in range(r.Int(1, 10_000)):
        r.Int(2, 1_000_000_000)
        r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32, Tests
    random = Mulberry32(seed)

    def line(*values: int) -> str:
        return Join(values) + "\n"

    return [
        "3\n3 4\n2 12\n105 564\n",
        Tests([line(2, 1)]),
        Tests([line(2, 1_000_000_000)]),
        Tests([line(10, 7)]),
        Tests([line(10, 8)]),
        Tests([line(1_000_000_000, 1_000_000_000)]),
        Tests([line(1_000_000_000, 1 << 29)]),
        Tests([line(1_000_000_000, 999_999_999)]),
        Tests([line(Between(random, 2, 10), Between(random, 1, 1000)) for _ in range(100)]),
        Tests([line(Between(random, 2, 1_000_000_000), Between(random, 1, 1_000_000_000)) for _ in range(10000)]),
        Tests([line(2, Between(random, 1, 1_000_000_000)) for _ in range(10000)]),
        Tests([line(Between(random, 2, 1_000_000_000), (1 << 29) - 1) for _ in range(10000)]),
    ]


if __name__ == "__main__":
    import sys

    MOD = 1_000_000_007
    read = sys.stdin.readline
    answers = []

    for _ in range(int(read())):
        n, k = map(int, read().split())
        digits = format(k, "b")
        value = 0
        for digit in digits:
            value = (value * n + int(digit)) % MOD
        answers.append(str(value))

    print("\n".join(answers))
