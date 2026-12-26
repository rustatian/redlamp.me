def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys

    MOD = 1_000_000_007
    read = sys.stdin.readline
    answers = []

    for _ in range(int(read())):
        n = int(read())
        values = read().split()
        prefix = 0
        products = 0
        for x in map(int, values):
            products += prefix * x
            prefix += x

        pairs = n * (n - 1) // 2
        inverse = pow(pairs % MOD, MOD - 2, MOD)
        answers.append(str(products * inverse % MOD))

    print("\n".join(answers))
