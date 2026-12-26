def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1)
    r.End()


if __name__ == "__main__":
    import sys
    from bisect import bisect_right

    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        n, s = map(int, sys.stdin.readline().split())
        a = list(map(int, sys.stdin.readline().split()))
        # p[j] - сумма первых j чисел
        p = [0] * (n + 1)
        for i in range(n):
            p[i + 1] = p[i] + a[i]
        best = 0
        for l in range(n):
            # самое правое место e с p[e] <= p[l] + s: окно a[l..e - 1]
            e = bisect_right(p, p[l] + s) - 1
            if p[e] - p[l] == s:
                best = max(best, e - l)
        out.append(n - best if best else -1)
    print("\n".join(map(str, out)))
