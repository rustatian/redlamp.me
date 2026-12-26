def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    n = r.Int(1, 2_000)
    r.Int(1, 2_000)
    r.Int(0, n - 1)
    r.End()


if __name__ == "__main__":
    import sys

    M = 998244353
    n, m, k = map(int, sys.stdin.readline().split())
    # f[j]: число раскрасок первых i кирпичей с j сменами, сначала i = 1
    f = [m] + [0] * k
    for i in range(2, n + 1):
        # a = f[j], b = f[j - 1]; список [0] + f даёт b = 0 при j = 0
        f = [(a + b * (m - 1)) % M for a, b in zip(f, [0] + f)]
    print(f[k])
