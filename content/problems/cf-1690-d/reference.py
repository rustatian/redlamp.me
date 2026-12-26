def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, n)
        s = r.Word(r"^[WB]+$")
        total += n
        Need(len(s) == n and total <= 200_000)
    r.End()


if __name__ == "__main__":
    import sys

    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        n, k = map(int, sys.stdin.readline().split())
        s = sys.stdin.readline()
        # p[j] - число W среди первых j клеток
        p = [0] * (n + 1)
        for i in range(n):
            p[i + 1] = p[i] + (s[i] == "W")
        best = k
        for r in range(k, n + 1):
            # окно из клеток r - k..r - 1 содержит p[r] - p[r - k] клеток W
            best = min(best, p[r] - p[r - k])
        out.append(best)
    print("\n".join(map(str, out)))
