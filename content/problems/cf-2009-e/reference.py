def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    for _ in range(t):
        r.Int(2, 1_000_000_000)
        r.Int(2, 1_000_000_000)
    r.End()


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
