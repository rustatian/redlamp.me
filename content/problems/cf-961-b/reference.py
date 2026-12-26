def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    r.Int(1, n)
    for _ in range(n):
        r.Int(1, 10_000)
    for _ in range(n):
        r.Int(0, 1)
    r.End()


if __name__ == "__main__":
    import sys

    n, k = map(int, sys.stdin.readline().split())
    a = list(map(int, sys.stdin.readline().split()))
    t = list(map(int, sys.stdin.readline().split()))
    # base - теоремы минут с t = 1, p[j] - теоремы минут сна среди первых j минут
    base = 0
    p = [0] * (n + 1)
    for i in range(n):
        if t[i] == 1:
            base += a[i]
            p[i + 1] = p[i]
        else:
            p[i + 1] = p[i] + a[i]
    best = 0
    for r in range(k, n + 1):
        # окно из минут r - k..r - 1 даёт p[r] - p[r - k]
        best = max(best, p[r] - p[r - k])
    print(base + best)
