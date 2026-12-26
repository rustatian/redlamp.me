def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    r.Int(1, 1_000_000_000)
    r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    n, m = map(int, input().split())
    MOD = 1_000_000_007
    choices = (pow(2, m, MOD) - 1) % MOD
    answer = pow(choices, n, MOD)
    print(answer)
