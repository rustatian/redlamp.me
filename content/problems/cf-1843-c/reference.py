def validate(raw_input: str) -> None:
    from constraints import DIGITS, Need, Reader
    r = Reader(raw_input)
    for _ in range(r.Int(1, 10_000)):
        tok = r.Word(DIGITS, 1, 17)
        Need(not tok.startswith("0"))
        n = int(tok)
        Need(n <= 10_000_000_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
    random = Mulberry32(seed)

    def big_number() -> int:
        return Between(random, 0, 99_999_999) * 100_000_000 + Between(random, 0, 99_999_999) + 1

    def mixed() -> int:
        return (big_number() - 1) // (10 ** Between(random, 0, 15)) + 1

    def numbers(values: list[int]) -> str:
        return f"{len(values)}\n" + "".join(f"{x}\n" for x in values)

    return [
        "1\n1\n",
        "1\n10000000000000000\n",
        numbers([1 << k for k in range(54)]),
        numbers([(1 << (k + 1)) - 1 for k in range(53)]),
        # Values above 2^53 catch float64 division rounding errors.
        numbers([(1 << 53) + 1, (1 << 53) + 3, 9_999_999_999_999_999]),
        numbers([Between(random, 1, 1000) for _ in range(100)]),
        numbers([Between(random, 1, 1_000_000_000) for _ in range(1000)]),
        numbers([big_number() for _ in range(10000)]),
        numbers([big_number() for _ in range(10000)]),
        numbers([mixed() for _ in range(10000)]),
        numbers([mixed() for _ in range(10000)]),
    ]


if __name__ == "__main__":
    import sys

    read = sys.stdin.readline
    t = int(read())
    answers = []

    for _ in range(t):
        n = int(read())
        total = 2 * n - n.bit_count()
        answers.append(str(total))

    print("\n".join(answers))
