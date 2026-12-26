def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    for _ in range(r.Int(1, 10_000)):
        r.Int(2, 1_000_000_000)
        r.Int(1, 1_000_000_000)
    r.End()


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
